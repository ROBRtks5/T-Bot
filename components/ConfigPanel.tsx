// components/ConfigPanel.tsx
import React from 'react';
import { BotStatus } from '../types';
import Card from './ui/Card';
import Button from './ui/Button';

interface ConfigPanelProps {
  status: BotStatus;
  onStart: () => void;
  onStop: () => void;
  isKeyRequired: boolean;
}

const ConfigPanel: React.FC<ConfigPanelProps> = ({
  status,
  onStart,
  onStop,
  isKeyRequired,
}) => {
  const isRunning = status !== BotStatus.STOPPED && status !== BotStatus.ERROR;

  return (
    <Card title="Панель Управления">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Button
            variant="success"
            onClick={onStart}
            disabled={isRunning || isKeyRequired}
            title={isKeyRequired ? "Please set your T-Bank API key first" : ""}
          >
            Start Bot
          </Button>
          <Button
            variant="danger"
            onClick={onStop}
            disabled={!isRunning}
          >
            Stop Bot
          </Button>
        </div>
        
        {isKeyRequired && (
            <div className="text-center text-yellow-400 text-sm p-2 bg-yellow-900/30 rounded-md">
                T-Bank API Key is required to start the bot.
            </div>
        )}

        <div className="space-y-2 text-center pt-2">
          <label className="block text-sm font-medium text-gray-300">
            Интервал Анализа
          </label>
           <p className="font-bold text-lg text-indigo-400">Динамический</p>
           <p className="text-xs text-gray-500">
             Бот автоматически запускает анализ при значительных движениях рынка.
           </p>
        </div>
      </div>
    </Card>
  );
};

export default ConfigPanel;