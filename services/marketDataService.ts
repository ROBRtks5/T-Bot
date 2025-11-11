// services/marketDataService.ts
import {
  CandleInterval, ChartDataPoint, MultiTimeframeChartData,
  MultiTimeframeIndicators, TechnicalIndicators, TInvestServiceType,
} from '../types';
import * as tInvestService from './tInvestService'; // Dependency for types
import * as techIndicators from '../utils/technicalIndicators';

const TIME_FRAMES: CandleInterval[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];

// Radically reduced total history to speed up warmup and reduce load
const HISTORY_CONFIG: Record<CandleInterval, { totalDays: number }> = {
    '1m': { totalDays: 2 },
    '5m': { totalDays: 4 },
    '15m': { totalDays: 7 },
    '30m': { totalDays: 10 },
    '1h': { totalDays: 15 },
    '4h': { totalDays: 14 }, // Reduced from 60
    '1d': { totalDays: 200 },
};

// Ultra-conservative chunk sizes to guarantee no API errors
const CHUNK_CONFIG: Record<CandleInterval, { chunkSizeDays: number }> = {
    '1m': { chunkSizeDays: 1 },
    '5m': { chunkSizeDays: 1 },
    '15m': { chunkSizeDays: 1 },
    '30m': { chunkSizeDays: 1 },
    '1h': { chunkSizeDays: 6 },
    '4h': { chunkSizeDays: 2 },
    '1d': { chunkSizeDays: 365 },
};

const CHUNK_FETCH_DELAY_MS = 1000;

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const fetchHistoryInChunks = async (
    tInvestSvc: TInvestServiceType,
    figi: string,
    interval: CandleInterval,
    totalDays: number,
    chunkSizeDays: number,
    onProgress: (progress: number) => void
): Promise<ChartDataPoint[]> => {
    let allCandles: ChartDataPoint[] = [];
    const now = new Date();
    let currentTo = new Date(now);
    const totalChunks = Math.ceil(totalDays / chunkSizeDays);

    for (let i = 0; i < totalChunks; i++) {
        const currentFrom = new Date(currentTo);
        currentFrom.setDate(currentFrom.getDate() - chunkSizeDays);
        
        const chunkCandles = await tInvestSvc.fetchCandles(figi, interval, currentFrom, currentTo);
        allCandles = [...chunkCandles, ...allCandles];
        
        currentTo = new Date(currentFrom);
        onProgress(Math.round(((i + 1) / totalChunks) * 100));
        await delay(CHUNK_FETCH_DELAY_MS);
    }
    
    // Sort and remove duplicates just in case
    return allCandles
        .sort((a, b) => a.time - b.time)
        .filter((v, i, a) => a.findIndex(t => (t.time === v.time)) === i);
};


export const fetchInitialChartData = async (
    figi: string,
    tInvestSvc: TInvestServiceType = tInvestService,
    onProgress: (log: string) => void = console.log
): Promise<MultiTimeframeChartData> => {
    const chartData: MultiTimeframeChartData = {} as MultiTimeframeChartData;
    
    for (const interval of TIME_FRAMES) {
        onProgress(`Загрузка данных для ${interval}...`);
        
        const config = HISTORY_CONFIG[interval];
        const chunkConfig = CHUNK_CONFIG[interval];

        const candles = await fetchHistoryInChunks(
            tInvestSvc, figi, interval, config.totalDays, chunkConfig.chunkSizeDays,
            (progress) => {
                 onProgress(`... Загрузка ${interval} данных (${progress}%)`);
            }
        );
        chartData[interval] = candles;
    }
    return chartData;
};

export const fetchLatestCandles = async (
    figi: string,
    currentChartData: MultiTimeframeChartData,
    tInvestSvc: TInvestServiceType = tInvestService
): Promise<MultiTimeframeChartData> => {
    // For a simple update, we refetch a small recent window for active timeframes
    const updatedChartData = { ...currentChartData };
    const now = new Date();
    const shortIntervals: CandleInterval[] = ['1m', '5m', '15m'];

    for (const interval of shortIntervals) {
        const from = new Date();
        from.setHours(from.getHours() - 4); // Fetch last 4 hours of data to be safe
        const newCandles = await tInvestSvc.fetchCandles(figi, interval, from, now);
        
        if (newCandles.length > 0) {
            updatedChartData[interval] = newCandles;
        }
    }
    return updatedChartData;
};

const calculateIndicatorsForTimeframe = (data: ChartDataPoint[]): TechnicalIndicators => {
    if (data.length < 2) return { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null };
    const closingPrices = data.map(d => d.price);
    const volumeMetrics = techIndicators.calculateVolumeMetrics(data, 20);
    return {
        sma50: techIndicators.calculateSMA(closingPrices, 50),
        rsi: techIndicators.calculateRSI(closingPrices, 14),
        atr: techIndicators.calculateATR(data, 14),
        avgAtr: techIndicators.calculateAverageATR(data, 14, 50),
        macd: techIndicators.calculateMACD(closingPrices),
        bollingerBands: techIndicators.calculateBollingerBands(closingPrices),
        volume: volumeMetrics?.volume ?? data[data.length - 1].volume,
        avgVolume: volumeMetrics?.avgVolume ?? null,
        obv: techIndicators.calculateOBV(data),
    };
};

export const calculateAllIndicators = (allChartData: MultiTimeframeChartData): MultiTimeframeIndicators => {
    const allIndicators: MultiTimeframeIndicators = {} as MultiTimeframeIndicators;
    for (const interval of TIME_FRAMES) {
        allIndicators[interval] = calculateIndicatorsForTimeframe(allChartData[interval] || []);
    }
    return allIndicators;
};
