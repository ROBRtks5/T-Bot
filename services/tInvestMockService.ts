/*
 * T-Invest Mock Service
 *
 * This service simulates the behavior of the real tInvestService for development and testing purposes.
 * It allows running the UI and bot logic without making real API calls.
 *
 * To use this mock service:
 * 1. Open `hooks/useTradingBot.ts`
 * 2. Change the import from `../services/tInvestService` to `../services/tInvestMockService`.
 *    e.g., `import * as tInvestService from '../services/tInvestMockService';`
 */
import { Account, Position, TradeDirection, ChartDataPoint, CandleInterval } from '../types';
import { STOCK_INFO } from '../constants';

let mockPosition: Position | null = null;
let mockBalance = 100000;

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const initializeApi = async (apiKey: string): Promise<boolean> => {
  console.log('[MOCK] Initializing API with key:', apiKey);
  await delay(200);
  if (!apiKey || apiKey === "invalid_key") {
      throw new Error("Invalid mock API key");
  }
  return true;
};

export const resolveFigi = async (): Promise<{ figi: string, classCode: string }> => {
  console.log('[MOCK] Resolving FIGI');
  await delay(100);
  return { figi: STOCK_INFO.figi, classCode: 'TQBR' };
};

export const getAccount = async (): Promise<Account> => {
  console.log('[MOCK] Getting account');
  await delay(150);
  return {
    balance: mockBalance,
    currency: 'RUB',
  };
};

export const getPosition = async (figi: string): Promise<Position | null> => {
  console.log('[MOCK] Getting position for', figi);
  await delay(150);
  if (mockPosition) {
    // Simulate PNL update
    const randomChange = (Math.random() - 0.5) * 10;
    const currentPrice = mockPosition.entryPrice + randomChange;
    mockPosition.pnl = (currentPrice - mockPosition.entryPrice) * mockPosition.quantity;
  }
  return mockPosition;
};

export const placeOrder = async (figi: string, quantity: number, price: number, direction: TradeDirection): Promise<boolean> => {
  console.log(`[MOCK] Placing ${direction} order for ${quantity} at ${price}`);
  await delay(300);
  if (direction === TradeDirection.BUY) {
    if (mockPosition) return false; // Already have a position
    if (mockBalance < quantity * price) {
        console.error('[MOCK] Insufficient funds to place BUY order.');
        return false;
    }
    mockPosition = {
      quantity,
      entryPrice: price,
      direction: TradeDirection.BUY,
      pnl: 0,
    };
    mockBalance -= quantity * price;
  } else { // SELL
    if (!mockPosition) return false; // No position to sell
     const pnl = (price - mockPosition.entryPrice) * mockPosition.quantity;
     mockBalance += mockPosition.quantity * price;
     console.log(`[MOCK] Simulated PNL: ${pnl}`);
     mockPosition = null;
  }
  return true;
};

export const closePosition = async (figi: string, price: number): Promise<{ pnl: number } | null> => {
  console.log(`[MOCK] Closing position at ${price}`);
  if (!mockPosition) return null;
  
  const pnl = (price - mockPosition.entryPrice) * mockPosition.quantity;
  await placeOrder(figi, mockPosition.quantity, price, TradeDirection.SELL);
  
  return { pnl };
};

export const fetchCandles = async (figi: string, interval: CandleInterval, from: Date, to: Date): Promise<ChartDataPoint[]> => {
    console.log(`[MOCK] Fetching candles for ${figi} (${interval}) from ${from.toISOString()} to ${to.toISOString()}`);
    await delay(50);
    const mockCandles: ChartDataPoint[] = [];
    const points = 20; // Generate 20 mock points
    let price = 3500 + Math.random() * 100;
    
    let incrementMs = 60 * 1000; // 1 minute default
    switch(interval) {
        case '5m': incrementMs = 5 * 60 * 1000; break;
        case '15m': incrementMs = 15 * 60 * 1000; break;
        // Add other intervals if needed for more accurate mock time series
    }
    
    const startTime = to.getTime() - (points * incrementMs);

    for (let i = 0; i < points; i++) {
        price += (Math.random() - 0.5) * 5;
        const high = price + Math.random() * 2;
        const low = price - Math.random() * 2;
        mockCandles.push({
            time: startTime + i * incrementMs,
            price: price,
            high: high,
            low: low,
            volume: 1000 + Math.floor(Math.random() * 500)
        });
    }
    return mockCandles;
};