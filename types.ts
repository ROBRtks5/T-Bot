// types.ts
// FIX: Defining all shared types for the application to resolve module resolution errors.

export enum BotStatus {
  RUNNING = 'RUNNING',
  ANALYZING = 'ANALYZING',
  STOPPED = 'STOPPED',
  ERROR = 'ERROR',
  WARMING_UP = 'WARMING_UP'
}

export enum ConnectionStatus {
  CONNECTED = 'CONNECTED',
  CONNECTING = 'CONNECTING',
  DISCONNECTED = 'DISCONNECTED',
}

export enum TradeDirection {
  BUY = 'BUY',
  SELL = 'SELL',
}

export enum LogType {
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  WARNING = 'WARNING',
  AI = 'AI',
}

export interface ChartDataPoint {
  time: number;
  price: number;
  high: number;
  low: number;
  volume: number;
}

export type CandleInterval = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';

export interface MultiTimeframeChartData {
    '1m': ChartDataPoint[];
    '5m': ChartDataPoint[];
    '15m': ChartDataPoint[];
    '30m': ChartDataPoint[];
    '1h': ChartDataPoint[];
    '4h': ChartDataPoint[];
    '1d': ChartDataPoint[];
}

export interface Position {
  quantity: number;
  entryPrice: number;
  direction: TradeDirection;
  pnl?: number; // Live P&L, optional
  takeProfitTarget?: number;
}

export interface Account {
  balance: number;
  currency: string;
}

export interface BotConfig {
  analysisInterval: number; // in seconds
}

export enum VolatilityMode {
    CALM = 'CALM',
    NORMAL = 'NORMAL',
    VOLATILE = 'VOLATILE'
}

export enum TradingMode {
  NORMAL = 'NORMAL',
  PRE_EVENT_CAUTION = 'PRE_EVENT_CAUTION',
  POST_EVENT_VOLATILITY = 'POST_EVENT_VOLATILITY',
}

export interface LogEntry {
  id: number;
  timestamp: string;
  type: LogType;
  message: string;
}

export interface MacdResult {
    macdLine: number;
    signalLine: number;
    histogram: number;
}

export interface BollingerBandsResult {
    upper: number;
    middle: number;
    lower: number;
}

export interface TechnicalIndicators {
  sma50: number | null;
  rsi: number | null;
  atr: number | null;
  avgAtr: number | null;
  macd: MacdResult | null;
  bollingerBands: BollingerBandsResult | null;
  volume: number | null;
  avgVolume: number | null;
  obv: number | null;
}

export interface MultiTimeframeIndicators {
    '1m': TechnicalIndicators;
    '5m': TechnicalIndicators;
    '15m': TechnicalIndicators;
    '30m': TechnicalIndicators;
    '1h': TechnicalIndicators;
    '4h': TechnicalIndicators;
    '1d': TechnicalIndicators;
}

export interface MarketAnalysis {
  decision: 'BUY' | 'SELL' | 'HOLD';
  reasoning: string;
  confidence: number;
  keySupportLevel: number | null;
  keyResistanceLevel: number | null;
}

export interface TradeHistoryEntry {
  outcome: 'Success' | 'Failure';
  pnl: number;
  decisionReason: string;
  exitReason: 'AI_SIGNAL' | 'TAKE_PROFIT';
  supportAtDecision: number | null;
  resistanceAtDecision: number | null;
}

export interface TradeAnalysisResult {
    winRate: number;
    profitFactor: number;
    maxConsecutiveWins: number;
    maxConsecutiveLosses: number;
    summary: string;
}


export interface HealthState {
    status: 'OK' | 'WARNING' | 'ERROR';
    statusMessage: string;
    lastCycleDurationMs: number | null;
    consecutiveErrors: number;
    lastCheck: string;
}

export interface MacroMarketData {
    keyRate: string;
    usdRubRate: string;
    imoex: string;
    nextEventDate: string | null;
}

export interface Achievement {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export interface PersistentState {
    position: Position | null;
}

export interface ApiCandle {
  time: string;
  open: { units: string; nano: number };
  high: { units: string; nano: number };
  low: { units: string; nano: number };
  close: { units: string; nano: number };
  volume: string;
  isComplete: boolean;
}

export type TInvestServiceType = {
  initializeApi(apiKey: string): Promise<boolean>;
  resolveFigi(): Promise<{ figi: string; classCode: string }>;
  getAccount(): Promise<Account>;
  getPosition(figi: string): Promise<Position | null>;
  placeOrder(figi: string, quantity: number, price: number, direction: TradeDirection): Promise<boolean>;
  closePosition(figi: string, price: number): Promise<{ pnl: number } | null>;
  fetchCandles(figi: string, interval: CandleInterval, from: Date, to: Date): Promise<ChartDataPoint[]>;
}