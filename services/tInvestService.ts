// services/tInvestService.ts
import { Account, Position, TradeDirection, ChartDataPoint, CandleInterval, ApiCandle } from '../types';
import { STOCK_INFO } from '../constants';
import * as tInvestApi from './tInvestApi';

// Type definitions for T-Invest REST API
interface MoneyValue {
    currency: string;
    units: string;
    nano: number;
}

interface Quotation {
    units: string;
    nano: number;
}

interface PortfolioPosition {
    figi: string;
    instrumentType: string;
    quantity: Quotation;
    averagePositionPrice: MoneyValue;
}

interface PortfolioResponse {
    positions: PortfolioPosition[];
}

interface OrderResponse {
    orderId: string;
    executionReportStatus: string;
}

interface OrderStateResponse {
    orderId: string;
    executionReportStatus: string;
    lotsRequested: string;
    lotsExecuted: string;
}

// The expected response structure from FindInstrument
interface FoundInstrument {
    figi: string;
    ticker: string;
    classCode: string;
    name: string;
}

interface FindInstrumentResponse {
    instruments: FoundInstrument[];
}


const parseMoneyValue = (mv: MoneyValue | Quotation): number => {
    if (!mv || !mv.units) return 0;
    return parseFloat(mv.units) + ((mv.nano || 0) / 1_000_000_000);
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const waitForOrderFill = async (orderId: string): Promise<boolean> => {
    const accountId = await tInvestApi.getAccountId();
    const maxRetries = 15; // 15 retries * 2 seconds = 30 seconds timeout
    let retries = 0;

    while (retries < maxRetries) {
        try {
            const orderState = await tInvestApi.makeApiRequest<OrderStateResponse>('tinkoff.public.invest.api.contract.v1.OrdersService/GetOrderState', 'POST', {
                accountId,
                orderId,
            });

            console.log(`[TInvest] Order ${orderId} status: ${orderState.executionReportStatus}`);

            switch (orderState.executionReportStatus) {
                case 'EXECUTION_REPORT_STATUS_FILL':
                    return true;
                case 'EXECUTION_REPORT_STATUS_REJECTED':
                case 'EXECUTION_REPORT_STATUS_CANCELLED':
                    console.error(`[TInvest] Order ${orderId} was rejected or cancelled.`);
                    return false;
                case 'EXECUTION_REPORT_STATUS_NEW':
                case 'EXECUTION_REPORT_STATUS_PARTIALLYFILL':
                    await sleep(2000); // Wait 2 seconds before next check
                    retries++;
                    break;
                default:
                    console.warn(`[TInvest] Unknown order status: ${orderState.executionReportStatus}`);
                    await sleep(2000);
                    retries++;
            }
        } catch (error) {
            console.error(`[TInvest] Error fetching order state for ${orderId}:`, error);
            await sleep(2000);
            retries++;
        }
    }

    console.error(`[TInvest] Order ${orderId} did not fill within the timeout period.`);
    return false;
};


export const initializeApi = async (apiKey: string): Promise<boolean> => {
  try {
    tInvestApi.setAuthToken(apiKey);
    await tInvestApi.getAccountId(); // This will throw if the key is invalid or no account is found
    console.log('[TInvest] API Initialized Successfully');
    return true;
  } catch (error)
{
    console.error('[TInvest] Failed to initialize API:', error);
    throw error;
  }
};

export const resolveFigi = async (): Promise<{ figi: string, classCode: string }> => {
    const TARGET_CLASS_CODE = 'TQBR';
    console.log(`[TInvest] Resolving FIGI for ticker ${STOCK_INFO.ticker} in exclusive mode '${TARGET_CLASS_CODE}'...`);

    const response = await tInvestApi.makeApiRequest<FindInstrumentResponse>('tinkoff.public.invest.api.contract.v1.InstrumentsService/FindInstrument', 'POST', {
        query: STOCK_INFO.ticker,
        instrumentKind: 'INSTRUMENT_KIND_SHARE',
    });

    if (!response.instruments || response.instruments.length === 0) {
        throw new Error(`No instruments found for ticker ${STOCK_INFO.ticker}.`);
    }

    const targetInstrument = response.instruments.find(
        (inst) => inst.ticker === STOCK_INFO.ticker && inst.classCode === TARGET_CLASS_CODE
    );

    if (targetInstrument) {
        console.log(`[TInvest] Found instrument on target board '${TARGET_CLASS_CODE}'. Resolved FIGI: ${targetInstrument.figi} for ${targetInstrument.name}`);
        return { figi: targetInstrument.figi, classCode: targetInstrument.classCode };
    }

    throw new Error(`Could not find instrument ${STOCK_INFO.ticker} on the required trading board '${TARGET_CLASS_CODE}'.`);
};


export const getAccount = async (): Promise<Account> => {
    const accountId = await tInvestApi.getAccountId();
    const portfolio = await tInvestApi.makeApiRequest<PortfolioResponse>('tinkoff.public.invest.api.contract.v1.OperationsService/GetPortfolio', 'POST', { accountId });
    
    const rubPosition = portfolio.positions.find(p => p.figi === 'RUB000UTSTOM');
    
    return {
        balance: rubPosition ? parseMoneyValue(rubPosition.quantity) : 0,
        currency: 'RUB',
    };
};

export const getPosition = async (figi: string): Promise<Position | null> => {
    const accountId = await tInvestApi.getAccountId();
    const { positions } = await tInvestApi.makeApiRequest<PortfolioResponse>('tinkoff.public.invest.api.contract.v1.OperationsService/GetPortfolio', 'POST', { accountId });

    const stockPosition = positions.find(p => p.figi === figi);

    if (!stockPosition || parseInt(stockPosition.quantity.units, 10) === 0) {
        return null;
    }

    return {
        quantity: parseInt(stockPosition.quantity.units, 10),
        entryPrice: parseMoneyValue(stockPosition.averagePositionPrice),
        direction: TradeDirection.BUY, // Assuming we only go long
        pnl: 0,
    };
};

export const placeOrder = async (figi: string, quantity: number, price: number, direction: TradeDirection): Promise<boolean> => {
    const accountId = await tInvestApi.getAccountId();
    const orderDirection = direction === TradeDirection.BUY ? 'ORDER_DIRECTION_BUY' : 'ORDER_DIRECTION_SELL';
    
    try {
        console.log(`[TInvest] Attempting to ${direction} ${quantity} shares at best price.`);
        const response = await tInvestApi.makeApiRequest<OrderResponse>('tinkoff.public.invest.api.contract.v1.OrdersService/PostOrder', 'POST', {
            instrumentId: figi,
            quantity: quantity.toString(),
            direction: orderDirection,
            accountId: accountId,
            orderType: 'ORDER_TYPE_BESTPRICE',
            orderId: `bot-${Date.now()}`,
        });
        console.log('[TInvest] Order placed:', response);
        
        if (response.executionReportStatus === 'EXECUTION_REPORT_STATUS_REJECTED' || !response.orderId) {
            console.error('[TInvest] Order was immediately rejected.');
            return false;
        }

        console.log(`[TInvest] Waiting for order ${response.orderId} to be filled...`);
        return await waitForOrderFill(response.orderId);
    } catch (error) {
        console.error(`[TInvest] Order failed:`, error);
        return false;
    }
};

export const closePosition = async (figi: string, price: number): Promise<{ pnl: number } | null> => {
    const currentPosition = await getPosition(figi);
    if (!currentPosition) {
        console.error('[TInvest] Close failed: No open position.');
        return null;
    }

    // To close a BUY position, we must SELL.
    const success = await placeOrder(figi, currentPosition.quantity, price, TradeDirection.SELL);
    if (success) {
        const pnl = (price - currentPosition.entryPrice) * currentPosition.quantity;
        console.log(`[TInvest] Position closed. Estimated P&L: ${pnl.toFixed(2)}`);
        return { pnl };
    }
    return null;
};

// --- Candle Fetching Logic (Moved from marketDataService) ---

const parsePrice = (priceObj: { units: string, nano: number }): number => {
  return parseFloat(priceObj.units) + (priceObj.nano / 1e9);
};

const mapCandleToDataPoint = (candle: ApiCandle): ChartDataPoint => ({
  time: new Date(candle.time).getTime(),
  price: parsePrice(candle.close),
  high: parsePrice(candle.high),
  low: parsePrice(candle.low),
  volume: parseInt(candle.volume, 10),
});

const mapApiInterval = (interval: CandleInterval): string => {
  const mapping: Record<CandleInterval, string> = {
    '1m': 'CANDLE_INTERVAL_1_MIN',
    '5m': 'CANDLE_INTERVAL_5_MIN',
    '15m': 'CANDLE_INTERVAL_15_MIN',
    '30m': 'CANDLE_INTERVAL_30_MIN',
    '1h': 'CANDLE_INTERVAL_HOUR',
    '4h': 'CANDLE_INTERVAL_4_HOUR',
    '1d': 'CANDLE_INTERVAL_DAY',
  };
  return mapping[interval];
};

export const fetchCandles = async (
    figi: string, 
    interval: CandleInterval, 
    from: Date, 
    to: Date
): Promise<ChartDataPoint[]> => {
    try {
        const response = await tInvestApi.makeApiRequest<{ candles: ApiCandle[] }>('tinkoff.public.invest.api.contract.v1.MarketDataService/GetCandles', 'POST', {
            instrumentId: figi,
            interval: mapApiInterval(interval),
            from: from.toISOString(),
            to: to.toISOString(),
        });
        return (response.candles || []).map(mapCandleToDataPoint);
    } catch (error) {
        console.error(`Error fetching candles for ${interval} from ${from.toISOString()} to ${to.toISOString()}:`, error instanceof Error ? error.message : error);
        throw error; // Re-throw to be handled by the caller
    }
};