// FIX: Implementing the BotReportPanel component to display AI analysis and performance stats.
import React from 'react';
import { MarketAnalysis, TradeHistoryEntry } from '../types';
import Card from './ui/Card';

interface BotReportPanelProps {
  analysis: MarketAnalysis | null;
  history: TradeHistoryEntry[];
}

const BotReportPanel: React.FC<BotReportPanelProps> = ({ analysis, history }) => {
    
  const stats = React.useMemo(() => {
    if (history.length === 0) {
        return { totalPnl: 0, winRate: 0, totalTrades: 0, profitableTrades: 0, losingTrades: 0 };
    }
    const totalPnl = history.reduce((acc, trade) => acc + trade.pnl, 0);
    const profitableTrades = history.filter(t => t.pnl > 0).length;
    const winRate = (profitableTrades / history.length) * 100;
    const losingTrades = history.length - profitableTrades;

    return { totalPnl, winRate, totalTrades: history.length, profitableTrades, losingTrades };
  }, [history]);

  const getDecisionColor = (decision: string | undefined) => {
    switch (decision) {
      case 'BUY': return 'text-green-400';
      case 'SELL': return 'text-red-400';
      case 'HOLD': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const StatItem: React.FC<{ label: string; value: string | number; color?: string }> = ({ label, value, color = 'text-white' }) => (
    <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-gray-900/50">
        <span className="text-xs text-gray-400">{label}</span>
        <span className={`text-lg font-bold ${color}`}>{value}</span>
    </div>
  );

  return (
    <Card title="AI Analysis & Performance Report">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* AI Analysis Side */}
            <div className="space-y-3 p-3 rounded-lg bg-gray-700/30">
                <h3 className="text-md font-semibold text-gray-300 border-b border-gray-600 pb-2">Latest AI Analysis</h3>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Decision:</span>
                    <span className={`font-bold text-lg ${getDecisionColor(analysis?.decision)}`}>{analysis?.decision || '...'}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Confidence:</span>
                    <span className="font-mono text-white">
                        {analysis ? `${(analysis.confidence * 100).toFixed(1)}%` : '...'}
                    </span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Key Support:</span>
                    <span className="font-mono text-cyan-400">{analysis?.keySupportLevel?.toFixed(2) || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Key Resistance:</span>
                    <span className="font-mono text-orange-400">{analysis?.keyResistanceLevel?.toFixed(2) || 'N/A'}</span>
                </div>
                <div>
                    <p className="text-xs text-gray-400">Reasoning:</p>
                    <p className="text-sm text-gray-200 italic mt-1">
                        {analysis?.reasoning || 'Awaiting analysis...'}
                    </p>
                </div>
            </div>
            
             {/* Performance Stats Side */}
            <div className="space-y-3 p-3">
                 <h3 className="text-md font-semibold text-gray-300 border-b border-gray-600 pb-2">Session Performance</h3>
                 <div className="grid grid-cols-2 gap-3">
                    <StatItem label="Total P/L" value={stats.totalPnl.toFixed(2)} color={stats.totalPnl >= 0 ? 'text-green-400' : 'text-red-400'} />
                    <StatItem label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} color="text-indigo-400" />
                    <StatItem label="Total Trades" value={stats.totalTrades} />
                    <StatItem label="Profitable" value={stats.profitableTrades} color="text-green-400" />
                    <StatItem label="Losing" value={stats.losingTrades} color="text-red-400" />
                 </div>
            </div>
        </div>
    </Card>
  );
};

export default BotReportPanel;
