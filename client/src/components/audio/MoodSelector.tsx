import React, { useState, useRef, useEffect } from 'react';
import { SWAR_CONFIG } from '../../config/swarConfig';
import { useAudioEngine } from '../../context/AudioContext';
import { Sun, Moon, CloudRain, Flame, ChevronDown } from 'lucide-react';

export const MoodSelector: React.FC = () => {
  const { currentMoodId, setMood } = useAudioEngine();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const moodIcons: Record<string, React.ElementType> = {
    morning: Sun,
    midnight: Moon,
    monsoon: CloudRain,
    festival: Flame
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentMood = SWAR_CONFIG.audio.moods.find((m) => m.id === currentMoodId) || SWAR_CONFIG.audio.moods[0];

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-swar-card/90 backdrop-blur-md border border-swar-border hover:border-swar-marigold text-xs font-semibold text-swar-text transition-all shadow-xs cursor-pointer select-none"
        title="Set the ambient raga mood"
        aria-expanded={open}
      >
        <span
          style={{ backgroundColor: currentMood.turntableAccent }}
          className="w-2 h-2 rounded-full shadow-xs shrink-0"
        />
        <span>Set the mood: <span className="text-swar-marigold font-bold">{currentMood.name}</span></span>
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? 'rotate-180 text-swar-marigold' : 'text-swar-muted'}`} />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-swar-card border border-swar-border shadow-2xl p-2 z-50 space-y-1">
          {SWAR_CONFIG.audio.moods.map((m) => {
            const isActive = currentMoodId === m.id;
            const Icon = moodIcons[m.id] || Sun;
            return (
              <button
                key={m.id}
                onClick={() => {
                  setMood(m.id);
                  setOpen(false);
                }}
                className={`w-full p-2.5 rounded-xl text-left transition-all flex items-center justify-between cursor-pointer ${
                  isActive
                    ? 'bg-swar-surface text-swar-text font-bold border border-swar-marigold/40'
                    : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    style={{ backgroundColor: m.turntableAccent }}
                    className="w-2 h-2 rounded-full shrink-0"
                  />
                  <div>
                    <div className="text-xs font-medium text-swar-text">{m.name}</div>
                    <div className="text-[10px] text-swar-muted">{m.desc}</div>
                  </div>
                </div>
                <Icon size={14} className={isActive ? 'text-swar-marigold' : 'text-swar-muted'} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
