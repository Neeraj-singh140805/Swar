import React from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MOTION_CONFIG, prefersReducedMotion } from '../../config/motion';

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ children, className = '' }) => {
  const reducedMotion = prefersReducedMotion();
  const location = useLocation();

  // Landing page uses pinned horizontal ScrollTrigger - do NOT apply CSS transforms which break fixed layouts
  if (reducedMotion || location.pathname === '/') {
    return <div className={`bg-transparent ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{
        duration: MOTION_CONFIG.pageTransition.duration,
        ease: MOTION_CONFIG.pageTransition.ease
      }}
      className={`bg-transparent ${className}`}
    >
      {children}
    </motion.div>
  );
};
