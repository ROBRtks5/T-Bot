import { useState, useEffect, useRef, useCallback } from 'react';
import {
  BotStatus, ConnectionStatus, Position, Account, LogEntry, LogType,
  MarketAnalysis, MultiTimeframeChartData, TradeHistoryEntry, HealthState,
  MacroMarketData, VolatilityMode, TradingMode, TradeDirection,
  TradeAnalysisResult, MultiTimeframeIndicators
} from '../types';
import * as tInvestService from '../services/tInvestService';
import * as geminiService from '../services/geminiService';
import * as marketDataService from '../services/marketDataService';
import * as tradeHistoryService from '../services/tradeHistoryService';
import * as positionService from '../services/positionService';
import { isMarketOpen } from '../utils/marketTime';
import { 
    ANALYSIS_WATCHER_INTERVAL, 
    ANALYSIS_PRICE_DEVIATION_ATR_THRESHOLD, 
    ANALYSIS_MAX_INTERVAL_SECONDS,
    MIN_ANALYSIS_INTERVAL_SECONDS,
    GEMINI_WARMUP_DELAY_SECONDS,
    STOCK_INFO,
} from '../constants';

const T_INVEST_API_KEY_LS = 't-invest-api-key';

const initialChartData: MultiTimeframeChartData = {
  '1m': [], '5m': [], '15m': [], '30m': [], '1h': [], '4h': [], '1d': []
};

const initialHealth: HealthState = {
    status: 'OK', statusMessage: 'Idle', lastCycleDurationMs: null, consecutiveErrors: 0, lastCheck: new Date().toISOString()
};

const initialMacroData: MacroMarketData = {
    keyRate: 'N/A', usdRubRate: 'N/A', imoex: 'N/A', nextEventDate: null
};

const initialIndicators: MultiTimeframeIndicators = {
    '1m': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '5m': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '15m': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '30m': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '1h': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '4h': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
    '1d': { sma50: null, rsi: null, atr: null, avgAtr: null, macd: null, bollingerBands: null, volume: null, avgVolume: null, obv: null },
};

