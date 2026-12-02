import React from 'react';
import { Activity, Disc, Info, Tag, Waves } from 'lucide-react';
import { AudioAnalysisCard } from '../types';

interface SetuAudioCardProps {
  analysis: AudioAnalysisCard;
}

export const SetuAudioCard: React.FC<SetuAudioCardProps> = ({ analysis }) => {
  if (!analysis || !analysis.success) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-3 my-2 text-red-800 text-xs">
        {analysis?.error || 'Audio analysis failed.'}
      </div>
    );
  }

  const { filename, analyzedDurationSeconds, bpm, key, acousticProfile, moodTags, disclaimer } = analysis;

  return (
    <div className="bg-[#292723] border border-[#F0EADF]/12 rounded-xl p-4 text-[#F0EADF] my-2 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-[#F0EADF]/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#713D48]/30 flex items-center justify-center text-[#B18A50]">
            <Waves className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-serif font-bold text-sm text-[#F0EADF] truncate max-w-[220px]">
              {filename || 'Audio Stem Analysis'}
            </h4>
            <p className="text-[11px] text-[#8C8981]">
              Acoustic Engine • Analyzed window: {analyzedDurationSeconds || 60}s
            </p>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#171614] text-[#B18A50] border border-[#B18A50]/35">
          WAV / MP3
        </span>
      </div>

      {/* Main Metrics: BPM & Key */}
      <div className="grid grid-cols-2 gap-2.5 my-3">
        {/* BPM Box */}
        <div className="bg-[#171614] border border-[#F0EADF]/10 rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[#8C8981] text-xs mb-1">
            <Activity className="w-3.5 h-3.5 text-[#B18A50]" />
            <span className="font-medium">Estimated BPM</span>
          </div>
          <div className="font-serif text-2xl font-bold text-[#F0EADF]">
            {bpm?.estimated ?? '—'}
          </div>
          {bpm?.candidateAlternatives && bpm.candidateAlternatives.length > 1 && (
            <div className="text-[10px] text-[#8C8981] mt-1">
              Candidates: {bpm.candidateAlternatives.join(', ')} BPM
            </div>
          )}
        </div>

        {/* Musical Key Box */}
        <div className="bg-[#171614] border border-[#F0EADF]/10 rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[#8C8981] text-xs mb-1">
            <Disc className="w-3.5 h-3.5 text-[#B18A50]" />
            <span className="font-medium">Estimated Key</span>
          </div>
          <div className="font-serif text-2xl font-bold text-[#B18A50]">
            {key?.estimated ?? '—'}
          </div>
          {key?.alternative && (
            <div className="text-[10px] text-swar-muted mt-1 truncate" title={`Alternative: ${key.alternative}`}>
              Alt: {key.alternative}
            </div>
          )}
        </div>
      </div>

      {/* Acoustic Timbre & Dynamics */}
      {acousticProfile && (
        <div className="space-y-1.5 text-xs bg-black/40 p-2.5 rounded-xl border border-white/[0.08] my-2">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-swar-muted">Dynamic Energy:</span>
            <span className="font-medium text-white">{acousticProfile.energy}</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-swar-muted">Tonal Timbre:</span>
            <span className="font-medium text-white">{acousticProfile.timbre}</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-swar-muted">Spectral Centroid:</span>
            <span className="font-mono text-swar-muted">{acousticProfile.spectralCentroidHz} Hz</span>
          </div>
        </div>
      )}

      {/* Mood Tags */}
      {moodTags && moodTags.length > 0 && (
        <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
          <Tag className="w-3 h-3 text-swar-muted shrink-0" />
          {moodTags.map((tag, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[10px] text-slate-300 font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Scientific Uncertainty Disclaimer */}
      {disclaimer && (
        <div className="mt-3 pt-2 border-t border-white/[0.08] flex items-start gap-1.5 text-[10px] text-swar-muted leading-relaxed">
          <Info className="w-3 h-3 text-swar-muted shrink-0 mt-0.5" />
          <span>{disclaimer}</span>
        </div>
      )}
    </div>
  );
};
