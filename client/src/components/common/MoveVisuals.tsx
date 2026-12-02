import React from 'react';
import { motion } from 'framer-motion';

/**
 * Visual 1: Sound waves being filtered into categories
 * Visualizes incoming chaotic raw sound waves passing through a filter prism and sorting into labeled categories.
 */
export const SoundFilterVisual: React.FC = () => {
  return (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-swar-surface/60 border border-swar-border/80 p-3 flex items-center justify-between overflow-hidden relative select-none shadow-inner">
      {/* Incoming sound waves */}
      <div className="flex items-center gap-1.5 h-16 px-2">
        {[0.35, 0.75, 0.3, 0.95, 0.55, 0.85, 0.4, 0.9, 0.6].map((scale, i) => (
          <motion.div
            key={i}
            animate={{
              scaleY: [scale, 1.15 - scale, scale],
              opacity: [0.5, 0.95, 0.5]
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.1
            }}
            className="w-1.5 bg-swar-accent/70 rounded-full origin-center"
            style={{ height: '75%' }}
          />
        ))}
      </div>

      {/* Central Filter Node / Prism */}
      <div className="relative flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 rounded-xl border-2 border-swar-accent/50 bg-swar-accent/15 flex items-center justify-center shadow-md backdrop-blur-xs"
        >
          <div className="w-4 h-4 rounded-sm bg-swar-accent rotate-45 animate-pulse" />
        </motion.div>
        {/* Soft pulse ring */}
        <motion.div
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-xl border border-swar-accent/40 pointer-events-none"
        />
      </div>

      {/* Sorted Category Badges */}
      <div className="flex flex-col gap-1.5 pr-2">
        {[
          { label: 'Vocals', color: '#F2A33A' },
          { label: 'Strings', color: '#4C7DFF' },
          { label: 'Beats', color: '#3DD6A0' }
        ].map((cat, idx) => (
          <motion.div
            key={cat.label}
            animate={{ x: [0, 3, 0], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 1.6, repeat: Infinity, delay: idx * 0.2 }}
            className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-swar-card border border-swar-border shadow-xs text-[10px] font-sans font-semibold text-swar-text"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
            <span>{cat.label}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

/**
 * Visual 2: Paper plane flying between two avatars
 * Looping trajectory between a sender avatar and a recipient avatar.
 */
export const PaperPlaneVisual: React.FC = () => {
  return (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-swar-surface/60 border border-swar-border/80 px-4 flex items-center justify-between relative overflow-hidden select-none shadow-inner">
      {/* Sender Avatar */}
      <div className="relative z-10 flex items-center gap-2">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-swar-accent to-amber-300 text-stone-900 font-serif font-black text-sm flex items-center justify-center shadow-md ring-2 ring-swar-card">
          A
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-[10px] font-sans font-bold text-swar-text">Artist A</p>
          <p className="text-[9px] font-mono text-swar-muted">Proposal</p>
        </div>
      </div>

      {/* Curved Dotted Flight Path */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
        <path
          d="M 50 50 Q 140 15, 230 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="4 4"
          className="text-swar-accent/50"
        />
      </svg>

      {/* Gliding Paper Plane */}
      <motion.div
        animate={{
          x: [-75, 75, -75],
          y: [6, -14, 6],
          rotate: [15, -6, 15]
        }}
        transition={{
          duration: 3.0,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className="relative z-10 text-swar-accent drop-shadow-md"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
        </svg>
      </motion.div>

      {/* Recipient Avatar */}
      <div className="relative z-10 flex items-center gap-2">
        <div className="hidden sm:block text-right">
          <p className="text-[10px] font-sans font-bold text-swar-text">Artist B</p>
          <p className="text-[9px] font-mono text-swar-muted">Accepts</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-swar-burgundy text-[#F0EADF] font-serif font-bold text-sm flex items-center justify-center ring-2 ring-swar-card">
          B
        </div>
      </div>
    </div>
  );
};

export const WaveformMergeVisual: React.FC = () => {
  return (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-swar-surface/60 border border-swar-border/80 p-3 flex items-center justify-center overflow-hidden relative select-none shadow-inner">
      <svg className="w-full h-20 overflow-visible" viewBox="0 0 240 60" fill="none">
        {/* Stream 1 (Top Wave: Marigold) */}
        <motion.path
          d="M 10 18 Q 40 6, 70 18 T 130 30 T 180 30 T 230 30"
          stroke="#F2A33A"
          strokeWidth="2.5"
          strokeLinecap="round"
          animate={{
            d: [
              "M 10 18 Q 40 6, 70 18 T 130 30 T 180 30 T 230 30",
              "M 10 24 Q 40 12, 70 24 T 130 30 T 180 30 T 230 30",
              "M 10 18 Q 40 6, 70 18 T 130 30 T 180 30 T 230 30"
            ]
          }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          opacity="0.85"
        />

        {/* Stream 2 (Bottom Wave: Royal Blue) */}
        <motion.path
          d="M 10 42 Q 40 54, 70 42 T 130 30 T 180 30 T 230 30"
          stroke="#4C7DFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          animate={{
            d: [
              "M 10 42 Q 40 54, 70 42 T 130 30 T 180 30 T 230 30",
              "M 10 36 Q 40 48, 70 36 T 130 30 T 180 30 T 230 30",
              "M 10 42 Q 40 54, 70 42 T 130 30 T 180 30 T 230 30"
            ]
          }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          opacity="0.85"
        />

        {/* Merged Unified Golden Waveform */}
        <motion.path
          d="M 130 30 Q 160 14, 190 30 T 240 30"
          stroke="var(--swar-accent)"
          strokeWidth="3.5"
          strokeLinecap="round"
          animate={{
            d: [
              "M 130 30 Q 160 12, 190 30 T 240 30",
              "M 130 30 Q 160 48, 190 30 T 240 30",
              "M 130 30 Q 160 12, 190 30 T 240 30"
            ]
          }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Fusion Convergence Sparkle Dot */}
        <motion.circle
          cx="130"
          cy="30"
          r="4.5"
          fill="#FFFFFF"
          stroke="var(--swar-accent)"
          strokeWidth="2.5"
          animate={{ scale: [1, 1.6, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
};
