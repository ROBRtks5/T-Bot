// components/BotAvatarPanel.tsx
import React, { useMemo } from 'react';
import { TradeHistoryEntry, Achievement } from '../types';
import Card from './ui/Card';

interface BotAvatarPanelProps {
  history: TradeHistoryEntry[];
}

const XP_FOR_SUCCESS = 100;
const XP_FOR_FAILURE = -50;

const LEVEL_THRESHOLDS = [0, 1000, 2500, 5000, 10000, 20000];

const ACHIEVEMENTS_LIST: { id: string; name: string; emoji: string; description: string; condition: (history: TradeHistoryEntry[], metrics: any) => boolean; }[] = [
  { id: 'first_success', name: 'Первый успех', emoji: '🏆', description: 'Первая прибыльная сделка', condition: (h) => h.some(t => t.outcome === 'Success') },
  { id: 'veteran', name: 'Ветеран', emoji: '🎖️', description: 'Совершено 20+ сделок', condition: (h) => h.length >= 20 },
  { id: 'sniper', name: 'Снайпер', emoji: '🎯', description: 'Прибыль > 500 RUB за сделку', condition: (h) => h.some(t => t.outcome === 'Success' && t.pnl > 500) },
  { id: 'combo_x5', name: 'Комбо x5', emoji: '🔥', description: '5 успешных сделок подряд', condition: (h, m) => m.maxConsecutiveWins >= 5 },
];


const RobotAvatar: React.FC<{ expression: 'neutral' | 'happy' | 'sad' }> = ({ expression }) => {
  const bodyColor = "#4B5563"; 
  const bodyHighlight = "#9CA3AF"; 
  const eyeColor = "#5EEAD4"; 
  const shadowColor = "#374151";

  const armTransform = {
    neutral: "rotate(5 7 32)",
    happy: "rotate(-45 7 32)",
    sad: "rotate(20 7 32)",
  };

  const rightArmTransform = {
      neutral: "rotate(-5 43 32)",
      happy: "rotate(45 43 32)",
      sad: "rotate(-20 43 32)",
  };

  const expressions = {
    neutral: <rect x="20" y="20" width="10" height="1.5" fill={eyeColor} rx="1" />,
    happy: <path d="M 20 19 Q 25 24, 30 19" stroke={eyeColor} strokeWidth="1.5" fill="none" />,
    sad: <path d="M 20 22 Q 25 17, 30 22" stroke={eyeColor} strokeWidth="1.5" fill="none" />,
  };

  return (
    <svg viewBox="0 0 50 50" width="80" height="80" className="mx-auto">
      {/* Legs */}
      <rect x="15" y="40" width="8" height="10" fill={shadowColor} rx="2" />
      <rect x="27" y="40" width="8" height="10" fill={shadowColor} rx="2" />

      {/* Body */}
      <rect x="10" y="22" width="30" height="20" fill={bodyColor} rx="3" />
      <rect x="18" y="28" height="8" width="14" fill={bodyHighlight} opacity="0.5" rx="2" />

      {/* Arms */}
      <g transform={armTransform[expression]} className="transition-transform duration-300 ease-in-out">
        <rect x="3" y="25" width="8" height="15" fill={bodyColor} rx="4" />
      </g>
      <g transform={rightArmTransform[expression]} className="transition-transform duration-300 ease-in-out">
        <rect x="39" y="25" width="8" height="15" fill={bodyColor} rx="4" />
      </g>
      
      {/* Neck */}
      <rect x="22" y="20" width="6" height="4" fill={shadowColor} />

      {/* Head */}
      <rect x="12" y="8" width="26" height="16" fill={bodyColor} rx="3" />
      
      {/* Face */}
      <circle cx="19" cy="16" r="2" fill={eyeColor} />
      <circle cx="31" cy="16" r="2" fill={eyeColor} />
      <g className="transition-opacity duration-300">
        {expressions[expression]}
      </g>

      {/* Antenna */}
      <line x1="25" y1="8" x2="25" y2="4" stroke={bodyHighlight} strokeWidth="2" />
      <circle cx="25" cy="3" r="2" fill={eyeColor} />
    </svg>
  );
};

