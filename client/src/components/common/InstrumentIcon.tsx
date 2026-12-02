import React from 'react';
import { motion } from 'framer-motion';

export type InstrumentType = 'vocal' | 'guitar' | 'tabla' | 'violin' | 'headphones' | 'producer' | 'lyrics';

interface InstrumentIconProps {
  type: InstrumentType;
  isHovered?: boolean;
  className?: string;
}

export const InstrumentIcon: React.FC<InstrumentIconProps> = ({
  type,
  isHovered = false,
  className = 'w-6 h-6'
}) => {
  switch (type) {
    case 'vocal':
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          {/* Microphone Body */}
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={isHovered ? { rotate: [0, -8, 8, 0], scale: 1.1 } : { rotate: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            className="w-full h-full text-current"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </motion.svg>
          {/* Soundwaves animating on hover */}
          {isHovered && (
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.4, opacity: [0, 0.8, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="absolute -top-1 -right-1 w-3 h-3 rounded-full border border-swar-orange pointer-events-none"
            />
          )}
        </div>
      );

    case 'violin':
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={isHovered ? { rotate: [0, 15, -15, 0] } : { rotate: 0 }}
            transition={{ duration: 0.6 }}
            className="w-full h-full text-current"
          >
            {/* Violin neck & f-holes */}
            <path d="M18 3l-3 3" />
            <path d="M14 7l-2 2" />
            <path d="M11 11c-1.5-1.5-3.5-1.5-5 0s-1.5 3.5 0 5c1 1 2 2 3 3 2 2 5 2 7 0s2-5 0-7l-5-5Z" />
            <circle cx="15" cy="9" r="1" fill="currentColor" />
          </motion.svg>
        </div>
      );

    case 'tabla':
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={isHovered ? { scale: [1, 1.15, 0.95, 1] } : { scale: 1 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full text-current"
          >
            {/* Tabla Dayan & Bayan pair */}
            <ellipse cx="8" cy="8" rx="5" ry="3" />
            <path d="M3 8v8c0 1.66 2.24 3 5 3s5-1.34 5-3V8" />
            <ellipse cx="17" cy="11" rx="4" ry="2.5" />
            <path d="M13 11v6c0 1.38 1.79 2.5 4 2.5s4-1.12 4-2.5v-6" />
          </motion.svg>
          {isHovered && (
            <motion.div
              animate={{ y: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 0.3 }}
              className="absolute -top-1 w-2 h-2 rounded-full bg-swar-orange/80"
            />
          )}
        </div>
      );

    case 'guitar':
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={isHovered ? { rotate: [0, -10, 10, 0] } : { rotate: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full h-full text-current"
          >
            <path d="m11.9 12.1 7.2-7.2a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4l-7.2 7.2" />
            <circle cx="9" cy="15" r="4" />
            <circle cx="9" cy="15" r="1.5" fill="currentColor" />
          </motion.svg>
        </div>
      );

    case 'producer':
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-full h-full text-current"
          >
            <line x1="4" x2="4" y1="21" y2="14" />
            <line x1="4" x2="4" y1="10" y2="3" />
            <line x1="12" x2="12" y1="21" y2="12" />
            <line x1="12" x2="12" y1="8" y2="3" />
            <line x1="20" x2="20" y1="21" y2="16" />
            <line x1="20" x2="20" y1="12" y2="3" />
            <motion.circle
              cx="4"
              cy={isHovered ? 8 : 12}
              r="2"
              transition={{ duration: 0.3 }}
              fill="currentColor"
            />
            <motion.circle
              cx="12"
              cy={isHovered ? 14 : 10}
              r="2"
              transition={{ duration: 0.3 }}
              fill="currentColor"
            />
            <motion.circle
              cx="20"
              cy={isHovered ? 8 : 14}
              r="2"
              transition={{ duration: 0.3 }}
              fill="currentColor"
            />
          </motion.svg>
        </div>
      );

    case 'lyrics':
    default:
      return (
        <div className={`relative flex items-center justify-center ${className}`}>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={isHovered ? { y: [-2, 2, 0] } : { y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full text-current"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" x2="8" y1="13" y2="13" />
            <line x1="16" x2="8" y1="17" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </motion.svg>
        </div>
      );
  }
};
