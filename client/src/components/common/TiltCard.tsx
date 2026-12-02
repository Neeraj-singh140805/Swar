import React, { useRef, useState } from 'react';
import { motion, useSpring } from 'framer-motion';
import { SWAR_CONFIG, prefersReducedMotion } from '../../config/swarConfig';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  onClick?: () => void;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = SWAR_CONFIG.tiltCard.maxTiltDeg,
  glare = true,
  onClick
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = prefersReducedMotion();

  const springConfig = { stiffness: 300, damping: 20 };
  const rotateX = useSpring(0, springConfig);
  const rotateY = useSpring(0, springConfig);

  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const pctX = (mouseX / width) - 0.5;
    const pctY = (mouseY / height) - 0.5;

    // Inverted Y rotation for natural perspective tilt
    rotateX.set(-pctY * maxTilt * 2);
    rotateY.set(pctX * maxTilt * 2);

    if (glare) {
      setGlarePos({
        x: (mouseX / width) * 100,
        y: (mouseY / height) * 100,
        opacity: SWAR_CONFIG.tiltCard.glareOpacity
      });
    }
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    setGlarePos(prev => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      style={{ perspective: SWAR_CONFIG.tiltCard.perspective }}
      className="transform-gpu"
    >
      <motion.div
        ref={cardRef}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d'
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        className={`relative overflow-hidden ${className}`}
      >
        {children}

        {/* Subtle Warm Specular Sheen */}
        {glare && !reducedMotion && (
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: glarePos.opacity * 0.5,
              background: `radial-gradient(circle 280px at ${glarePos.x}% ${glarePos.y}%, rgba(240, 234, 223, 0.14), transparent 70%)`
            }}
          />
        )}
      </motion.div>
    </div>
  );
};
