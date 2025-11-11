// services/geminiService.ts
import { GoogleGenAI, Type } from "@google/genai";
import {
    MarketAnalysis, MacroMarketData, MultiTimeframeChartData,
    MultiTimeframeIndicators, Position, TradeAnalysisResult, TradingMode
} from '../types';
import { STOCK_INFO } from '../constants';

// Initialize the Google Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// --- Caching Mechanism ---

interface CachedData<T> {
    timestamp: number;
    data: T | null;
    isError: boolean;
}

const ERROR_CACHE_MINUTES = 2;

const getCachedData = <T>(key: string, maxAgeMinutes: number): T | null => {
    const item = sessionStorage.getItem(key);
    if (!item) return null;

    try {
        const cached: CachedData<T> = JSON.parse(item);

        const effectiveMaxAgeMs = (cached.isError ? ERROR_CACHE_MINUTES : maxAgeMinutes) * 60 * 1000;

        if (Date.now() - cached.timestamp > effectiveMaxAgeMs) {
            sessionStorage.removeItem(key);
            return null;
        }

        if (cached.isError) {
             throw new Error(`Cached API error state for ${key}. Suppressing new request for the next ${ERROR_CACHE_MINUTES} minutes.`);
        }
        return cached.data;
    } catch (e) {
        if (e instanceof Error && e.message.startsWith("Cached API error state")) {
            throw e;
        }
        console.error("Failed to parse cached data for key:", key, e);
        sessionStorage.removeItem(key);
        return null;
    }
};

const setCachedData = <T>(key: string, data: T | null, isError: boolean = false): void => {
    const item: CachedData<T> = { timestamp: Date.now(), data, isError };
    sessionStorage.setItem(key, JSON.stringify(item));
};


const extractJson = (text: string): any => {
    const match = text.match(/```(json)?\s*([\s\S]*?)\s*```/);
    const jsonString = match ? match[2].trim() : text.trim();
    try {
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Failed to parse JSON from AI response:", { text }, error);
        throw new Error("AI returned invalid or malformed JSON.");
    }
};

// --- Public API Functions ---

