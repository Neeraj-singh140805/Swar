import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const GENRES = [
  'Hindustani',
  'Carnatic',
  'Sufi',
  'Ghazal',
  'Indie Pop',
  'Jazz',
  'Punjabi Folk',
  'Qawwali',
  'Lo-Fi',
  'Ambient Fusion',
  'Classical Fusion',
  'Acoustic Ballads'
];

export const GenreMarquee: React.FC = () => {
  const marqueeRef = useRef<HTMLDivElement | null>(null);
  const velocityRef = useRef(1.0);

  useEffect(() => {
    if (!marqueeRef.current) return;
    const el = marqueeRef.current;

    let xPos = 0;
    let animId: number;

    // Track scroll velocity via ScrollTrigger to speed up marquee
    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        const vel = Math.abs(self.getVelocity() / 300);
        velocityRef.current = Math.min(6.0, 1.0 + vel);
      }
    });

    const loop = () => {
      animId = requestAnimationFrame(loop);
      // Decelerate velocity back to baseline 1.0
      velocityRef.current += (1.0 - velocityRef.current) * 0.05;

      xPos -= 0.8 * velocityRef.current;
      // Wrap marquee infinitely
      if (Math.abs(xPos) >= el.scrollWidth / 2) {
        xPos = 0;
      }
      el.style.transform = `translate3d(${xPos}px, 0, 0)`;
    };

    loop();

    return () => {
      cancelAnimationFrame(animId);
      st.kill();
    };
  }, []);

  return (
    <div className="w-full overflow-hidden py-3 border-y border-swar-border/60 bg-swar-card/40 backdrop-blur-xs select-none">
      <div
        ref={marqueeRef}
        className="flex items-center gap-8 whitespace-nowrap will-change-transform text-xs font-mono tracking-wider uppercase text-swar-text/75"
      >
        {/* Render 2 sets for seamless infinite loop */}
        {[...GENRES, ...GENRES].map((genre, idx) => (
          <span key={idx} className="flex items-center gap-6">
            <span className="font-semibold hover:text-swar-marigold transition-colors">{genre}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-swar-marigold/60" />
          </span>
        ))}
      </div>
    </div>
  );
};
