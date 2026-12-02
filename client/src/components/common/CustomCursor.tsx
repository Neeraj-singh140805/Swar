import React, { useEffect, useState, useRef } from 'react';
import { motion, useSpring } from 'framer-motion';
import { SWAR_CONFIG, prefersReducedMotion } from '../../config/swarConfig';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export const CustomCursor: React.FC = () => {
  const [isPointer, setIsPointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const rippleCountRef = useRef(0);

  // Inner dot (moves instantly with mouse)
  const [dotPos, setDotPos] = useState({ x: -100, y: -100 });

  // Spring-smoothed outer lagging ring
  const springConfig = SWAR_CONFIG.cursor.spring;
  const ringX = useSpring(-100, springConfig);
  const ringY = useSpring(-100, springConfig);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Don't render custom cursor on touch devices or if reduced motion is preferred
    if (window.matchMedia('(hover: none) and (pointer: coarse)').matches || prefersReducedMotion()) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      setIsVisible(true);
      setDotPos({ x: e.clientX, y: e.clientY });
      ringX.set(e.clientX);
      ringY.set(e.clientY);

      // Check if hovering interactive element
      const target = e.target as HTMLElement | null;
      if (target) {
        const isInteractive = target.closest('button, a, input, select, textarea, [role="button"], .cursor-pointer, .interactive-hover');
        setIsPointer(!!isInteractive);
      }
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
    };

    const handleClick = (e: MouseEvent) => {
      rippleCountRef.current += 1;
      const newRipple = {
        id: rippleCountRef.current,
        x: e.clientX,
        y: e.clientY
      };
      setRipples(prev => [...prev.slice(-4), newRipple]);

      // Remove ripple after 600ms
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== newRipple.id));
      }, 600);

      // Pulse turntable scene via custom event
      window.dispatchEvent(new CustomEvent('swar-cursor-ripple', { detail: { x: e.clientX, y: e.clientY } }));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('click', handleClick);
    };
  }, [ringX, ringY]);

  if (!isVisible) return null;

  return (
    <>
      {/* Click Ripples */}
      {ripples.map(r => (
        <span
          key={r.id}
          style={{
            left: r.x,
            top: r.y,
            transform: 'translate(-50%, -50%)'
          }}
          className="fixed pointer-events-none z-[99998] rounded-full border border-swar-marigold/60 animate-ping w-8 h-8"
        />
      ))}

      {/* Lagging Outer Ring */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
          width: isPointer ? SWAR_CONFIG.cursor.ringSize * SWAR_CONFIG.cursor.hoverScale : SWAR_CONFIG.cursor.ringSize,
          height: isPointer ? SWAR_CONFIG.cursor.ringSize * SWAR_CONFIG.cursor.hoverScale : SWAR_CONFIG.cursor.ringSize
        }}
        className={`fixed top-0 left-0 pointer-events-none z-[99999] rounded-full border transition-[width,height,background-color,border-color] duration-200 ease-out ${
          isPointer
            ? 'border-swar-brass bg-swar-brass/10'
            : 'border-swar-brass/50 bg-transparent'
        }`}
      />

      {/* Center Marigold Dot */}
      <div
        style={{
          left: dotPos.x,
          top: dotPos.y,
          transform: 'translate(-50%, -50%)',
          width: SWAR_CONFIG.cursor.dotSize,
          height: SWAR_CONFIG.cursor.dotSize
        }}
        className="fixed pointer-events-none z-[99999] rounded-full bg-swar-marigold shadow-xs transition-transform duration-75"
      />
    </>
  );
};
