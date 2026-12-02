import React from 'react';

export const NoiseOverlay: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {/* Subtle Analog Studio Vignette (Zero neon blobs) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(41, 39, 35, 0.38) 0%, transparent 70%)'
        }}
      />

      {/* Fine Analog Film-Grain / Studio Chassis Texture */}
      <svg
        className="fixed inset-0 w-full h-full opacity-[0.035] mix-blend-overlay pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="swar-grain-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#swar-grain-noise)" />
      </svg>
    </div>
  );
};
