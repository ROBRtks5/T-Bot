import React from 'react';
import Card from './ui/Card';
import { HealthState } from '../types';

interface HealthMonitorPanelProps {
  health: HealthState;
}

const HealthMonitorPanel: React.FC<HealthMonitorPanelProps> = ({ health }) => {
  const statusColorMap = {
    OK: 'text-green-400',
    WARNING: 'text-yellow-400',
    ERROR: 'text-red-400',
  };

  const statusIndicatorMap = {
    OK: 'bg-green-500',
    WARNING: 'bg-yellow-500 animate-pulse',
    ERROR: 'bg-red-500',
  };

  return (
    <Card title="Health & Performance Monitor">
      <div className="space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Watchdog Status</span>
          <div className="flex items-center space-x-2">
            <span className={`w-3 h-3 rounded-full ${statusIndicatorMap[health.status]}`}></span>
            <span className={`font-semibold ${statusColorMap[health.status]}`}>{health.statusMessage}</span>
          </div>
        </div>
        <div className="border-t border-gray-700/50"></div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Last Cycle Time</span>
          <span className="font-mono text-white">
            {health.lastCycleDurationMs !== null ? `${health.lastCycleDurationMs} ms` : 'N/A'}
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Consecutive Errors</span>
          <span className="font-mono text-white">{health.consecutiveErrors}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-gray-500">Last Check</span>
          <span className="font-mono text-gray-500">{health.lastCheck}</span>
        </div>
      </div>
    </Card>
  );
};

export default HealthMonitorPanel;