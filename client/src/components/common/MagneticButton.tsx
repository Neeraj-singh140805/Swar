import React, { useRef, useState } from 'react';
import { motion, useSpring } from 'framer-motion';
import { SWAR_CONFIG, prefersReducedMotion } from '../../config/swarConfig';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  magneticDistance?: number;
  magneticPower?: number;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  magneticDistance = 60,
  magneticPower = 0.35,
  onClick,
  ...props
}) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const reducedMotion = prefersReducedMotion();

  const springConfig = { stiffness: 450, damping: 25, mass: 0.2 };
  const x = useSpring(0, springConfig);
  const y = useSpring(0, springConfig);

  const [isRippling, setIsRippling] = useState(false);
  const [ripplePos, setRipplePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const pullX = (e.clientX - centerX) * magneticPower;
    const pullY = (e.clientY - centerY) * magneticPower;

    x.set(pullX);
    y.set(pullY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setRipplePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsRippling(true);
      setTimeout(() => setIsRippling(false), 500);
    }
    onClick?.(e);
  };

  return (
    <motion.button
      ref={buttonRef}
      style={{ x, y }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      whileTap={{ scale: 0.95 }}
      data-magnetic="true"
      className={`relative overflow-hidden transition-shadow ${className}`}
      {...(props as any)}
    >
      {/* Ripple Element */}
      {isRippling && (
        <span
          className="absolute rounded-full bg-white/25 pointer-events-none transform -translate-x-1/2 -translate-y-1/2 animate-ping"
          style={{
            left: ripplePos.x,
            top: ripplePos.y,
            width: 120,
            height: 120
          }}
        />
      )}
      {children}
    </motion.button>
  );
};
