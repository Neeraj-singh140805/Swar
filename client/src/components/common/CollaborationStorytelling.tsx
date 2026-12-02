import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Layers, Send, Disc3 } from 'lucide-react';
import { prefersReducedMotion } from '../../config/motion';

export const CollaborationStorytelling: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const reducedMotion = prefersReducedMotion();

  const steps = [
    {
      step: '01',
      tag: 'Acoustic Discovery',
      title: 'Filter By Sound, Raga & Discipline',
      desc: 'No vague labels. Filter across micro-professions, gharanas, raga scales, languages, and raw studio stem auditions. Discover vocalists with the exact timbre you need.',
      visual: 'waves'
    },
    {
      step: '02',
      tag: 'Clear Creative Terms',
      title: 'Propose Structured Collaboration Terms',
      desc: 'Skip awkward DMs. Transmit structured project proposals with specific stem deliverables, target genre references, clear milestone timelines, and 50/50 royalty splits.',
      visual: 'proposal'
    },
    {
      step: '03',
      tag: 'Master Release',
      title: 'Merge Into Unified Master Stems',
      desc: 'Collaborators accept with one click, exchange 24-bit studio stems in the Collaboration Studio, build mutual endorsements, and release original music as a collective.',
      visual: 'merge'
    }
  ];

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-[var(--swar-border)] relative overflow-hidden">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--swar-accent)]/15 text-[var(--swar-accent)] text-xs font-sans font-semibold">
          <Sparkles size={13} />
          <span>The creative journey</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-5xl font-black text-[var(--swar-text)] tracking-tight">
          How Collaborations Happen
        </h2>
        <p className="text-sm sm:text-base text-[var(--swar-muted)] leading-relaxed">
          From first acoustic impulse to final mastered stereo release in three fluid movements.
        </p>
      </div>

      {/* Main Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        
        {/* Left: Step Selection & Narrative Cards */}
        <div className="lg:col-span-6 space-y-4">
          {/* Progress Connection Line */}
          <div className="relative flex items-center justify-between mb-8 px-2">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[var(--swar-border)] -translate-y-1/2 z-0" />
            <motion.div
              className="absolute top-1/2 left-0 h-0.5 bg-[var(--swar-accent)] -translate-y-1/2 z-0 origin-left"
              animate={{ width: `${(activeStep / (steps.length - 1)) * 100}%` }}
              transition={{ duration: 0.4 }}
            />
            {steps.map((st, i) => (
              <button
                key={i}
                onClick={() => setActiveStep(i)}
                className={`relative z-10 w-10 h-10 rounded-full font-sans text-xs font-bold transition-all flex items-center justify-center border-2 ${
                  activeStep === i
                    ? 'bg-[var(--swar-accent)] text-[#05070D] border-[var(--swar-accent)] shadow-md scale-110'
                    : i < activeStep
                    ? 'bg-[var(--swar-blue)] text-white border-[var(--swar-blue)]'
                    : 'bg-[var(--swar-surface)] text-[var(--swar-muted)] border-[var(--swar-border)] hover:border-[var(--swar-blue)]'
                }`}
              >
                {st.step}
              </button>
            ))}
          </div>

          {/* Active Step Details */}
          <div className="space-y-4">
            {steps.map((st, i) => {
              const isActive = activeStep === i;
              return (
                <div
                  key={i}
                  onClick={() => setActiveStep(i)}
                  className={`p-6 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--swar-surface)] border-[var(--swar-blue)]/50 shadow-xl scale-[1.02]'
                      : 'bg-[var(--swar-surface)]/50 border-[var(--swar-border)] opacity-60 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[11px] font-sans font-semibold ${
                      isActive ? 'text-[var(--swar-accent)]' : 'text-[var(--swar-muted)]'
                    }`}>
                      Step {st.step} &middot; {st.tag}
                    </span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[var(--swar-accent)] animate-pulse" />
                    )}
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[var(--swar-text)] mb-2">
                    {st.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--swar-muted)] leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Dynamic Animated Illustration Box */}
        <div className="lg:col-span-6 flex items-center justify-center">
          <div className="w-full max-w-[480px] aspect-square rounded-3xl bg-[#141517] border border-stone-800 shadow-2xl p-8 flex flex-col items-center justify-center relative overflow-hidden text-white">
            
            {/* Ambient Background Aura */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(217,107,39,0.12),transparent_70%)] pointer-events-none" />

            <AnimatePresence mode="wait">
              {activeStep === 0 && (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center justify-center space-y-6 w-full text-center"
                >
                  {/* Concentric Sound Waves Being Filtered */}
                  <div className="relative w-44 h-44 flex items-center justify-center">
                    {[1, 2, 3, 4].map((ring) => (
                      <motion.div
                        key={ring}
                        animate={{
                          scale: [1, 1.35, 1],
                          opacity: [0.3, 0.8, 0.3],
                          borderColor: ['#D96B27', '#27523C', '#D96B27']
                        }}
                        transition={{
                          repeat: Infinity,
                          duration: 2.2 + ring * 0.4,
                          ease: 'easeInOut'
                        }}
                        className="absolute rounded-full border-2 border-swar-orange/40"
                        style={{ width: `${ring * 25}%`, height: `${ring * 25}%` }}
                      />
                    ))}
                    <div className="w-16 h-16 rounded-2xl bg-[var(--swar-surface-2)] border border-[var(--swar-accent)]/60 flex items-center justify-center shadow-lg relative z-10">
                      <Layers size={28} className="text-[var(--swar-accent)]" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-sans text-[var(--swar-ice)] font-semibold">
                      Multi-dimensional acoustic filter
                    </span>
                    <p className="text-xs text-[var(--swar-muted)]">
                      Hindustani Alaap &middot; Carnatic Violin &middot; Punjabi Dholak &middot; Indie Pop
                    </p>
                  </div>
                </motion.div>
              )}

              {activeStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center justify-center space-y-6 w-full text-center"
                >
                  {/* Origami Paper-Plane Proposal Flying Between Artist Nodes */}
                  <div className="relative w-full h-40 flex items-center justify-between px-6">
                    {/* Node A (Sender) */}
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-[var(--swar-surface-2)] border-2 border-[var(--swar-blue)] flex items-center justify-center font-serif font-black text-white shadow-md">
                        A
                      </div>
                      <span className="text-[10px] font-sans text-[var(--swar-muted)]">Singer</span>
                    </div>

                    {/* Flying Proposal Plane Animation */}
                    <motion.div
                      animate={{
                        x: [-60, 60],
                        y: [-15, 15, -15],
                        rotate: [15, -15, 15]
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 2.4,
                        ease: 'easeInOut'
                      }}
                      className="w-12 h-12 rounded-xl bg-[var(--swar-accent)]/20 border border-[var(--swar-accent)] flex items-center justify-center shadow-lg"
                    >
                      <Send size={20} className="text-[var(--swar-accent)]" />
                    </motion.div>

                    {/* Node B (Recipient) */}
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-[var(--swar-surface-2)] border-2 border-[var(--swar-accent)] flex items-center justify-center font-serif font-black text-white shadow-md">
                        B
                      </div>
                      <span className="text-[10px] font-sans text-[var(--swar-muted)]">Producer</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-mono text-swar-orange font-bold uppercase tracking-wider">
                      Structured Project Charter
                    </span>
                    <p className="text-xs text-stone-400">
                      50/50 Royalty Split &middot; 48kHz Stems &middot; Clear Milestones
                    </p>
                  </div>
                </motion.div>
              )}

              {activeStep === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center justify-center space-y-6 w-full text-center"
                >
                  {/* Two Waveforms Merging Into Golden Master */}
                  <div className="w-full px-4 space-y-3">
                    {/* Top Wave (Vocal) */}
                    <div className="h-6 flex items-center gap-1">
                      {[30, 70, 45, 90, 60, 80, 40, 95, 50, 75, 40, 85, 60, 90].map((h, idx) => (
                        <motion.div
                          key={idx}
                          animate={{ height: ['25%', `${h}%`, '25%'] }}
                          transition={{ repeat: Infinity, duration: 1.2 + (idx % 3) * 0.2 }}
                          className="flex-1 bg-emerald-500 rounded-full"
                        />
                      ))}
                    </div>

                    {/* Center Merging Spark */}
                    <div className="flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-swar-orange/30 border border-swar-orange flex items-center justify-center animate-spin-slow">
                        <Disc3 size={16} className="text-swar-orange" />
                      </div>
                    </div>

                    {/* Bottom Wave (Instrumental) */}
                    <div className="h-6 flex items-center gap-1">
                      {[50, 40, 85, 60, 90, 40, 80, 55, 95, 45, 70, 35, 80, 65].map((h, idx) => (
                        <motion.div
                          key={idx}
                          animate={{ height: ['25%', `${h}%`, '25%'] }}
                          transition={{ repeat: Infinity, duration: 1.4 + (idx % 2) * 0.3 }}
                          className="flex-1 bg-swar-orange rounded-full"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                      Unified Stereo Master
                    </span>
                    <p className="text-xs text-stone-400">
                      Co-Signed Attribution &middot; Collective Release Ready
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>

      </div>
    </section>
  );
};
