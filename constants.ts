// constants.ts

export const STOCK_INFO = {
  // Corrected to "Т-Технологии" as per user's repeated instructions.
  ticker: 'T', 
  figi: 'TCS00A107UL4', // This is the correct FIGI for Ticker 'T' on MOEX.
  isin: 'RU000A107UL4',
  name: 'Т-Технологии МКПАО ао',
  shortName: 'Т-Техно ао',
  currency: 'RUB',
  lotSize: 1,
};

export const STOCK_DETAILS = {
  'ISIN код': STOCK_INFO.isin,
  'Идентификатор режима торгов': 'TQBR',
  'Уровень листинга': '1',
  'Режим торгов': 'Т+: Акции и ДР - безадрес.',
  'Бумаги для КВИ': 'Нет',
  'Дата начала торгов': '28.10.2019',
};

export const TINVEST_APP_NAME = 'gemini.tbank.trading.bot.v1';

// --- Analysis Logic Constants ---

// The interval for the lightweight market watcher (in milliseconds).
export const ANALYSIS_WATCHER_INTERVAL = 3 * 1000; // 3 seconds

// The price deviation threshold (as a factor of ATR) to trigger a full analysis.
// e.g., 0.25 means if the price moves by 25% of the 15m ATR, trigger analysis.
export const ANALYSIS_PRICE_DEVIATION_ATR_THRESHOLD = 0.25;

// The maximum time (in seconds) to wait before forcing an analysis, even if the market is calm.
export const ANALYSIS_MAX_INTERVAL_SECONDS = 5 * 60; // 5 minutes

// The minimum time (in seconds) between two consecutive full analysis cycles to prevent API spam.
// Increased to 20s for an extra safety margin.
export const MIN_ANALYSIS_INTERVAL_SECONDS = 20;

// The delay between sequential Gemini API calls during the warmup phase.
// Radically increased to 65s to provide a massive safety buffer and guarantee no rate-limiting.
export const GEMINI_WARMUP_DELAY_SECONDS = 65;
