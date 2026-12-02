import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Sparkles, TrendingUp, ShieldCheck } from 'lucide-react';
import { LevelInfo, LevelTier } from '../../../../shared/types';

export interface LevelProgressRingProps {
  xp?: number;
  size?: number; // Outer diameter in pixels
  strokeWidth?: number;
  children?: React.ReactNode;
  showTooltip?: boolean;
  className?: string;
}

const TIER_CONFIG: Record<LevelTier, {
  color: string;
  borderColor: string;
  bgGlow: string;
  badgeBg: string;
}> = {
  ROOKIE: {
    color: '#8FB8FF',
    borderColor: 'rgba(143, 184, 255, 0.4)',
    bgGlow: 'rgba(143, 184, 255, 0.15)',
    badgeBg: 'bg-blue-500/15 text-blue-300 border-blue-500/30'
  },
  APPRENTICE: {
    color: '#3DD6A0',
    borderColor: 'rgba(61, 214, 160, 0.4)',
    bgGlow: 'rgba(61, 214, 160, 0.15)',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  PRACTITIONER: {
    color: '#B18A50',
    borderColor: 'rgba(177, 138, 80, 0.45)',
    bgGlow: 'rgba(177, 138, 80, 0.14)',
    badgeBg: 'bg-swar-brass/15 text-swar-brass border-swar-brass/35'
  },
  PERFORMER: {
    color: '#9E5B68',
    borderColor: 'rgba(113, 61, 72, 0.55)',
    bgGlow: 'rgba(113, 61, 72, 0.2)',
    badgeBg: 'bg-swar-burgundy/25 text-[#F0EADF] border-swar-burgundy/50'
  },
  VIRTUOSO: {
    color: '#B18A50',
    borderColor: 'rgba(177, 138, 80, 0.5)',
    bgGlow: 'rgba(177, 138, 80, 0.18)',
    badgeBg: 'bg-swar-brass/20 text-swar-brass border-swar-brass/40'
  },
  MAESTRO: {
    color: '#F0EADF',
    borderColor: 'rgba(240, 234, 223, 0.6)',
    bgGlow: 'rgba(177, 138, 80, 0.25)',
    badgeBg: 'bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]/50'
  }
};

// Client-side level calculation fallback
export function computeLevel(xp = 0): LevelInfo {
  const clamped = Math.max(0, Math.floor(xp));
  if (clamped < 200) {
    return {
      tier: 'ROOKIE',
      title: 'Rookie',
      devanagari: 'आरंभिक',
      levelNumber: 1,
      minXp: 0,
      maxXp: 200,
      currentXp: clamped,
      xpInCurrentTier: clamped,
      xpNeededForNextTier: 200 - clamped,
      progressPercent: Math.min(100, Math.round((clamped / 200) * 100)),
      nextTierTitle: 'Apprentice'
    };
  } else if (clamped < 500) {
    return {
      tier: 'APPRENTICE',
      title: 'Apprentice',
      devanagari: 'शिष्य',
      levelNumber: 2,
      minXp: 200,
      maxXp: 500,
      currentXp: clamped,
      xpInCurrentTier: clamped - 200,
      xpNeededForNextTier: 500 - clamped,
      progressPercent: Math.min(100, Math.round(((clamped - 200) / 300) * 100)),
      nextTierTitle: 'Practitioner'
    };
  } else if (clamped < 1000) {
    return {
      tier: 'PRACTITIONER',
      title: 'Practitioner',
      devanagari: 'साधक',
      levelNumber: 3,
      minXp: 500,
      maxXp: 1000,
      currentXp: clamped,
      xpInCurrentTier: clamped - 500,
      xpNeededForNextTier: 1000 - clamped,
      progressPercent: Math.min(100, Math.round(((clamped - 500) / 500) * 100)),
      nextTierTitle: 'Performer'
    };
  } else if (clamped < 2000) {
    return {
      tier: 'PERFORMER',
      title: 'Performer',
      devanagari: 'कलाकार',
      levelNumber: 4,
      minXp: 1000,
      maxXp: 2000,
      currentXp: clamped,
      xpInCurrentTier: clamped - 1000,
      xpNeededForNextTier: 2000 - clamped,
      progressPercent: Math.min(100, Math.round(((clamped - 1000) / 1000) * 100)),
      nextTierTitle: 'Virtuoso'
    };
  } else if (clamped < 4000) {
    return {
      tier: 'VIRTUOSO',
      title: 'Virtuoso',
      devanagari: 'उस्ताद',
      levelNumber: 5,
      minXp: 2000,
      maxXp: 4000,
      currentXp: clamped,
      xpInCurrentTier: clamped - 2000,
      xpNeededForNextTier: 4000 - clamped,
      progressPercent: Math.min(100, Math.round(((clamped - 2000) / 2000) * 100)),
      nextTierTitle: 'Maestro'
    };
  } else {
    return {
      tier: 'MAESTRO',
      title: 'Maestro',
      devanagari: 'पंडित',
      levelNumber: 6,
      minXp: 4000,
      maxXp: 10000,
      currentXp: clamped,
      xpInCurrentTier: clamped - 4000,
      xpNeededForNextTier: 0,
      progressPercent: 100
    };
  }
}

export const LevelProgressRing: React.FC<LevelProgressRingProps> = ({
  xp = 0,
  size = 44,
  strokeWidth = 3,
  children,
  showTooltip = true,
  className = ''
}) => {
  const [hovered, setHovered] = useState(false);
  const level = computeLevel(xp);
  const tierConfig = TIER_CONFIG[level.tier] || TIER_CONFIG.ROOKIE;

  const center = size / 2;
  const radius = center - strokeWidth / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (level.progressPercent / 100) * circumference;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* SVG Ring */}
      <svg
        width={size}
        height={size}
        className="transform -rotate-90 pointer-events-none"
        style={{ overflow: 'visible' }}
      >
        {/* Background track circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {/* Foreground animated progress circle */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          stroke={tierConfig.color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            filter: `drop-shadow(0 0 4px ${tierConfig.bgGlow})`
          }}
        />
      </svg>

      {/* Avatar or Child Content inside Ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>

      {/* Optional Mini Tier Indicator Dot */}
      <div
        className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-950"
        style={{ backgroundColor: tierConfig.color }}
        title={`Level ${level.levelNumber}: ${level.title}`}
      />

      {/* Hover Tooltip Card */}
      <AnimatePresence>
        {showTooltip && hovered && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-2 z-50 p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] shadow-xl text-left min-w-[200px] pointer-events-none"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${tierConfig.badgeBg}`}>
                Lvl {level.levelNumber} • {level.title}
              </span>
              <span className="font-serif text-xs text-[var(--muted)]">{level.devanagari}</span>
            </div>

            <div className="text-xs font-semibold text-[var(--text)] flex items-center justify-between">
              <span>{level.currentXp} XP</span>
              <span className="text-[10px] font-mono text-[var(--muted)]">{level.progressPercent}%</span>
            </div>

            {/* Small bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 my-1.5 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${level.progressPercent}%`,
                  backgroundColor: tierConfig.color
                }}
              />
            </div>

            {level.nextTierTitle ? (
              <p className="text-[10px] text-[var(--muted)] leading-tight">
                <span className="text-[var(--text)] font-medium">{level.xpNeededForNextTier} XP</span> to reach {level.nextTierTitle}
              </p>
            ) : (
              <p className="text-[10px] text-amber-400 font-medium leading-tight">
                Highest rank achieved! Maestro status.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
