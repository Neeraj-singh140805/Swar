import React from 'react';
import { motion } from 'framer-motion';
import { prefersReducedMotion } from '../../config/motion';

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  highlightWords?: { word: string; className: string }[];
}

export const SplitText: React.FC<SplitTextProps> = ({
  text,
  className = '',
  delay = 0,
  highlightWords = []
}) => {
  const reducedMotion = prefersReducedMotion();

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  const words = text.split(' ');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: delay
      }
    }
  };

  const wordVariants = {
    hidden: { y: '110%', opacity: 0 },
    visible: {
      y: '0%',
      opacity: 1,
      transition: {
        duration: 0.75,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
      }
    }
  };

  return (
    <motion.span
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      className={`inline-flex flex-wrap ${className}`}
    >
      {words.map((word, idx) => {
        const cleanWord = word.replace(/[^a-zA-Z]/g, '').toLowerCase();
        const highlight = highlightWords.find(h => 
          h.word.toLowerCase() === cleanWord || word.toLowerCase().includes(h.word.toLowerCase())
        );

        return (
          <span key={idx} className="overflow-hidden inline-block mr-[0.28em] py-1">
            <motion.span
              variants={wordVariants}
              className={`inline-block ${highlight ? highlight.className : ''}`}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </motion.span>
  );
};
