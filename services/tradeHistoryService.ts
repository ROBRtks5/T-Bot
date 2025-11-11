// services/tradeHistoryService.ts
import { TradeHistoryEntry, TradeAnalysisResult } from '../types';

const STORAGE_KEY = 'tbank-bot-trade-history';

/**
 * Loads the trade history from localStorage.
 * @returns {TradeHistoryEntry[]} The parsed trade history or an empty array if not found or invalid.
 */
export const loadTradeHistory = (): TradeHistoryEntry[] => {
  try {
    const storedHistory = localStorage.getItem(STORAGE_KEY);
    if (storedHistory) {
      const parsed = JSON.parse(storedHistory);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (error) {
    console.error('Failed to load or parse trade history from localStorage:', error);
  }
  return [];
};

/**
 * Saves the entire trade history to localStorage.
 * @param {TradeHistoryEntry[]} history The trade history array to save.
 */
const saveTradeHistory = (history: TradeHistoryEntry[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error('Failed to save trade history to localStorage:', error);
  }
};

/**
 * Adds a new trade to the persistent history.
 * @param {TradeHistoryEntry} newTrade The new trade entry to add.
 */
export const addTradeToHistory = (newTrade: TradeHistoryEntry): void => {
  const currentHistory = loadTradeHistory();
  const updatedHistory = [...currentHistory, newTrade].slice(-100);
  saveTradeHistory(updatedHistory);
};

/**
 * Clears the trade history from localStorage.
 */
export const clearTradeHistory = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear trade history from localStorage:', error);
  }
};

/**
 * Triggers a browser download of the current trade history.
 */
export const exportHistory = (): void => {
    const history = loadTradeHistory();
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tbank-bot-history-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

/**
 * Parses and validates imported history from a JSON string.
 * @param {string} jsonContent The JSON content from the imported file.
 * @returns {TradeHistoryEntry[]} The validated trade history.
 * @throws {Error} if the content is not valid JSON or doesn't match the expected structure.
 */
export const importHistory = (jsonContent: string): TradeHistoryEntry[] => {
    try {
        const parsed = JSON.parse(jsonContent);
        if (!Array.isArray(parsed)) {
            throw new Error('Imported file is not a valid JSON array.');
        }
        const validatedHistory = parsed.filter(item => typeof item.pnl === 'number' && typeof item.decisionReason === 'string');
        saveTradeHistory(validatedHistory);
        return validatedHistory;
    } catch (e) {
        throw new Error('Failed to parse or validate the imported history file.');
    }
};

/**
 * Analyzes the trade history to extract performance metrics and actionable insights.
 * @param {TradeHistoryEntry[]} history The trade history array.
 * @returns {TradeAnalysisResult} The analysis results.
 */
export const analyzeTradeHistory = (history: TradeHistoryEntry[]): TradeAnalysisResult => {
    if (history.length === 0) {
        return {
            winRate: 0,
            profitFactor: 0,
            maxConsecutiveWins: 0,
            maxConsecutiveLosses: 0,
            summary: "No trades yet in this session."
        };
    }

    let profitableTrades = 0;
    let totalProfit = 0;
    let totalLoss = 0;
    let consecutiveWins = 0;
    let maxConsecutiveWins = 0;
    let consecutiveLosses = 0;
    let maxConsecutiveLosses = 0;

    for (const trade of history) {
        if (trade.outcome === 'Success') {
            profitableTrades++;
            totalProfit += trade.pnl;
            consecutiveWins++;
            maxConsecutiveLosses = Math.max(maxConsecutiveLosses, consecutiveLosses);
            consecutiveLosses = 0;
        } else {
            totalLoss += Math.abs(trade.pnl);
            consecutiveLosses++;
            maxConsecutiveWins = Math.max(maxConsecutiveWins, consecutiveWins);
            consecutiveWins = 0;
        }
    }
    maxConsecutiveWins = Math.max(maxConsecutiveWins, consecutiveWins);
    maxConsecutiveLosses = Math.max(maxConsecutiveLosses, consecutiveLosses);

    const winRate = (profitableTrades / history.length) * 100;
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0;
    
    let summary = "";
    if (history.length > 3) {
        const lastTrade = history[history.length-1];
        if (consecutiveLosses >= 2) {
            summary = `Currently on a ${consecutiveLosses}-trade losing streak. Re-evaluate strategy and prioritize capital preservation.`;
        } else if (consecutiveWins >= 3) {
            summary = `On a ${consecutiveWins}-trade winning streak. Maintain discipline and avoid overconfidence.`
        } else if (lastTrade.outcome === 'Failure') {
            summary = `Last trade was a loss. Analyze the reason ('${lastTrade.decisionReason}') and avoid repeating mistakes.`
        }
    } else {
        summary = "Awaiting more trade data for deeper analysis."
    }

    return { winRate, profitFactor, maxConsecutiveWins, maxConsecutiveLosses, summary };
};