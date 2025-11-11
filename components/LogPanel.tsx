

import React from 'react';
import { LogEntry, LogType } from '../types';
import Card from './ui/Card';

interface LogPanelProps {
  logs: LogEntry[];
}

const LogIcon: React.FC<{ type: LogType }> = ({ type }) => {
  const iconMap = {
    [LogType.INFO]: 'ℹ️',
    [LogType.SUCCESS]: '✅',
    [LogType.ERROR]: '❌',
    [LogType.WARNING]: '⚠️',
    [LogType.AI]: '🤖',
  };
  return <span className="mr-2">{iconMap[type]}</span>;
};

const LogPanel: React.FC<LogPanelProps> = ({ logs }) => {
  const getLogColor = (type: LogType) => {
    switch (type) {
      case LogType.SUCCESS:
        return 'text-green-400';
      case LogType.ERROR:
        return 'text-red-400';
      case LogType.WARNING:
        return 'text-yellow-400';
      case LogType.AI:
        return 'text-purple-400';
      default:
        return 'text-gray-300';
    }
  };

  return (
    <Card title="Activity Log" className="h-[400px] lg:h-auto lg:max-h-[444px]">
      <div className="overflow-y-auto h-full pr-2 -mr-2">
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            Logs will appear here.
          </div>
        ) : (
          <ul className="space-y-2">
            {logs.map((log) => (
              <li key={log.id} className={`text-sm flex items-start ${getLogColor(log.type)}`}>
                <span className="font-mono text-gray-500 mr-2">{log.timestamp}</span>
                <div className="flex-1">
                  <LogIcon type={log.type} />
                  <span>{log.message}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};

export default React.memo(LogPanel);