export const useTradingBot = () => {
    const [status, setStatus] = useState<BotStatus>(BotStatus.STOPPED);
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(ConnectionStatus.DISCONNECTED);
    const [position, setPosition] = useState<Position | null>(null);
    const [account, setAccount] = useState<Account | null>(null);
    const [chartData, setChartData] = useState<MultiTimeframeChartData>(initialChartData);
    const [indicators, setIndicators] = useState<MultiTimeframeIndicators>(initialIndicators);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [currentAnalysis, setCurrentAnalysis] = useState<MarketAnalysis | null>(null);
    const [tradeHistory, setTradeHistory] = useState<TradeHistoryEntry[]>([]);
    const [health, setHealth] = useState<HealthState>(initialHealth);
    const [macroData, setMacroData] = useState<MacroMarketData>(initialMacroData);
    const [contextualNews, setContextualNews] = useState<string>("Awaiting AI analysis...");
    const [volatilityMode, setVolatilityMode] = useState<VolatilityMode>(VolatilityMode.NORMAL);
    const [tradingMode, setTradingMode] = useState<TradingMode>(TradingMode.NORMAL);
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
    const [isKeyRequired, setIsKeyRequired] = useState(true);

    const analysisWatcherTimer = useRef<number | null>(null);
    const lastAnalysisTimestamp = useRef<number>(0);
    const figiRef = useRef<string | null>(null);
    const logCounter = useRef(0);
    const statusRef = useRef(status);
    statusRef.current = status;
    const cancellationRef = useRef({ isCancelled: false });

    const addLog = useCallback((type: LogType, message: string) => {
        const newLog: LogEntry = { id: logCounter.current++, timestamp: new Date().toLocaleTimeString(), type, message };
        setLogs(prev => [newLog, ...prev.slice(0, 100)]);
    }, []);

    const updateHealth = useCallback((partialHealth: Partial<HealthState>) => {
        setHealth(prev => ({ ...prev, ...partialHealth, lastCheck: new Date().toISOString() }));
    }, []);

    // --- Bot Lifecycle: Stop (Declared before Start) ---
    const stopBot = useCallback(() => {
        if (statusRef.current === BotStatus.STOPPED) return;
        
        cancellationRef.current.isCancelled = true;
        if (analysisWatcherTimer.current) {
            clearTimeout(analysisWatcherTimer.current);
            analysisWatcherTimer.current = null;
        }
        setStatus(BotStatus.STOPPED);
        addLog(LogType.WARNING, 'Бот остановлен.');
    }, [addLog]);

    const handleSaveApiKey = useCallback(async (apiKey: string) => {
        addLog(LogType.INFO, 'Сохранение API ключа...');
        localStorage.setItem(T_INVEST_API_KEY_LS, apiKey);
        setIsApiKeyModalOpen(false);
        try {
            setConnectionStatus(ConnectionStatus.CONNECTING);
            const isInitialized = await tInvestService.initializeApi(apiKey);
            if (isInitialized) {
                setConnectionStatus(ConnectionStatus.CONNECTED);
                setIsKeyRequired(false);
                addLog(LogType.SUCCESS, 'API T-Bank успешно инициализирован.');
            } else throw new Error("Initialization returned false.");
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            addLog(LogType.ERROR, `Ошибка инициализации API: ${errorMessage}`);
            localStorage.removeItem(T_INVEST_API_KEY_LS);
            setConnectionStatus(ConnectionStatus.DISCONNECTED);
            setIsKeyRequired(true);
            setIsApiKeyModalOpen(true);
        }
    }, [addLog]);

    const checkAndRefetchContext = useCallback(async () => {
        let contextUpdated = false;
        try {
            if (macroData.keyRate === 'N/A' || !macroData.keyRate) {
                const freshMacroData = await geminiService.getMacroMarketData();
                setMacroData(prev => ({ ...prev, ...freshMacroData }));
                contextUpdated = true;
                addLog(LogType.INFO, 'Successfully recovered Macro-Economic data.');
            }
             if (contextualNews.includes('unavailable')) {
                const freshNews = await geminiService.getContextualNews();
                setContextualNews(freshNews);
                contextUpdated = true;
                addLog(LogType.INFO, 'Successfully recovered Contextual News.');
            }
        } catch (error) {
            console.warn('Self-healing attempt for AI context failed. Will retry later.', error);
        }
        return contextUpdated;
    }, [macroData, contextualNews, addLog]);

    const runAnalysisCycle = useCallback(async () => {
        if (statusRef.current !== BotStatus.RUNNING) return;
        
        const startTime = Date.now();
        lastAnalysisTimestamp.current = startTime;
        setStatus(BotStatus.ANALYZING);
        addLog(LogType.INFO, 'Начинаем новый цикл анализа...');

        try {
            if (!isMarketOpen()) {
                addLog(LogType.WARNING, 'Рынок закрыт. Анализ отложен.');
                updateHealth({ status: 'OK', statusMessage: 'Market Closed' });
                return;
            }

            await checkAndRefetchContext();

            addLog(LogType.INFO, 'Обновление данных реального времени...');
            const [fetchedAccount, fetchedPosition, freshCandles] = await Promise.all([
                tInvestService.getAccount(),
                tInvestService.getPosition(figiRef.current!),
                marketDataService.fetchLatestCandles(figiRef.current!, chartData, tInvestService),
            ]);
            
            setAccount(fetchedAccount);
            setPosition(fetchedPosition);
            setChartData(freshCandles);

            const freshIndicators = marketDataService.calculateAllIndicators(freshCandles);
            setIndicators(freshIndicators);
            
            const tradeAnalysis: TradeAnalysisResult = tradeHistoryService.analyzeTradeHistory(tradeHistory);

            addLog(LogType.AI, '🤖 Gemini анализирует ситуацию...');
            const decision = await geminiService.getTradingDecision(freshCandles, freshIndicators, fetchedPosition, contextualNews, fetchedAccount.balance, tradeAnalysis, macroData, tradingMode);
            
            setCurrentAnalysis(decision);
            addLog(LogType.AI, `🤖 Решение: ${decision.decision} (Уверенность: ${(decision.confidence * 100).toFixed(1)}%)`);
            addLog(LogType.INFO, `Обоснование: ${decision.reasoning}`);

            if (decision.decision === 'BUY' && !fetchedPosition) {
                addLog(LogType.SUCCESS, `Выполняем покупку...`);
                const success = await tInvestService.placeOrder(figiRef.current!, STOCK_INFO.lotSize, 0, TradeDirection.BUY);
                if (success) {
                    addLog(LogType.SUCCESS, 'Ордер на покупку исполнен. Обновляем состояние позиции.');
                    const newPosition = await tInvestService.getPosition(figiRef.current!);
                    setPosition(newPosition);
                } else {
                    addLog(LogType.ERROR, 'Ошибка исполнения ордера на покупку.');
                }
            } else if (decision.decision === 'SELL' && fetchedPosition) {
                 addLog(LogType.SUCCESS, `Выполняем продажу для закрытия позиции...`);
                 const result = await tInvestService.closePosition(figiRef.current!, 0);
                 if (result) {
                     addLog(LogType.SUCCESS, `Позиция закрыта. PNL: ${result.pnl.toFixed(2)} RUB`);
                     const newTrade: TradeHistoryEntry = {
                        outcome: result.pnl > 0 ? 'Success' : 'Failure',
                        pnl: result.pnl,
                        decisionReason: decision.reasoning,
                        exitReason: 'AI_SIGNAL',
                        supportAtDecision: decision.keySupportLevel,
                        resistanceAtDecision: decision.keyResistanceLevel,
                     };
                     tradeHistoryService.addTradeToHistory(newTrade);
                     setTradeHistory(prev => [...prev, newTrade]);
                     setPosition(null);
                 } else {
                     addLog(LogType.ERROR, 'Ошибка исполнения ордера на продажу.');
                 }
            } else {
                addLog(LogType.INFO, 'Действий не требуется. Удерживаем позицию.');
            }
            
            updateHealth({ status: 'OK', statusMessage: 'Cycle OK', consecutiveErrors: 0, lastCycleDurationMs: Date.now() - startTime });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            addLog(LogType.ERROR, `Ошибка в цикле анализа: ${errorMessage}`);
            updateHealth(prev => ({ status: 'ERROR', statusMessage: 'Cycle Failed', consecutiveErrors: prev.consecutiveErrors + 1 }));
        } finally {
            if (statusRef.current === BotStatus.ANALYZING) {
                setStatus(BotStatus.RUNNING);
            }
        }
    }, [addLog, chartData, contextualNews, macroData, tradeHistory, tradingMode, updateHealth, checkAndRefetchContext]);

    const watchMarket = useCallback(() => {
        let lastPrice = chartData['1m'][chartData['1m'].length - 1]?.price || 0;
        
        const watcher = async () => {
            if (statusRef.current !== BotStatus.RUNNING) return;
            
            const currentPrice = chartData['1m'][chartData['1m'].length - 1]?.price;
            const currentAtr = indicators['15m']?.atr;
            let triggerAnalysis = false;
            
            if ((Date.now() - lastAnalysisTimestamp.current) > ANALYSIS_MAX_INTERVAL_SECONDS * 1000) {
                addLog(LogType.INFO, 'Плановый анализ из-за тайм-аута.');
                triggerAnalysis = true;
            }
            
            if (currentPrice && currentAtr && lastPrice) {
                const priceDeviation = Math.abs(currentPrice - lastPrice);
                if (priceDeviation > currentAtr * ANALYSIS_PRICE_DEVIATION_ATR_THRESHOLD) {
                    addLog(LogType.INFO, 'Обнаружено значительное движение цены, запускаем анализ.');
                    triggerAnalysis = true;
                }
            }
            
            if (triggerAnalysis) {
                if ((Date.now() - lastAnalysisTimestamp.current) < MIN_ANALYSIS_INTERVAL_SECONDS * 1000) {
                     addLog(LogType.WARNING, `Анализ отложен для соблюдения лимита (${MIN_ANALYSIS_INTERVAL_SECONDS}с).`);
                } else {
                     await runAnalysisCycle();
                }
            }
            
            lastPrice = currentPrice || lastPrice;
            analysisWatcherTimer.current = setTimeout(watcher, ANALYSIS_WATCHER_INTERVAL);
        };
        watcher();
    }, [chartData, indicators, runAnalysisCycle, addLog]);

    const startBot = useCallback(async () => {
        if (statusRef.current !== BotStatus.STOPPED || isKeyRequired) return;

        addLog(LogType.INFO, 'Запуск бота...');
        setStatus(BotStatus.WARMING_UP);
        cancellationRef.current.isCancelled = false;
        
        try {
            addLog(LogType.INFO, '[1/7] Инициализация T-Invest API...');
            const { figi } = await tInvestService.resolveFigi();
            figiRef.current = figi;
            addLog(LogType.SUCCESS, `[2/7] FIGI получен: ${figi}`);

            const [acc, pos] = await Promise.all([tInvestService.getAccount(), tInvestService.getPosition(figi)]);
            setAccount(acc);
            setPosition(pos);
            addLog(LogType.SUCCESS, `[3/7] Данные счета и позиции загружены. Баланс: ${acc.balance.toFixed(2)} RUB.`);

            const initialCandles = await marketDataService.fetchInitialChartData(figi, tInvestService, (log) => addLog(LogType.INFO, log));
            setChartData(initialCandles);
            setIndicators(marketDataService.calculateAllIndicators(initialCandles));
            addLog(LogType.SUCCESS, '[4/7] Исторические данные и индикаторы загружены.');

            if (cancellationRef.current.isCancelled) { stopBot(); return; }

            const warmupSteps = [
                async () => {
                    addLog(LogType.INFO, '[5/7] Запрос макроэкономических данных...');
                    const data = await geminiService.getMacroMarketData();
                    setMacroData(prev => ({...prev, ...data}));
                },
                async () => {
                    addLog(LogType.INFO, '[6/7] Запрос даты след. события...');
                    const eventDate = await geminiService.getUpcomingEventDate();
                    setMacroData(prev => ({...prev, nextEventDate: eventDate}));
                },
                async () => {
                    addLog(LogType.INFO, '[7/7] Запрос контекстных новостей...');
                    const news = await geminiService.getContextualNews();
                    setContextualNews(news);
                }
            ];

            for (let i = 0; i < warmupSteps.length; i++) {
                try {
                    await warmupSteps[i]();
                } catch (error) {
                    addLog(LogType.WARNING, `[Шаг ${i+5}/7] Не удалось загрузить часть AI-контекста. Бот запустится без этих данных и попытается восстановить их позже. Ошибка: ${error instanceof Error ? error.message : String(error)}`);
                }
                if (i < warmupSteps.length - 1) {
                     if (cancellationRef.current.isCancelled) { stopBot(); return; }
                     addLog(LogType.INFO, `... Ожидание ${GEMINI_WARMUP_DELAY_SECONDS}с для API cooldown...`);
                     await new Promise(res => setTimeout(res, GEMINI_WARMUP_DELAY_SECONDS * 1000));
                }
            }
            
            addLog(LogType.SUCCESS, 'Разогрев завершен. Бот в боевом режиме.');
            setStatus(BotStatus.RUNNING);
        
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            addLog(LogType.ERROR, `Критическая ошибка при запуске: ${errorMessage}`);
            setStatus(BotStatus.ERROR);
            stopBot();
        }
    }, [addLog, isKeyRequired, stopBot]);
    
    useEffect(() => {
        const savedApiKey = localStorage.getItem(T_INVEST_API_KEY_LS);
        if (savedApiKey) {
            handleSaveApiKey(savedApiKey);
        } else {
            setIsKeyRequired(true);
            setIsApiKeyModalOpen(true);
        }
        setTradeHistory(tradeHistoryService.loadTradeHistory());
    }, [handleSaveApiKey]);

    useEffect(() => {
        if (status === BotStatus.RUNNING) {
            watchMarket();
        } else {
            if (analysisWatcherTimer.current) {
                clearTimeout(analysisWatcherTimer.current);
            }
        }
        return () => {
            if (analysisWatcherTimer.current) clearTimeout(analysisWatcherTimer.current);
        };
    }, [status, watchMarket]);
    
    useEffect(() => {
        if (position) positionService.savePosition(position);
        else positionService.clearPosition();
    }, [position]);

    return {
        status, connectionStatus, position, account, chartData, logs, currentAnalysis,
        tradeHistory, health, macroData, volatilityMode, tradingMode,
        isApiKeyModalOpen, isKeyRequired,
        startBot, stopBot,
        handleClearHistory: () => { setTradeHistory([]); tradeHistoryService.clearTradeHistory(); },
        handleImportHistory: (json: string) => setTradeHistory(tradeHistoryService.importHistory(json)),
        handleSaveApiKey, setIsApiKeyModalOpen
    };
};