import React from 'react';
import Card from './ui/Card';
import { VolatilityMode, TradingMode } from '../types';

interface StrategyInfoPanelProps {
    volatilityMode: VolatilityMode;
    tradingMode: TradingMode;
    nextEventDate: string | null;
}

const StrategyInfoPanel: React.FC<StrategyInfoPanelProps> = ({ volatilityMode, tradingMode, nextEventDate }) => {
    
    const volatilityStyles = {
        [VolatilityMode.CALM]: { text: 'Спокойный', color: 'text-blue-400', icon: '❄️' },
        [VolatilityMode.NORMAL]: { text: 'Нормальный', color: 'text-green-400', icon: '⚖️' },
        [VolatilityMode.VOLATILE]: { text: 'Волатильный', color: 'text-yellow-400', icon: '⚡️' },
    };

    const tradingModeStyles = {
        [TradingMode.NORMAL]: { text: 'Стандартный', color: 'text-green-400', icon: '👍' },
        [TradingMode.PRE_EVENT_CAUTION]: { text: 'Осторожность', color: 'text-yellow-400', icon: '⚠️' },
        [TradingMode.POST_EVENT_VOLATILITY]: { text: 'Волатильность', color: 'text-orange-400', icon: '🔥' },
    };

    const currentVolatilityStyle = volatilityStyles[volatilityMode];
    const currentTradingModeStyle = tradingModeStyles[tradingMode];

    return (
        <Card title="Стратегия и События">
            <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                    <span className="text-gray-400">Режим Волатильности:</span>
                    <span className={`font-semibold ${currentVolatilityStyle.color}`}>{currentVolatilityStyle.icon} {currentVolatilityStyle.text}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-gray-400">Торговый Режим:</span>
                    <span className={`font-semibold ${currentTradingModeStyle.color}`}>{currentTradingModeStyle.icon} {currentTradingModeStyle.text}</span>
                </div>
                 <div className="border-t border-gray-700/50"></div>
                <div className="flex justify-between items-center">
                    <span className="text-gray-400">След. фин. отчет:</span>
                    <span className="font-mono text-white">{nextEventDate || 'Нет данных'}</span>
                </div>
            </div>
        </Card>
    );
};

export default StrategyInfoPanel;