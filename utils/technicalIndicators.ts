import { ChartDataPoint } from '../types';

export const calculateSMA = (data: number[], period: number): number | null => {
  if (data.length < period) {
    return null;
  }
  const sum = data.slice(-period).reduce((acc, val) => acc + val, 0);
  return sum / period;
};

/**
 * Calculates RSI using the standard Wilder's Smoothing method.
 * This provides a more accurate and less volatile RSI compared to a simple moving average.
 */
export const calculateRSI = (data: number[], period: number = 14): number | null => {
  if (data.length <= period) {
    return null;
  }
  
  const changes = data.map((_, i) => i > 0 ? data[i] - data[i-1] : 0).slice(1);

  let avgGain = 0;
  let avgLoss = 0;

  // Calculate initial averages
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) {
      avgGain += changes[i];
    } else {
      avgLoss -= changes[i];
    }
  }
  avgGain /= period;
  avgLoss /= period;

  // Smooth the rest
  for (let i = period; i < changes.length; i++) {
    const change = changes[i];
    let gain = 0;
    let loss = 0;
    if (change > 0) {
        gain = change;
    } else {
        loss = -change;
    }
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) {
    return 100;
  }
  
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
};


// ATR calculation
export const calculateATR = (data: ChartDataPoint[], period: number = 14): number | null => {
    if (data.length <= period) {
        return null;
    }

    const trueRanges: number[] = [];
    for (let i = 1; i < data.length; i++) {
        const high = data[i].high;
        const low = data[i].low;
        const prevClose = data[i - 1].price;
        
        const tr = Math.max(
            high - low,
            Math.abs(high - prevClose),
            Math.abs(low - prevClose)
        );
        trueRanges.push(tr);
    }

    // We only need the last 'period' TRs for the average
    if (trueRanges.length < period) {
        return null;
    }

    const relevantTRs = trueRanges.slice(-period);
    const sum = relevantTRs.reduce((acc, val) => acc + val, 0);

    return sum / period;
};

export const calculateAverageATR = (data: ChartDataPoint[], period: number, lookback: number): number | null => {
    if (data.length < lookback + period) {
        return null;
    }

    const atrValues: number[] = [];
    // Calculate ATR for the last 'lookback' points
    for (let i = data.length - lookback; i < data.length; i++) {
        const atr = calculateATR(data.slice(0, i + 1), period);
        if (atr !== null) {
            atrValues.push(atr);
        }
    }

    if (atrValues.length === 0) {
        return null;
    }

    const sum = atrValues.reduce((acc, val) => acc + val, 0);
    return sum / atrValues.length;
};


const calculateEMA = (data: number[], period: number): number[] => {
  const k = 2 / (period + 1);
  const emaArray: number[] = [];
  if (data.length < period) return [];
  
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i];
  }
  emaArray[period - 1] = sum / period;

  for (let i = period; i < data.length; i++) {
    emaArray[i] = (data[i] * k) + (emaArray[i - 1] * (1 - k));
  }
  return emaArray;
};

export const calculateMACD = (
  data: number[], 
  fastPeriod: number = 12, 
  slowPeriod: number = 26, 
  signalPeriod: number = 9
): { macdLine: number; signalLine: number; histogram: number } | null => {
  if (data.length < slowPeriod + signalPeriod) {
    return null;
  }

  const emaFast = calculateEMA(data, fastPeriod);
  const emaSlow = calculateEMA(data, slowPeriod);

  const macdLineData = data.map((_, i) => {
    if (i < slowPeriod - 1) return null;
    return emaFast[i] - emaSlow[i];
  }).filter(v => v !== null) as number[];

  const signalLineData = calculateEMA(macdLineData, signalPeriod);
  
  if (macdLineData.length === 0 || signalLineData.length === 0) return null;

  const macdLine = macdLineData[macdLineData.length - 1];
  const signalLine = signalLineData[signalLineData.length - 1];
  const histogram = macdLine - signalLine;

  return { macdLine, signalLine, histogram };
};

const calculateStdDev = (data: number[], period: number): number => {
    const slice = data.slice(-period);
    const mean = slice.reduce((acc, val) => acc + val, 0) / period;
    const variance = slice.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / period;
    return Math.sqrt(variance);
}

export const calculateBollingerBands = (
  data: number[], 
  period: number = 20, 
  stdDevMultiplier: number = 2
): { upper: number; middle: number; lower: number } | null => {
  if (data.length < period) {
    return null;
  }

  const middle = calculateSMA(data, period);
  if (middle === null) return null;
  
  const stdDev = calculateStdDev(data, period);
  
  const upper = middle + (stdDev * stdDevMultiplier);
  const lower = middle - (stdDev * stdDevMultiplier);

  return { upper, middle, lower };
};

export const calculateVolumeMetrics = (data: ChartDataPoint[], period: number): { volume: number; avgVolume: number; } | null => {
    if (data.length < period) {
        return null;
    }
    const lastVolume = data[data.length - 1].volume;
    const relevantVolumes = data.slice(-period).map(d => d.volume);
    const sum = relevantVolumes.reduce((acc, val) => acc + val, 0);
    const avgVolume = sum / period;

    return { volume: lastVolume, avgVolume };
};

export const calculateOBV = (data: ChartDataPoint[]): number | null => {
    if (data.length < 2) {
        return null;
    }

    let obv = 0;
    for (let i = 1; i < data.length; i++) {
        const current = data[i];
        const previous = data[i-1];
        if (current.price > previous.price) {
            obv += current.volume;
        } else if (current.price < previous.price) {
            obv -= current.volume;
        }
    }
    return obv;
};