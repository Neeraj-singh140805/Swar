import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TiltCard } from '../common/TiltCard';
import { useAudioEngine } from '../../context/AudioContext';

export interface SwaraItem {
  id: string;
  name: string;
  hindi: string;
  key: string;
  note: string;
  freq: number;
  discipline: string;
  roleFilter: string;
}

interface SwaraCardProps {
  swara: SwaraItem;
  isSelected?: boolean;
  onSelect: (swara: SwaraItem) => void;
}

const SWARA_LINES: Record<string, string> = {
  sa: 'The root that anchors all sound',
  re: 'A pure melody in ascent',
  ga: 'Sweet expressive harmony',
  ma: 'The bridge connecting octaves',
  pa: 'Resonant fifth of resolution',
  dha: 'Deep rhythmic foundation',
  ni: 'Leading upwards to resolve',
  sa2: 'The high ceiling of joy'
};

export const SwaraCard: React.FC<SwaraCardProps> = ({
  swara,
  isSelected = false,
  onSelect
}) => {
  const { pluck } = useAudioEngine();
  const [isFlashing, setIsFlashing] = useState(false);

  // Trigger flash and pluck note
  const handleCardClick = () => {
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 450);

    pluck(swara.freq, 1.25);
    onSelect(swara);
  };

  // Listen for global keyboard swara event to flash the matching card
  useEffect(() => {
    const handleSwaraPlayed = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.id === swara.id) {
        setIsFlashing(true);
        setTimeout(() => setIsFlashing(false), 450);
      }
    };

    window.addEventListener('swar-swara-played', handleSwaraPlayed);
    return () => window.removeEventListener('swar-swara-played', handleSwaraPlayed);
  }, [swara.id]);

  return (
    <TiltCard maxTilt={5} glare={true} className="h-full">
      <div
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
        className={`group relative p-3.5 sm:p-4 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between h-full select-none overflow-hidden ${
          isSelected
            ? 'bg-swar-card border-swar-marigold shadow-lg ring-2 ring-swar-marigold/30'
            : 'bg-swar-card/90 backdrop-blur-xs border-swar-border hover:border-swar-marigold/70 hover:shadow-md'
        }`}
      >
        {/* Animated Flash Ring on Swara Pluck */}
        <AnimatePresence>
          {isFlashing && (
            <motion.span
              initial={{ opacity: 0.8, scale: 0.95 }}
              animate={{ opacity: 0, scale: 1.08 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute inset-0 rounded-2xl border-2 border-swar-marigold pointer-events-none z-10"
            />
          )}
        </AnimatePresence>

        {/* Top Header: Devanagari Character + Key Hint Pill */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            {/* Swara Devanagari Glyphs: सा रे ग म प ध */}
            <span className="font-devanagari font-black text-2xl sm:text-3xl text-swar-marigold group-hover:scale-110 transition-transform duration-200">
              {swara.hindi}
            </span>
            <span className="font-mono text-xs font-semibold text-swar-muted">
              {swara.name}
            </span>
          </div>

          {/* Keyboard Hint Pill */}
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-[10px] font-mono font-bold text-swar-text shadow-2xs group-hover:border-swar-marigold/50 transition-colors">
            <span className="text-[9px] uppercase tracking-wider text-swar-muted">Key</span>
            <span className="text-swar-marigold font-bold text-xs">{swara.key}</span>
          </div>
        </div>

        {/* Middle / Bottom Content: Discipline Title & Friendly Line */}
        <div className="mt-2.5 pt-2 border-t border-swar-border/50">
          <h4 className="font-serif font-bold text-xs sm:text-sm text-swar-text group-hover:text-swar-marigold transition-colors leading-snug line-clamp-1">
            {swara.discipline}
          </h4>
          <p className="text-[11px] font-sans text-swar-muted mt-1 leading-snug line-clamp-1">
            {SWARA_LINES[swara.id] || 'Explore this voice'}
          </p>
        </div>
      </div>
    </TiltCard>
  );
};