export const getMacroMarketData = async (): Promise<Partial<MacroMarketData>> => {
    const cacheKey = 'gemini-macro-data';
    const cacheCooldownMinutes = 30;

    try {
        const cached = getCachedData<Partial<MacroMarketData>>(cacheKey, cacheCooldownMinutes);
        if (cached) return cached;
    } catch (e) {
        console.warn((e as Error).message);
        throw e; // Propagate error to let the caller handle it (e.g., set N/A)
    }

    try {
        const prompt = `Provide the current key macroeconomic indicators for Russia in JSON format.
        1.  "keyRate": The current official key rate of the Central Bank of Russia (e.g., "16.00%").
        2.  "usdRubRate": The current approximate USD/RUB exchange rate (e.g., "91.50").
        3.  "imoex": The current value of the MOEX Russia Index (IMOEX) with its daily change (e.g., "3450.12 (+0.5%)").
        Return ONLY the JSON object.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        keyRate: { type: Type.STRING },
                        usdRubRate: { type: Type.STRING },
                        imoex: { type: Type.STRING },
                    }
                }
            }
        });

        const data = extractJson(response.text);
        setCachedData(cacheKey, data, false);
        return data;
    } catch (error) {
        console.error('Error fetching macro data from Gemini:', error);
        setCachedData<Partial<MacroMarketData>>(cacheKey, null, true);
        throw error;
    }
};

export const getUpcomingEventDate = async (): Promise<string> => {
    const cacheKey = 'gemini-event-date';
    const cacheCooldownMinutes = 6 * 60; // 6 hours

    try {
        const cached = getCachedData<string>(cacheKey, cacheCooldownMinutes);
        if (cached) return cached;
    } catch (e) {
        console.warn((e as Error).message);
        throw e;
    }

    try {
        const prompt = `What is the date of the next major financial event (like earnings report or shareholder meeting) for the Russian company "Т-Технологии" (T-Technologies, Ticker: T)? Provide the date in "DD.MM.YYYY" format. If the exact date is unknown, provide an approximate period (e.g., "Late Q4 2025") or "Unknown". Return ONLY the string with the date or period.`;

        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        const date = response.text.trim();
        setCachedData(cacheKey, date, false);
        return date;
    } catch (error) {
        console.error('Error fetching upcoming event date from Gemini:', error);
        setCachedData<string>(cacheKey, null, true);
        throw error;
    }
};

export const getContextualNews = async (): Promise<string> => {
    const cacheKey = 'gemini-contextual-news';
    const cacheCooldownMinutes = 15;
    
    try {
        const cached = getCachedData<string>(cacheKey, cacheCooldownMinutes);
        if (cached) return cached;
    } catch (e) {
        console.warn((e as Error).message);
        throw e;
    }

    try {
        const prompt = `Provide a very brief summary (2-3 key bullet points) of the most recent and relevant news affecting the Russian stock market and specifically the tech/financial sector, relevant to "Т-Технологии" (T-Technologies, Ticker: T). Focus on sanctions, Central Bank policies, and major economic news.`;
        
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        const news = response.text.trim();
        setCachedData(cacheKey, news, false);
        return news;
    } catch (error) {
        console.error('Error fetching contextual news from Gemini:', error);
        setCachedData<string>(cacheKey, null, true);
        throw error;
    }
};

export const getTradingDecision = async (
    chartData: MultiTimeframeChartData,
    indicators: MultiTimeframeIndicators,
    position: Position | null,
    contextualNews: string,
    balance: number,
    tradeHistoryAnalysis: TradeAnalysisResult,
    macroData: MacroMarketData,
    tradingMode: TradingMode
): Promise<MarketAnalysis> => {
    const systemInstruction = `You are a professional trading analyst for the Russian stock market, specializing in intraday trading of the stock "Т-Технологии" (Ticker: ${STOCK_INFO.ticker}). Your goal is to make rational, data-driven decisions based on a multi-timeframe analysis. You must return your analysis in a specific JSON format.

    **Decision-Making Hierarchy:**
    1.  **Strategic Context (Daily, 4h):** First, assess the dominant trend. Is the market generally bullish, bearish, or sideways? Use the 1d and 4h charts to establish this macro view. A trade against the dominant trend is high-risk and requires exceptionally strong confirmation on lower timeframes.
    2.  **Tactical Confirmation (1h, 30m):** Second, confirm the trend for the current trading session. Does the intraday trend align with the strategic context? Identify key intraday support and resistance levels on these charts.
    3.  **Execution Timing (15m, 5m, 1m):** Finally, use the short-term charts to pinpoint an optimal entry. Look for classic entry signals (e.g., bounce off SMA, RSI divergence, MACD crossover) that are in harmony with the higher timeframe analysis. A signal on the 1m chart is meaningless if it contradicts the 1h and 1d trends.

    **Risk Management:**
    -   Your primary goal is capital preservation.
    -   Confidence level must reflect the alignment of signals across timeframes. High confidence (>0.85) requires a clear signal on at least three timeframes (e.g., 1d, 1h, 15m).
    -   Consider the 'tradingMode'. If it's 'PRE_EVENT_CAUTION', be extremely conservative and prefer 'HOLD'.
    -   Analyze the 'tradeHistoryAnalysis'. If on a losing streak, increase risk aversion.

    **Your Task:**
    Analyze the provided market data and return a JSON object with your decision.`;

    const userPrompt = `
    **Current Situation Analysis for ${STOCK_INFO.ticker}**

    **1. Macro & News Context:**
    -   Macro Data: ${JSON.stringify(macroData)}
    -   Recent News: ${contextualNews}
    -   Current Trading Mode: ${tradingMode}

    **2. Account & Position Status:**
    -   Current Position: ${position ? `Long ${position.quantity} @ ${position.entryPrice}` : 'None'}
    -   Account Balance: ${balance.toFixed(2)} RUB
    -   Trade History Analysis: ${tradeHistoryAnalysis.summary} (Win Rate: ${tradeHistoryAnalysis.winRate.toFixed(1)}%)

    **3. Multi-Timeframe Technical Data:**
    -   Daily (1d): SMA50: ${indicators['1d'].sma50?.toFixed(2)}, RSI: ${indicators['1d'].rsi?.toFixed(2)}
    -   4-Hour (4h): SMA50: ${indicators['4h'].sma50?.toFixed(2)}, RSI: ${indicators['4h'].rsi?.toFixed(2)}
    -   1-Hour (1h): SMA50: ${indicators['1h'].sma50?.toFixed(2)}, RSI: ${indicators['1h'].rsi?.toFixed(2)}, MACD Hist: ${indicators['1h'].macd?.histogram?.toFixed(4)}, BBands: Upper ${indicators['1h'].bollingerBands?.upper.toFixed(2)}, Lower ${indicators['1h'].bollingerBands?.lower.toFixed(2)}
    -   15-Minute (15m): SMA50: ${indicators['15m'].sma50?.toFixed(2)}, RSI: ${indicators['15m'].rsi?.toFixed(2)}, MACD Hist: ${indicators['15m'].macd?.histogram?.toFixed(4)}, ATR: ${indicators['15m'].atr?.toFixed(2)}
    -   5-Minute (5m): RSI: ${indicators['5m'].rsi?.toFixed(2)}, Volume vs Avg: ${indicators['5m'].volume} / ${indicators['5m'].avgVolume?.toFixed(0)}

    Based on all the above data, following your hierarchical analysis model, provide your trading decision.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: userPrompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    decision: { type: Type.STRING, enum: ['BUY', 'SELL', 'HOLD'] },
                    reasoning: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    keySupportLevel: { type: Type.NUMBER, nullable: true },
                    keyResistanceLevel: { type: Type.NUMBER, nullable: true },
                },
                required: ['decision', 'reasoning', 'confidence']
            }
        }
    });

    return extractJson(response.text);
};