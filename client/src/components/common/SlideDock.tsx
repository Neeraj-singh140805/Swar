import React from 'react';
import { motion } from 'framer-motion';

interface SlideDockProps {
  currentSlideIndex: number;
  onSelectSlide: (index: number) => void;
  slideLabels?: string[];
  className?: string;
}

const DEFAULT_LABELS = ['Home', 'Moves', 'Discover', 'Artists', 'Studio', 'The Stage', 'Join'];

export const SlideDock: React.FC<SlideDockProps> = ({
  currentSlideIndex,
  onSelectSlide,
  slideLabels = DEFAULT_LABELS,
  className = ''
}) => {
  return (
    <nav
      aria-label="Slide Navigation"
      className={`fixed right-5 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-2 pointer-events-auto select-none ${className}`}
    >
      {slideLabels.map((label, index) => {
        const isActive = currentSlideIndex === index;

        return (
          <button
            key={label}
            onClick={() => onSelectSlide(index)}
            aria-label={`Jump to ${label} (Slide ${index + 1})`}
            aria-current={isActive ? 'step' : undefined}
            className="group relative flex items-center justify-center w-7 h-8 cursor-pointer focus:outline-none"
          >
            {/* Title Tooltip on hover (appears to the left of the dot) */}
            <span className="pointer-events-none absolute right-8 px-2.5 py-1 rounded-md bg-swar-card text-swar-text text-[11px] font-sans font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-150 shadow-xl border border-swar-border z-50">
              {label}
            </span>

            {/* Dot Indicator: 10px circular dot for inactive; 30px tall marigold pill for active */}
            {isActive ? (
              <motion.span
                layoutId="activeSlideIndicator"
                transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                className="w-[10px] h-[30px] rounded-full bg-swar-brass"
              />
            ) : (
              <span className="w-[10px] h-[10px] rounded-full bg-swar-text/30 group-hover:bg-swar-marigold group-hover:scale-125 transition-all duration-150" />
            )}
          </button>
        );
      })}
    </nav>
  );
};
