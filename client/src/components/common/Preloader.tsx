import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Volume2 } from 'lucide-react';
import { MOTION_CONFIG, prefersReducedMotion } from '../../config/motion';
import { swarIntroAudio } from '../../lib/introAudio';

interface PreloaderProps {
  onComplete?: () => void;
}

type IntroStage = 'scene1' | 'scene2' | 'scene3' | 'logo' | 'curtain' | 'finished';

interface NarrativeScene {
  id: 'scene1' | 'scene2' | 'scene3';
  step: string;
  headline: string;
  support: string;
  energy: number;
}

const INTRO_SCENES: Record<'scene1' | 'scene2' | 'scene3', NarrativeScene> = {
  scene1: {
    id: 'scene1',
    step: '01 · Music',
    headline: 'MUSIC IS BETTER TOGETHER.',
    support: 'Every great sound begins with a connection.',
    energy: 0.35
  },
  scene2: {
    id: 'scene2',
    step: '02 · Connection',
    headline: 'FIND YOUR PEOPLE.',
    support: 'Connect with musicians, producers and creators.',
    energy: 0.6
  },
  scene3: {
    id: 'scene3',
    step: '03 · Collaboration',
    headline: 'CREATE SOMETHING ORIGINAL.',
    support: 'Discover collaborators. Make music. Build together.',
    energy: 0.85
  }
};

const FLOATING_NOTES = [
  { symbol: '♪', x: '16%', y: '24%', delay: 0, dur: 4.5 },
  { symbol: '♫', x: '80%', y: '22%', delay: 0.6, dur: 5.0 },
  { symbol: '♩', x: '22%', y: '72%', delay: 1.1, dur: 4.2 },
  { symbol: '♬', x: '76%', y: '68%', delay: 0.3, dur: 4.8 },
  { symbol: '♪', x: '48%', y: '16%', delay: 0.9, dur: 5.2 }
];

