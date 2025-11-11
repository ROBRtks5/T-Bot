import React from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { ChartDataPoint, Position } from '../types';
import Card from './ui/Card';
import { STOCK_INFO } from '../constants';

interface ChartPanelProps {
  data: ChartDataPoint[];
  position: Position | null;
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const priceData = payload.find(p => p.dataKey === 'price');
    const volumeData = payload.find(p => p.dataKey === 'volume');
    return (
      <div className="bg-gray-700 p-2 border border-gray-600 rounded-md shadow-lg">
        <p className="label text-sm text-gray-300">{`Time: ${new Date(label).toLocaleTimeString()}`}</p>
        {priceData && <p className="intro text-sm text-white">{`Price: ${priceData.value.toFixed(2)} ${STOCK_INFO.currency}`}</p>}
        {volumeData && <p className="intro text-sm text-gray-400">{`Volume: ${volumeData.value.toLocaleString()}`}</p>}
      </div>
    );
  }
  return null;
};

const ChartPanel: React.FC<ChartPanelProps> = ({ data, position }) => {
  const formattedData = data.map(d => ({ ...d, time: d.time }));
  
  return (
    <Card title={`Live Chart: ${STOCK_INFO.name} (${STOCK_INFO.ticker})`} className="h-[400px] lg:h-[500px] flex flex-col">
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-full text-gray-500">
            Start the bot to see live chart data.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={formattedData}
            margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
            <XAxis
              dataKey="time"
              tickFormatter={(time) => new Date(time).toLocaleTimeString()}
              stroke="#A0AEC0"
              fontSize={12}
            />
            <YAxis
              yAxisId="left"
              domain={['dataMin - 10', 'dataMax + 10']}
              stroke="#A0AEC0"
              fontSize={12}
              tickFormatter={(price) => price.toFixed(0)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#8884d8"
              fontSize={12}
              tickFormatter={(volume) => `${(volume / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="price"
              stroke="#4F46E5"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Bar yAxisId="right" dataKey="volume" barSize={20} fill="#434659" isAnimationActive={false} />
            {position && (
              <ReferenceLine
                yAxisId="left"
                y={position.entryPrice}
                label={{ value: `Entry: ${position.entryPrice.toFixed(2)}`, position: 'insideTopRight', fill: '#48BB78' }}
                stroke="#48BB78"
                strokeDasharray="3 3"
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
};

export default ChartPanel;
