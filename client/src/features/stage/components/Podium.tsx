import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Trophy, Medal, Sparkles, ArrowUpRight, Play, Pause } from 'lucide-react';
import { BadgePill } from './BadgePill';
import { Badge } from '../types';
import { prefersReducedMotion } from '../../../config/swarConfig';

export interface PodiumItem {
  rank: 1 | 2 | 3;
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  subtitle?: string; // e.g. entry title or profession
  points: number;
  badge?: Badge;
  audioUrl?: string;
}

interface PodiumProps {
  items: PodiumItem[];
  title?: string;
  onPlayAudio?: (item: PodiumItem) => void;
  playingId?: string | null;
  className?: string;
}

export const Podium: React.FC<PodiumProps> = ({
  items,
  title,
  onPlayAudio,
  playingId,
  className = ''
}) => {
  const isReduced = prefersReducedMotion();

  // Find 1st, 2nd, 3rd items
  const first = items.find(i => i.rank === 1) || items[0];
  const second = items.find(i => i.rank === 2) || items[1];
  const third = items.find(i => i.rank === 3) || items[2];

  if (!first) return null;

  const podiumOrder = [
    { item: second, rank: 2, height: 'h-48 sm:h-56', delay: 0.15, color: 'from-slate-300/30 to-slate-400/10', border: 'border-slate-300/60', text: 'text-slate-300' },
    { item: first, rank: 1, height: 'h-60 sm:h-72', delay: 0.0, color: 'from-amber-400/30 to-amber-500/10', border: 'border-swar-marigold', text: 'text-swar-marigold' },
    { item: third, rank: 3, height: 'h-40 sm:h-48', delay: 0.25, color: 'from-amber-800/30 to-amber-900/10', border: 'border-amber-700/60', text: 'text-amber-700 dark:text-amber-500' }
  ];

  return (
    <div className={`w-full max-w-3xl mx-auto py-4 ${className}`}>
      {title && (
        <div className="text-center mb-6">
          <span className="text-[11px] font-mono uppercase tracking-widest text-swar-marigold font-bold flex items-center justify-center gap-1.5">
            <Trophy size={13} />
            {title}
          </span>
        </div>
      )}

      {/* 3-Column Podium Display */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end justify-center pt-8">
        {podiumOrder.map(({ item, rank, height, delay, color, border, text }) => {
          if (!item) return <div key={rank} className="opacity-0" />;

          const isPlaying = playingId === item.id;

          return (
            <div key={item.id} className="flex flex-col items-center min-w-0">
              {/* Floating Avatar & Details above pillar */}
              <motion.div
                initial={isReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: delay + 0.2, type: 'spring' }}
                className="flex flex-col items-center mb-3 text-center min-w-0 px-1"
              >
                {/* Crown / Rank indicator badge */}
                <div className="relative mb-2">
                  <div className={`relative rounded-full p-1 border-2 ${border} shadow-lg transition-transform hover:scale-105`}>
                    <img
                      src={item.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                      alt={item.name}
                      className="w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover"
                    />

                    {/* Audio Play/Pause Button overlay if entry has audio */}
                    {item.audioUrl && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayAudio?.(item);
                        }}
                        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        className="absolute inset-0 m-auto w-8 h-8 rounded-full bg-black/60 backdrop-blur-xs text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
                      >
                        {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                      </button>
                    )}
                  </div>

                  {/* Rank Badge attached to avatar */}
                  <div 
                    className={`absolute -top-2.5 -right-1 w-6 h-6 rounded-full flex items-center justify-center font-serif font-black text-xs text-white shadow-md ${
                      rank === 1 ? 'bg-swar-marigold' : rank === 2 ? 'bg-slate-400' : 'bg-amber-700'
                    }`}
                  >
                    {rank}
                  </div>
                </div>

                {/* Artist Name & Handle */}
                <Link
                  to={`/explore/${item.username}`}
                  className="font-serif font-bold text-xs sm:text-sm text-swar-text hover:text-swar-marigold transition-colors truncate max-w-full flex items-center justify-center gap-1 group"
                >
                  <span className="truncate">{item.name}</span>
                  <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>

                {item.subtitle && (
                  <p className="text-[10px] sm:text-[11px] text-swar-muted truncate max-w-full">
                    {item.subtitle}
                  </p>
                )}

                {/* Points Pill */}
                <span className={`font-mono text-xs font-bold mt-1 ${text}`}>
                  {item.points.toLocaleString()} pts
                </span>
              </motion.div>

              {/* Podium Column Pillar */}
              <motion.div
                initial={isReduced ? { scaleY: 1 } : { scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ 
                  duration: 0.65, 
                  delay: isReduced ? 0 : delay, 
                  type: 'spring', 
                  stiffness: 180, 
                  damping: 18 
                }}
                style={{ originY: 1 }}
                className={`w-full ${height} rounded-t-2xl bg-gradient-to-t ${color} border-t-2 border-x border-swar-border/80 flex flex-col items-center justify-between py-4 shadow-xl backdrop-blur-xs`}
              >
                <span className={`font-serif text-3xl sm:text-4xl font-black opacity-30 select-none ${text}`}>
                  {rank}
                </span>

                {item.badge ? (
                  <div className="px-1 scale-90 sm:scale-100">
                    <BadgePill badge={item.badge} showPoints={false} size="sm" />
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[10px] font-mono text-swar-muted uppercase tracking-wider">
                    <Sparkles size={11} className={text} />
                    <span>Top Tier</span>
                  </div>
                )}
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