// Plays only once per initial page load, not across route switches (e.g. /admin <-> /)
let introCompletedThisLoad = false;

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<IntroStage>(() =>
    introCompletedThisLoad || prefersReducedMotion() ? 'finished' : 'scene1'
  );
  const [introState, setIntroState] = useState(() => swarIntroAudio.getState());

  useEffect(() => {
    const unsub = swarIntroAudio.subscribe(setIntroState);

    if (introCompletedThisLoad || prefersReducedMotion()) {
      introCompletedThisLoad = true;
      setStage('finished');
      onComplete?.();
      return () => unsub();
    }

    // Play SWAR opening music immediately on initial app launch
    void swarIntroAudio.start();

    const sceneMs = MOTION_CONFIG.preloader.sceneDurationMs;
    const logoMs = MOTION_CONFIG.preloader.logoRevealMs;
    const curtainMs = MOTION_CONFIG.preloader.curtainRevealDuration * 1000;

    const t2 = setTimeout(() => setStage('scene2'), sceneMs);
    const t3 = setTimeout(() => setStage('scene3'), sceneMs * 2);
    const tLogo = setTimeout(() => setStage('logo'), sceneMs * 3);
    const tCurtain = setTimeout(() => setStage('curtain'), sceneMs * 3 + logoMs);
    const tFinish = setTimeout(() => {
      introCompletedThisLoad = true;
      setStage('finished');
      onComplete?.();
    }, sceneMs * 3 + logoMs + curtainMs);

    return () => {
      unsub();
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tLogo);
      clearTimeout(tCurtain);
      clearTimeout(tFinish);
    };
  }, [onComplete]);

  const handleSkipIntro = () => {
    introCompletedThisLoad = true;
    setStage('curtain');
    setTimeout(() => {
      setStage('finished');
      onComplete?.();
    }, 350);
  };

  const soundwaveHeights = [20, 50, 85, 40, 100, 65, 80, 35, 90, 45, 70, 30, 95, 60, 40, 75];
  const subtleWaveHeights = [24, 48, 34, 68, 42, 82, 54, 92, 58, 76, 38, 64, 30, 50, 26];

  const activeScene = stage === 'scene1' || stage === 'scene2' || stage === 'scene3'
    ? INTRO_SCENES[stage]
    : null;

  const visualEnergy = stage === 'logo'
    ? 1.0
    : activeScene
      ? activeScene.energy
      : 0.9;

  return (
    <AnimatePresence>
      {stage !== 'finished' && (
        <div className="fixed inset-0 z-[10000] pointer-events-none select-none flex flex-col items-center justify-center overflow-hidden">
          {/* Top Curtain Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={stage === 'curtain' ? { y: '-100%' } : { y: '0%' }}
            transition={{ duration: MOTION_CONFIG.preloader.curtainRevealDuration, ease: [0.77, 0, 0.175, 1] }}
            className="absolute top-0 left-0 right-0 h-1/2 bg-[#171614] pointer-events-auto border-b border-[#F0EADF]/10"
          />

          {/* Bottom Curtain Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={stage === 'curtain' ? { y: '100%' } : { y: '0%' }}
            transition={{ duration: MOTION_CONFIG.preloader.curtainRevealDuration, ease: [0.77, 0, 0.175, 1] }}
            className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#171614] pointer-events-auto border-t border-[#F0EADF]/10"
          />

          {/* Subtle Warm Analog Acoustic Rings (zero neon purple blobs) */}
          <motion.div
            animate={{
              opacity: stage === 'curtain' ? 0 : 0.25 + visualEnergy * 0.45,
              scale: 0.85 + visualEnergy * 0.35
            }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="w-[380px] sm:w-[540px] h-[380px] sm:h-[540px] rounded-full bg-gradient-to-tr from-[#713D48]/18 via-[#292723]/25 to-[#B18A50]/12 blur-[95px]" />
            <div className="absolute w-[250px] sm:w-[360px] h-[250px] sm:h-[360px] rounded-full border border-[#B18A50]/20" />
            <div className="absolute w-[370px] sm:w-[520px] h-[370px] sm:h-[520px] rounded-full border border-[#F0EADF]/8" />
          </motion.div>

          {/* Center Cinematic Sequence */}
          <div className="relative z-10 w-full max-w-2xl px-6 flex flex-col items-center justify-center pointer-events-auto">
            <AnimatePresence mode="wait">
              {activeScene ? (
                <motion.div
                  key={activeScene.id}
                  initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center text-center space-y-5"
                >
                  {/* Step Tag */}
                  <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-[#292723] border border-[#B18A50]/30 text-[#B18A50] text-[11px] font-mono tracking-wider uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B18A50]" />
                    <span>{activeScene.step}</span>
                  </div>

                  {/* Scene Headline */}
                  <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#F0EADF] leading-[1.12]">
                    {activeScene.headline}
                  </h2>

                  {/* Supporting Line */}
                  <p className="font-sans text-sm sm:text-base text-[#8C8981] max-w-md leading-relaxed">
                    {activeScene.support}
                  </p>

                  {/* Building Analog Waveform Strip */}
                  <div className="h-7 flex items-center gap-1.5 pt-2">
                    {subtleWaveHeights.map((h, idx) => (
                      <motion.div
                        key={idx}
                        animate={{
                          height: `${Math.max(18, Math.round(h * (0.45 + activeScene.energy * 0.55)))}%`
                        }}
                        transition={{
                          repeat: Infinity,
                          repeatType: 'reverse',
                          duration: 0.55 + (idx % 5) * 0.12,
                          ease: 'easeInOut'
                        }}
                        className="w-1 rounded-full"
                        style={{
                          backgroundColor: idx % 4 === 0 ? '#F0EADF' : '#B18A50'
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* SCENE 4: Existing SWAR Logo & Wordmark Reveal (Preserved) */
                <motion.div
                  key="swar-logo-reveal"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={stage === 'curtain' ? { opacity: 0, scale: 1.05 } : { opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                  className="flex flex-col items-center justify-center gap-5"
                >
                  {/* Self-Drawing Devanagari "स्वर" Logo */}
                  <div className="relative flex items-center justify-center w-32 h-32">
                    <svg 
                      viewBox="0 0 200 160" 
                      className="w-28 h-28 stroke-[#B18A50] fill-transparent"
                      style={{ strokeWidth: '5', strokeLinecap: 'round', strokeLinejoin: 'round' }}
                    >
                      {/* Top Shirorekha (horizontal headline bar) */}
                      <motion.path
                        d="M 20 30 L 180 30"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.5, ease: 'easeInOut' }}
                      />

                      {/* 'स' (Sa) glyph contour */}
                      <motion.path
                        d="M 45 30 C 45 55 35 68 25 80 M 35 60 L 65 60 M 65 30 L 65 110"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, delay: 0.2, ease: 'easeInOut' }}
                      />

                      {/* 'व' (Va) glyph loop and vertical stem */}
                      <motion.path
                        d="M 115 30 L 115 110 M 115 75 C 95 75 85 60 100 50 C 115 40 115 75 115 75"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.8, delay: 0.45, ease: 'easeInOut' }}
                      />

                      {/* 'र' (Ra) glyph graceful descender */}
                      <motion.path
                        d="M 155 30 C 170 42 165 65 145 75 L 175 110"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.7, delay: 0.7, ease: 'easeInOut' }}
                      />
                    </svg>

                    {/* Subtle Warm Core behind Devanagari */}
                    <div className="absolute inset-0 rounded-full bg-[#B18A50]/12 blur-2xl pointer-events-none" />
                  </div>

                  {/* Brand Title */}
                  <div className="text-center space-y-1">
                    <h1 className="font-serif text-2xl font-black tracking-widest text-[#F0EADF]">
                      SWAR
                    </h1>
                    <p className="font-mono text-[10px] tracking-widest uppercase text-[#8C8981]">
                      WHERE MUSIC CONNECTS.
                    </p>
                  </div>

                  {/* Sound-Wave Bars Animating In */}
                  <div className="h-6 flex items-center gap-1.5 px-3">
                    {soundwaveHeights.map((h, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ height: 4, opacity: 0 }}
                        animate={{ 
                          height: `${h}%`,
                          opacity: 1
                        }}
                        transition={{
                          height: {
                            repeat: Infinity,
                            repeatType: 'reverse',
                            duration: 0.5 + (idx % 4) * 0.15,
                            ease: 'easeInOut'
                          },
                          opacity: { duration: 0.3, delay: idx * 0.03 }
                        }}
                        className="w-1 rounded-full"
                        style={{ backgroundColor: idx % 3 === 0 ? '#713D48' : '#B18A50' }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Theme Audio Status Pill */}
            {(introState.isPlaying || introState.awaitingGesture) && stage !== 'curtain' && (
              <button
                type="button"
                onClick={() => void swarIntroAudio.start(true)}
                className="mt-6 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#292723] border border-[#F0EADF]/12 text-[11px] font-sans text-[#F0EADF]/80 hover:text-[#F0EADF] transition-colors cursor-pointer"
              >
                <Volume2 size={12} className="text-[#B18A50]" />
                <span>{introState.isPlaying ? 'Playing SWAR Theme' : 'Tap to enable SWAR Theme'}</span>
              </button>
            )}
          </div>

          {/* Discreet Skip Intro Control */}
          {stage !== 'curtain' && (
            <button
              type="button"
              onClick={handleSkipIntro}
              className="fixed bottom-6 right-6 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#292723] hover:bg-[#32302B] border border-[#F0EADF]/14 text-[11px] font-sans font-medium text-[#F0EADF]/85 hover:text-[#F0EADF] transition-colors pointer-events-auto cursor-pointer"
            >
              <span>Skip intro</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
