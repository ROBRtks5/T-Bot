import React from 'react';
import Card from './ui/Card';
import { STOCK_INFO, STOCK_DETAILS } from '../constants';

const StockInfoPanel: React.FC = () => {
    
  const DetailItem: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="flex justify-between items-center text-sm py-2 border-b border-gray-700/50 last:border-b-0">
      <dt className="text-gray-400 truncate pr-2">{label}</dt>
      <dd className="text-gray-100 font-medium text-right">{value}</dd>
    </div>
  );

  return (
    <Card>
        <div className="flex justify-between items-center mb-4">
             <h2 className="text-xl font-bold text-gray-200">Instrument Report</h2>
             <div className="flex items-center space-x-2">
                <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
                <span className="text-sm font-semibold text-red-400">Live Mode</span>
             </div>
        </div>
      
      <dl>
        <DetailItem label="Полное наименование" value={STOCK_INFO.name} />
        <DetailItem label="Краткое наименование" value={STOCK_INFO.shortName} />
        <DetailItem label="Тикер" value={STOCK_INFO.ticker} />
        <DetailItem label="Лотность" value={STOCK_INFO.lotSize} />
        {Object.entries(STOCK_DETAILS).map(([key, value]) => (
            <DetailItem key={key} label={key} value={value} />
        ))}
      </dl>
    </Card>
  );
};

export default StockInfoPanel;