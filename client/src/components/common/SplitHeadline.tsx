import React from 'react';
import { motion } from 'framer-motion';

interface SplitHeadlineProps {
  text: string;
  className?: string;
  highlightWord?: string;
}

export const SplitHeadline: React.FC<SplitHeadlineProps> = ({
  text,
  className = '',
  highlightWord
}) => {
  const words = text.split(' ');

  return (
    <h1 className={`font-serif font-black tracking-tight leading-[1.08] flex flex-wrap gap-x-3.5 gap-y-1 ${className}`}>
      {words.map((word, i) => {
        const isHighlight = highlightWord && word.toLowerCase().includes(highlightWord.toLowerCase());

        return (
          <span key={i} className="inline-block overflow-hidden pb-1">
            <motion.span
              initial={{ y: '115%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.75,
                delay: 0.2 + i * 0.08,
                ease: [0.22, 1, 0.36, 1]
              }}
              className={`inline-block ${
                isHighlight ? 'text-swar-marigold italic' : 'text-swar-text'
              }`}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </h1>
  );
};
