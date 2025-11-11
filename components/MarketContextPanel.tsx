import React from 'react';
import Card from './ui/Card';
import { MacroMarketData } from '../types';

interface MarketContextPanelProps {
  data: MacroMarketData;
}

const MarketContextPanel: React.FC<MarketContextPanelProps> = ({ data }) => {
    
  const getImoexColor = (imoex: string) => {
    if (imoex.includes('-')) return 'text-red-400';
    if (imoex.includes('+')) return 'text-green-400';
    return 'text-white';
  };

  return (
    <Card title="Макро / Рынок">
      <div className="space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Индекс МосБиржи</span>
          <span className={`font-semibold font-mono ${getImoexColor(data.imoex)}`}>{data.imoex}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Ключевая ставка ЦБ</span>
          <span className="font-semibold font-mono text-white">{data.keyRate}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Курс USD/RUB</span>
          <span className="font-semibold font-mono text-white">{data.usdRubRate}</span>
        </div>
      </div>
    </Card>
  );
};

export default MarketContextPanel;