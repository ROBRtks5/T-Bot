// FIX: Implementing the main Dashboard component that lays out all UI panels.
import React from 'react';
import { useTradingBot } from '../hooks/useTradingBot';
import StatusPanel from './StatusPanel';
import ChartPanel from './ChartPanel';
import ConfigPanel from './ConfigPanel';
import LogPanel from './LogPanel';
import StockInfoPanel from './StockInfoPanel';
import BotReportPanel from './BotReportPanel';
import TradeHistoryPanel from './TradeHistoryPanel';
import HealthMonitorPanel from './HealthMonitorPanel';
import MarketContextPanel from './MarketContextPanel';
import BotAvatarPanel from './BotAvatarPanel';
import ConfirmationDialog from './ui/ConfirmationDialog';
import StrategyInfoPanel from './StrategyInfoPanel';
import ApiKeyModal from './ui/ApiKeyModal';

const Dashboard: React.FC = () => {
    const {
        status, connectionStatus, position, account, chartData, logs, currentAnalysis,
        tradeHistory, health, macroData, volatilityMode, tradingMode,
        isApiKeyModalOpen, isKeyRequired,
        startBot, stopBot,
        handleClearHistory, handleImportHistory, handleSaveApiKey, setIsApiKeyModalOpen
    } = useTradingBot();

    const [isStopConfirmOpen, setStopConfirmOpen] = React.useState(false);
    const [isClearHistoryConfirmOpen, setClearHistoryConfirmOpen] = React.useState(false);
    
    const handleStopClick = () => {
        if (position) {
            setStopConfirmOpen(true);
        } else {
            stopBot();
        }
    };
    
    const handleConfirmStop = () => {
        stopBot();
        setStopConfirmOpen(false);
    };

    const handleClearHistoryClick = () => {
        setClearHistoryConfirmOpen(true);
    };

    const handleConfirmClearHistory = () => {
        handleClearHistory();
        setClearHistoryConfirmOpen(false);
    };

    return (
        <div className="p-4 sm:p-6 space-y-4">
            <ApiKeyModal
                isOpen={isApiKeyModalOpen || isKeyRequired && status === 'STOPPED'}
                onClose={() => setIsApiKeyModalOpen(false)}
                onSave={handleSaveApiKey}
            />
            <ConfirmationDialog
                isOpen={isStopConfirmOpen}
                onClose={() => setStopConfirmOpen(false)}
                onConfirm={handleConfirmStop}
                title="Confirm Stop Bot"
            >
                You have an open position. Stopping the bot will NOT automatically close it. Are you sure you want to stop?
            </ConfirmationDialog>
             <ConfirmationDialog
                isOpen={isClearHistoryConfirmOpen}
                onClose={() => setClearHistoryConfirmOpen(false)}
                onConfirm={handleConfirmClearHistory}
                title="Confirm Clear History"
            >
                Are you sure you want to permanently delete the trade history? This action cannot be undone.
            </ConfirmationDialog>

            <StatusPanel
                status={status}
                position={position}
                account={account}
                connectionStatus={connectionStatus}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 space-y-4">
                    <ChartPanel data={chartData['1m']} position={position} />
                    <BotReportPanel analysis={currentAnalysis} history={tradeHistory} />
                </div>
                <div className="space-y-4">
                    <ConfigPanel
                        status={status}
                        onStart={startBot}
                        onStop={handleStopClick}
                        isKeyRequired={isKeyRequired}
                    />
                    <StrategyInfoPanel 
                        volatilityMode={volatilityMode}
                        tradingMode={tradingMode}
                        nextEventDate={macroData.nextEventDate}
                    />
                    <LogPanel logs={logs} />
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 <BotAvatarPanel history={tradeHistory} />
                 <MarketContextPanel data={macroData} />
                 <HealthMonitorPanel health={health} />
            </div>

            <TradeHistoryPanel history={tradeHistory} onClear={handleClearHistoryClick} onImport={handleImportHistory}/>
            
            <StockInfoPanel />
        </div>
    );
};

export default Dashboard;