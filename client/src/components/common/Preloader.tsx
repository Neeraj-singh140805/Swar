import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Headphones } from 'lucide-react';
import { MOTION_CONFIG, prefersReducedMotion } from '../../config/motion';
import { swarIntroAudio } from '../../lib/introAudio';

interface PreloaderProps {
  onComplete?: () => void;
}

type IntroStage = 'welcome' | 'scene1' | 'scene2' | 'scene3' | 'logo' | 'curtain' | 'finished';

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

// Plays only once per initial page load, not across route switches (e.g. /admin <-> /)
let introCompletedThisLoad = false;

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<IntroStage>(() =>
    introCompletedThisLoad ? 'finished' : 'welcome'
  );
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const hasEnteredRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearIntroTimers = () => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    if (introCompletedThisLoad) {
      setStage('finished');
      onCompleteRef.current?.();
      return;
    }

    // Pre-buffer theme audio while the Sound Welcome Screen is shown
    swarIntroAudio.preload();

    return () => {
      clearIntroTimers();
    };
  }, []);

  const handleEnterSwar = () => {
    if (hasEnteredRef.current || stage !== 'welcome') return;
    hasEnteredRef.current = true;

    // Start theme music synchronously within the click gesture to satisfy browser autoplay rules
    void swarIntroAudio.start(true);

    if (prefersReducedMotion()) {
      introCompletedThisLoad = true;
      setStage('finished');
      onCompleteRef.current?.();
      return;
    }

    clearIntroTimers();
    setStage('scene1');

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
      onCompleteRef.current?.();
    }, sceneMs * 3 + logoMs + curtainMs);

    timersRef.current = [t2, t3, tLogo, tCurtain, tFinish];
  };

  const handleSkipIntro = () => {
    clearIntroTimers();
    introCompletedThisLoad = true;
    setStage('curtain');
    const tSkip = setTimeout(() => {
      setStage('finished');
      onCompleteRef.current?.();
    }, 350);
    timersRef.current = [tSkip];
  };

  const soundwaveHeights = [20, 50, 85, 40, 100, 65, 80, 35, 90, 45, 70, 30, 95, 60, 40, 75];
  const subtleWaveHeights = [24, 48, 34, 68, 42, 82, 54, 92, 58, 76, 38, 64, 30, 50, 26];
  const welcomeWaveHeights = [18, 36, 54, 30, 68, 44, 80, 48, 66, 34, 52, 26];

  const activeScene = stage === 'scene1' || stage === 'scene2' || stage === 'scene3'
    ? INTRO_SCENES[stage]
    : null;

  const visualEnergy = stage === 'welcome'
    ? 0.25
    : stage === 'logo'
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

          {/* Subtle Warm Analog Acoustic Rings */}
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
              {stage === 'welcome' ? (
                /* SCENE 1: New Cinematic Sound Welcome Screen */
                <motion.div
                  key="swar-sound-welcome"
                  initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center text-center space-y-6"
                >
                  {/* Studio Headphone Emblem & Subtle Animated Waveform */}
                  <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-[#292723]/90 border border-[#B18A50]/30">
                    <div className="h-4 flex items-center gap-1">
                      {welcomeWaveHeights.slice(0, 5).map((h, idx) => (
                        <motion.span
                          key={`w-left-${idx}`}
                          animate={{ height: [`${Math.round(h * 0.45)}%`, `${h}%`] }}
                          transition={{
                            repeat: Infinity,
                            repeatType: 'reverse',
                            duration: 0.7 + idx * 0.14,
                            ease: 'easeInOut'
                          }}
                          className="w-0.5 rounded-full bg-[#B18A50]/85"
                        />
                      ))}
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#171614] border border-[#B18A50]/40 flex items-center justify-center text-[#B18A50]">
                      <Headphones size={15} />
                    </div>
                    <div className="h-4 flex items-center gap-1">
                      {welcomeWaveHeights.slice(6, 11).map((h, idx) => (
                        <motion.span
                          key={`w-right-${idx}`}
                          animate={{ height: [`${Math.round(h * 0.45)}%`, `${h}%`] }}
                          transition={{
                            repeat: Infinity,
                            repeatType: 'reverse',
                            duration: 0.65 + idx * 0.16,
                            ease: 'easeInOut'
                          }}
                          className="w-0.5 rounded-full bg-[#B18A50]/85"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Primary Headline */}
                  <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-tight text-[#F0EADF] leading-[1.1] max-w-xl">
                    SOME EXPERIENCES ARE BETTER HEARD.
                  </h1>

                  {/* Editorial Sound Copy */}
                  <p className="font-sans text-sm sm:text-base text-[#8C8981] max-w-md leading-relaxed">
                    Put on your headphones and let the music take you somewhere.
                  </p>

                  {/* Primary Action CTA */}
                  <div className="pt-2 flex flex-col items-center gap-3.5">
                    <motion.button
                      type="button"
                      onClick={handleEnterSwar}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="group inline-flex items-center gap-3 px-8 py-3.5 rounded-full bg-[#B18A50] hover:bg-[#C49C5E] text-[#171614] font-mono text-xs sm:text-sm font-bold tracking-[0.18em] uppercase border border-[#F0EADF]/20 transition-colors cursor-pointer"
                    >
                      <span>ENTER SWAR</span>
                      <span
                        aria-hidden="true"
                        className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </motion.button>

                    <span className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[#8C8981]/90">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B18A50]/80 animate-pulse" />
                      <span>BEST EXPERIENCED WITH SOUND ON</span>
                    </span>
                  </div>
                </motion.div>
              ) : activeScene ? (
                /* SCENE 3 (Parts 1-3): Existing "Music Is Better Together" Narrative Scenes (Preserved) */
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
                /* SCENE 3 (Part 4): Existing SWAR Logo & Wordmark Reveal (Preserved) */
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
          </div>

          {/* Discreet Skip Intro Control (shown during the narrative scenes, after ENTER SWAR) */}
          {stage !== 'welcome' && stage !== 'curtain' && (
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
