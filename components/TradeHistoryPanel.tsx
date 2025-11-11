// components/TradeHistoryPanel.tsx
import React, { useRef } from 'react';
import { TradeHistoryEntry } from '../types';
import Card from './ui/Card';
import Button from './ui/Button';
import { STOCK_INFO } from '../constants';
import * as tradeHistoryService from '../services/tradeHistoryService';

interface TradeHistoryPanelProps {
  history: TradeHistoryEntry[];
  onClear: () => void;
  onImport: (jsonContent: string) => void;
}

const TradeHistoryPanel: React.FC<TradeHistoryPanelProps> = ({ history, onClear, onImport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getOutcomeTag = (outcome: 'Success' | 'Failure') => {
    if (outcome === 'Success') {
      return <span className="text-xs font-semibold text-green-300 bg-green-900/60 px-2 py-0.5 rounded-full">Успех</span>;
    }
    return <span className="text-xs font-semibold text-red-300 bg-red-900/60 px-2 py-0.5 rounded-full">Неудача</span>;
  };

  const getExitReasonTag = (reason: 'AI_SIGNAL' | 'TAKE_PROFIT') => {
    switch (reason) {
      case 'AI_SIGNAL':
        return <span className="text-xs font-semibold text-purple-400 bg-purple-900/50 px-2 py-0.5 rounded-full">AI Signal</span>;
      case 'TAKE_PROFIT':
        return <span className="text-xs font-semibold text-cyan-400 bg-cyan-900/50 px-2 py-0.5 rounded-full">Take Profit</span>;
      default:
        return null;
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        if (typeof content === 'string') {
          onImport(content);
        }
      };
      reader.readAsText(file);
      // Reset file input to allow re-uploading the same file
      event.target.value = '';
    }
  };


  return (
    <Card>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-200">Журнал сделок (Память)</h2>
        <div className="flex space-x-2">
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".json"
                onChange={handleFileChange}
            />
            <Button variant="secondary" onClick={handleImportClick} className="px-2 py-1 text-xs">Импорт</Button>
            <Button variant="secondary" onClick={tradeHistoryService.exportHistory} className="px-2 py-1 text-xs">Экспорт</Button>
            <Button variant="danger" onClick={onClear} className="px-2 py-1 text-xs">Очистить</Button>
        </div>
      </div>
      <div className="overflow-y-auto h-[250px] pr-2 -mr-2 space-y-3">
        {history.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            История сделок пуста.
          </div>
        ) : (
          [...history].reverse().map((trade, index) => {
            const pnlColor = trade.pnl > 0 ? 'text-green-400' : 'text-red-400';
            const sign = trade.pnl > 0 ? '+' : '';
            
            return (
              <div key={index} className="text-sm p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                     <div className="flex items-center space-x-2">
                        {getOutcomeTag(trade.outcome)}
                        <p className={`font-mono text-lg font-bold ${pnlColor}`}>
                            {sign}{trade.pnl.toFixed(2)} {STOCK_INFO.currency}
                        </p>
                      </div>
                      <div className="mt-1">
                         {getExitReasonTag(trade.exitReason)}
                      </div>
                  </div>
                  <div className="text-xs text-right text-gray-400">
                     <p>Support: {trade.supportAtDecision?.toFixed(2) ?? 'N/A'}</p>
                     <p>Resistance: {trade.resistanceAtDecision?.toFixed(2) ?? 'N/A'}</p>
                  </div>
                </div>
                <p className="text-gray-300 mt-2 text-xs italic">
                  <span className="text-purple-400 font-semibold">AI Final Analysis:</span> "{trade.decisionReason}"
                </p>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};

export default TradeHistoryPanel;