import React from 'react';
import { motion } from 'framer-motion';
import { Dna, Sliders, Music2, Activity, Disc3 } from 'lucide-react';
import { MusicianProfile } from '../../../../shared/types';

interface SoundDnaChartProps {
  profile: MusicianProfile;
}

export const SoundDnaChart: React.FC<SoundDnaChartProps> = ({ profile }) => {
  const genres = profile.genres && profile.genres.length > 0 
    ? profile.genres 
    : ['Hindustani', 'Classical Fusion', 'Ambient'];
  
  const instruments = profile.professions && profile.professions.length > 0
    ? profile.professions
    : [profile.primaryProfession || 'Lead Vocalist'];

  const tempoRange: [number, number] = profile.soundDna?.tempoRange || [80, 130];
  const rootSa = profile.rootSa || 'C#';
  const vocalRange = profile.vocalRange || 'A2 - E4 (Mandra to Taar)';

  // Proportional weight bars for top 4 genres
  const genreWeights = [45, 30, 15, 10];

  return (
    <div className="p-6 rounded-3xl bg-[var(--surface)] border border-[var(--border)] space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
            <Dna size={16} />
          </div>
          <div>
            <h4 className="font-serif font-bold text-sm text-[var(--text)]">Sound DNA™ Spectrum</h4>
            <p className="text-[11px] text-[var(--muted)]">Acoustic fingerprint, tempo spectrum & harmonic root</p>
          </div>
        </div>

        {rootSa && (
          <div className="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--accent)] flex items-center gap-1.5">
            <span className="font-serif">सा</span>
            <span>Sa: {rootSa}</span>
          </div>
        )}
      </div>

      {/* Grid: 3 Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1">
        {/* Pillar 1: Genre DNA Distribution */}
        <div className="space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] block font-bold">
            Genre DNA
          </span>
          <div className="space-y-2">
            {genres.slice(0, 4).map((g, idx) => {
              const pct = genreWeights[idx] || 15;
              return (
                <div key={g} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-[var(--text)]">
                    <span>{g}</span>
                    <span className="text-[11px] font-mono text-[var(--muted)]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--card)] overflow-hidden border border-[var(--border)]">
                    <div 
                      className="h-full bg-[var(--accent)] rounded-full transition-all duration-500" 
                      style={{ width: `${pct * 2}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pillar 2: Tempo Range */}
        <div className="space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] block font-bold">
            Tempo Range (BPM)
          </span>
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text)]">
              <span>{tempoRange[0]} BPM</span>
              <span className="text-[var(--accent)] font-mono text-[10px] uppercase font-bold">Sweet Spot</span>
              <span>{tempoRange[1]} BPM</span>
            </div>
            
            {/* Visual BPM Bar */}
            <div className="relative h-2 w-full rounded-full bg-[var(--surface)] border border-[var(--border)] overflow-hidden">
              <div 
                className="absolute top-0 bottom-0 bg-[var(--accent)] rounded-full"
                style={{ 
                  left: `${((tempoRange[0] - 60) / 120) * 100}%`,
                  right: `${100 - ((tempoRange[1] - 60) / 120) * 100}%`
                }}
              />
            </div>
            <p className="text-[10px] text-[var(--muted)] leading-relaxed">
              Most comfortable in mid-tempo grooves, downtempo alaaps, and moderate jhala tempos.
            </p>
          </div>
        </div>

        {/* Pillar 3: Sonic Palette & Vocal Range */}
        <div className="space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] block font-bold">
            Sonic Palette & Range
          </span>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {instruments.map((inst, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--text)] font-medium">
                  {inst}
                </span>
              ))}
            </div>

            <div className="pt-2 text-xs text-[var(--muted)]">
              <span className="text-[10px] font-mono uppercase text-[var(--muted)] block">Vocal / Instrument Span:</span>
              <span className="font-mono text-xs text-[var(--text)] font-semibold">{vocalRange}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