const BotAvatarPanel: React.FC<BotAvatarPanelProps> = ({ history }) => {
  const performanceMetrics = useMemo(() => {
    let xp = 0;
    let successfulTrades = 0;
    let consecutiveWins = 0;
    let maxConsecutiveWins = 0;
    let consecutiveLosses = 0;
    
    history.forEach(trade => {
      if (trade.outcome === 'Success') {
        xp += XP_FOR_SUCCESS;
        successfulTrades++;
        consecutiveWins++;
        consecutiveLosses = 0;
      } else {
        xp += XP_FOR_FAILURE;
        maxConsecutiveWins = Math.max(maxConsecutiveWins, consecutiveWins);
        consecutiveWins = 0;
        consecutiveLosses++;
      }
    });
    maxConsecutiveWins = Math.max(maxConsecutiveWins, consecutiveWins);
    
    const winRate = history.length > 0 ? (successfulTrades / history.length) * 100 : 0;
    
    const level = LEVEL_THRESHOLDS.filter(t => xp >= t).length || 1;
    const currentLevelXpStart = LEVEL_THRESHOLDS[level - 1] || 0;
    const nextLevelXpTarget = LEVEL_THRESHOLDS[level] || (currentLevelXpStart + 1000); // Sensible default for max level
    
    const xpNeededForLevel = nextLevelXpTarget - currentLevelXpStart;
    const xpIntoCurrentLevel = xp - currentLevelXpStart;
    
    const xpProgress = xpNeededForLevel > 0 ? (xpIntoCurrentLevel / xpNeededForLevel) * 100 : 100;

    let expression: 'neutral' | 'happy' | 'sad' = 'neutral';
    if (consecutiveWins >= 3) {
      expression = 'happy';
    } else if (consecutiveLosses >= 3) {
      expression = 'sad';
    }

    return { xp, winRate, level, xpProgress, expression, maxConsecutiveWins };
  }, [history]);

  const earnedAchievements = useMemo((): Achievement[] => {
    return ACHIEVEMENTS_LIST
      .filter(ach => ach.condition(history, performanceMetrics))
      .map(({ id, name, emoji, description }) => ({ id, name, emoji, description }));
  }, [history, performanceMetrics]);

  return (
    <Card>
      <div className="flex items-center space-x-4">
        <div>
          <RobotAvatar expression={performanceMetrics.expression} />
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-baseline">
            <h3 className="text-lg font-bold text-white">Bot Avatar</h3>
            <span className="text-sm font-semibold text-gray-300">LVL: <span className="text-xl text-indigo-400">{performanceMetrics.level}</span></span>
          </div>
          
          <div className="w-full bg-gray-700 rounded-full h-2.5 mt-2">
            <div 
              className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" 
              style={{ width: `${performanceMetrics.xpProgress}%` }}
            ></div>
          </div>
          <div className="text-xs text-gray-400 mt-1 flex justify-between">
            <span>XP: {performanceMetrics.xp}</span>
            <span>Win Rate: {performanceMetrics.winRate.toFixed(1)}%</span>
          </div>
        </div>
      </div>
      {earnedAchievements.length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-700/50">
          <h4 className="text-sm font-semibold text-gray-300 mb-2">Достижения:</h4>
          <div className="flex space-x-2">
            {earnedAchievements.map(ach => (
              <div key={ach.id} className="group relative">
                <span className="text-2xl cursor-pointer">{ach.emoji}</span>
                <div className="absolute bottom-full mb-2 w-48 bg-gray-900 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                  <p className="font-bold">{ach.name}</p>
                  <p>{ach.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

export default BotAvatarPanel;
