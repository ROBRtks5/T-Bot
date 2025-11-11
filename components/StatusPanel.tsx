// FIX: Implementing the StatusPanel component to display key bot metrics.
import React from 'react';
import { BotStatus, Position, Account, ConnectionStatus } from '../types';
import Card from './ui/Card';
import { STOCK_INFO } from '../constants';

interface StatusPanelProps {
  status: BotStatus;
  position: Position | null;
  account: Account | null;
  connectionStatus: ConnectionStatus;
}

const StatusPanel: React.FC<StatusPanelProps> = ({ status, position, account, connectionStatus }) => {
  const statusTextColorMap: { [key: string]: string } = {
    [BotStatus.RUNNING]: 'text-green-400',
    [BotStatus.ANALYZING]: 'text-yellow-400 animate-pulse',
    [BotStatus.WARMING_UP]: 'text-yellow-300 animate-pulse',
    [BotStatus.STOPPED]: 'text-gray-400',
    [BotStatus.ERROR]: 'text-red-400 font-bold',
    [ConnectionStatus.CONNECTED]: 'text-green-400',
    [ConnectionStatus.CONNECTING]: 'text-yellow-400 animate-pulse',
    [ConnectionStatus.DISCONNECTED]: 'text-red-400',
  };

  const formatCurrency = (value: number | undefined, sign: boolean = false) => {
    if (value === undefined || value === null) return '...';
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: STOCK_INFO.currency,
      minimumFractionDigits: 2,
      signDisplay: sign ? 'always' : 'auto'
    }).format(value);
  };
  
  const pnlColor = position?.pnl ? (position.pnl >= 0 ? 'text-green-400' : 'text-red-400') : 'text-white';
  const pnlPulseClass = position?.pnl && position.pnl < 0 ? 'animate-pulse' : '';


  return (
    <Card>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 text-center">
        <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">Bot Status</h3>
          <div className="flex items-center justify-center">
            <p className={`text-lg font-semibold ${statusTextColorMap[status]}`}>{status}</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">API Status</h3>
          <div className="flex items-center justify-center">
            <p className={`text-lg font-semibold ${statusTextColorMap[connectionStatus]}`}>{connectionStatus}</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">Balance</h3>
          <p className="text-lg font-semibold text-white">{formatCurrency(account?.balance)}</p>
        </div>
        <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">Position</h3>
          <p className="text-lg font-semibold text-white">
            {position ? `${position.quantity}` : 'None'}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">Entry Price</h3>
          <p className="text-lg font-semibold text-white">
            {position ? formatCurrency(position.entryPrice) : 'N/A'}
          </p>
        </div>
         <div className="flex flex-col items-center justify-center">
          <h3 className="text-sm font-medium text-gray-400 mb-1">TP Target</h3>
          <p className="text-lg font-semibold text-cyan-400">
            {position?.takeProfitTarget ? formatCurrency(position.takeProfitTarget) : 'N/A'}
          </p>
        </div>
        <div className={`flex flex-col items-center justify-center rounded-lg transition-colors duration-500 ${pnlPulseClass}`}>
          <h3 className="text-sm font-medium text-gray-400 mb-1">Live P/L</h3>
          <p className={`text-lg font-semibold ${pnlColor}`}>
            {position ? formatCurrency(position.pnl, true) : 'N/A'}
          </p>
        </div>
      </div>
    </Card>
  );
};

export default StatusPanel;