import React from 'react';
import { Badge, BadgeTier } from '../types';
import { 
  Trophy, 
  Sparkles, 
  Flame, 
  Award, 
  Zap, 
  Star, 
  CheckCircle2, 
  Music2 
} from 'lucide-react';

interface BadgePillProps {
  badge: Badge;
  showPoints?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const TIER_STYLES: Record<BadgeTier, { bg: string; border: string; text: string; glow: string }> = {
  bronze: {
    bg: 'bg-swar-brass/10',
    border: 'border-swar-brass/35',
    text: 'text-swar-brass',
    glow: ''
  },
  silver: {
    bg: 'bg-swar-surface-2',
    border: 'border-swar-border',
    text: 'text-swar-text',
    glow: ''
  },
  gold: {
    bg: 'bg-swar-brass/15',
    border: 'border-swar-brass/50',
    text: 'text-swar-brass',
    glow: ''
  },
  diamond: {
    bg: 'bg-swar-burgundy/20',
    border: 'border-swar-burgundy/50',
    text: 'text-swar-text',
    glow: ''
  }
};

const getBadgeIcon = (iconName: string, sizeClass: string) => {
  switch (iconName) {
    case 'Trophy': return <Trophy className={sizeClass} />;
    case 'Sparkles': return <Sparkles className={sizeClass} />;
    case 'Flame': return <Flame className={sizeClass} />;
    case 'Award': return <Award className={sizeClass} />;
    case 'Zap': return <Zap className={sizeClass} />;
    case 'CheckCircle2': return <CheckCircle2 className={sizeClass} />;
    case 'Music2': return <Music2 className={sizeClass} />;
    default: return <Star className={sizeClass} />;
  }
};

export const BadgePill: React.FC<BadgePillProps> = ({
  badge,
  showPoints = true,
  size = 'md',
  className = ''
}) => {
  const styles = TIER_STYLES[badge.tier] || TIER_STYLES.bronze;
  
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-xs sm:text-sm px-3 py-1.5 gap-2'
  }[size];

  const iconSize = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4'
  }[size];

  return (
    <div
      title={`${badge.name}: ${badge.description} (+${badge.points} pts)`}
      className={`inline-flex items-center rounded-full border font-sans font-semibold transition-transform hover:scale-105 select-none ${styles.bg} ${styles.border} ${styles.text} ${styles.glow} ${sizeClasses} ${className}`}
    >
      {getBadgeIcon(badge.iconName, iconSize)}
      <span className="truncate max-w-[120px]">{badge.name}</span>
      {showPoints && (
        <span className="font-mono opacity-85 text-[10px]">
          +{badge.points}
        </span>
      )}
    </div>
  );
};
