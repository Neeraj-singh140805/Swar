import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Activity, 
  Music2, 
  Sliders, 
  Sparkles,
  Radio,
  Layers,
  ChevronRight,
  HelpCircle,
  Clock,
  Compass,
  Mic
} from 'lucide-react';
import { TaalDefinition } from '../../../../shared/types';
import { useAuth } from '../../context/AuthContext';
import { RecordATakeModal } from '../../components/audio/RecordATakeModal';
import { FindYourSaModal } from '../../components/audio/FindYourSaModal';

// Scale Pitch reference for Sa (Octave 3 base frequencies in Hz)
export interface SaPitch {
  note: string;
  label: string;
  freq: number;
}

export const SA_PITCHES: SaPitch[] = [
  { note: 'A', label: 'A (Safed 6)', freq: 110.00 },
  { note: 'A#', label: 'A# / Bb (Kali 5)', freq: 116.54 },
  { note: 'B', label: 'B (Safed 7)', freq: 123.47 },
  { note: 'C', label: 'C (Safed 1)', freq: 130.81 },
  { note: 'C#', label: 'C# (Kali 1) - Standard Male', freq: 138.59 },
  { note: 'D', label: 'D (Safed 2)', freq: 146.83 },
  { note: 'D#', label: 'D# / Eb (Kali 2)', freq: 155.56 },
  { note: 'E', label: 'E (Safed 3)', freq: 164.81 },
  { note: 'F', label: 'F (Safed 4)', freq: 174.61 },
  { note: 'F#', label: 'F# (Kali 3)', freq: 185.00 },
  { note: 'G', label: 'G (Safed 5) - Standard Female', freq: 196.00 },
  { note: 'G#', label: 'G# (Kali 4)', freq: 207.65 },
];

export type TuningFirstString = 'Pa' | 'Ma' | 'Ni';

// Built-in Indian classical taals
export const TAAL_DEFINITIONS: Record<string, TaalDefinition> = {
  teentaal: {
    id: 'teentaal',
    name: 'Teentaal',
    devanagari: 'तीनताल',
    matras: 16,
    vibhaags: [4, 4, 4, 4],
    sam: 1,
    taalis: [5, 13],
    khaalis: [9],
    bols: [
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Tin', 'Tin', 'Ta',
      'Ta', 'Dhin', 'Dhin', 'Dha'
    ]
  },
  jhaptaal: {
    id: 'jhaptaal',
    name: 'Jhaptaal',
    devanagari: 'झपताल',
    matras: 10,
    vibhaags: [2, 3, 2, 3],
    sam: 1,
    taalis: [3, 8],
    khaalis: [6],
    bols: [
      'Dhi', 'Na',
      'Dhi', 'Dhi', 'Na',
      'Ti', 'Na',
      'Dhi', 'Dhi', 'Na'
    ]
  },
  keherwa: {
    id: 'keherwa',
    name: 'Keherwa',
    devanagari: 'कहरवा',
    matras: 8,
    vibhaags: [4, 4],
    sam: 1,
    taalis: [],
    khaalis: [5],
    bols: [
      'Dha', 'Ge', 'Na', 'Ti',
      'Na', 'Ka', 'Dhi', 'Na'
    ]
  },
  rupak: {
    id: 'rupak',
    name: 'Rupak',
    devanagari: 'रूपक',
    matras: 7,
    vibhaags: [3, 2, 2],
    sam: 1, // Rupak starts with Khaali at 1
    taalis: [4, 6],
    khaalis: [1],
    bols: [
      'Tin', 'Tin', 'Na',
      'Dhi', 'Na',
      'Dhi', 'Na'
    ]
  },
  dadra: {
    id: 'dadra',
    name: 'Dadra',
    devanagari: 'दादरा',
    matras: 6,
    vibhaags: [3, 3],
    sam: 1,
    taalis: [],
    khaalis: [4],
    bols: [
      'Dha', 'Dhi', 'Na',
      'Dha', 'Tu', 'Na'
    ]
  },
  ektaal: {
    id: 'ektaal',
    name: 'Ektaal',
    devanagari: 'एकताल',
    matras: 12,
    vibhaags: [2, 2, 2, 2, 2, 2],
    sam: 1,
    taalis: [5, 9, 11],
    khaalis: [3, 7],
    bols: [
      'Dhin', 'Dhin',
      'DhaGe', 'Tirakita',
      'Tu', 'Na',
      'Kat', 'Ta',
      'DhaGe', 'Tirakita',
      'Dhi', 'Na'
    ]
  }
};

// Swara intervals relative to Sa
const SWARA_INTERVALS = [
  { name: 'Komal Re', symbol: 're', dev: 'रे॒', ratio: 16 / 15 },
  { name: 'Shuddha Re', symbol: 'Re', dev: 'रे', ratio: 9 / 8 },
  { name: 'Komal Ga', symbol: 'ga', dev: 'ग॒', ratio: 6 / 5 },
  { name: 'Shuddha Ga', symbol: 'Ga', dev: 'ग', ratio: 5 / 4 },
  { name: 'Komal/Teevra Ma', symbol: 'ma', dev: 'म', ratio: 4 / 3 },
  { name: 'Teevra Ma', symbol: 'Ma\'', dev: 'म॑', ratio: 45 / 32 },
  { name: 'Pancham', symbol: 'Pa', dev: 'प', ratio: 3 / 2 },
  { name: 'Komal Dha', symbol: 'dha', dev: 'ध॒', ratio: 8 / 5 },
  { name: 'Shuddha Dha', symbol: 'Dha', dev: 'ध', ratio: 5 / 3 },
  { name: 'Komal Ni', symbol: 'ni', dev: 'नि॒', ratio: 9 / 5 },
  { name: 'Shuddha Ni', symbol: 'Ni', dev: 'नि', ratio: 15 / 8 },
  { name: 'Taar Sa', symbol: 'Sȧ', dev: 'सां', ratio: 2.0 },
];

export const RiyazRoomPage: React.FC = () => {
  const { profile } = useAuth();
  const [selectedSa, setSelectedSa] = useState<SaPitch>(() => {
    if (profile?.rootSa) {
      const match = SA_PITCHES.find(p => p.note === profile.rootSa);
      if (match) return match;
    }
    return SA_PITCHES[4]; // C# default
  });
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isFindSaOpen, setIsFindSaOpen] = useState(false);
  const [activeSwaraSymbol, setActiveSwaraSymbol] = useState<string>('Sa');
  const [tuningFirstString, setTuningFirstString] = useState<TuningFirstString>('Pa');
  const [tanpuraRunning, setTanpuraRunning] = useState(false);
  const [tanpuraSpeed, setTanpuraSpeed] = useState(2.8); // seconds per 4-string cycle
  const [tanpuraVolume, setTanpuraVolume] = useState(0.8);
  const [activeStringIndex, setActiveStringIndex] = useState<number | null>(null);

  // --- Taal / Metronome State ---
  const [selectedTaalKey, setSelectedTaalKey] = useState<string>('teentaal');
  const [bpm, setBpm] = useState(80);
  const [isMetronomeRunning, setIsMetronomeRunning] = useState(false);
  const [isMetronomeSoundOn, setIsMetronomeSoundOn] = useState(true);
  const [currentMatra, setCurrentMatra] = useState(1);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [metronomeVolume, setMetronomeVolume] = useState(0.7);

  // Audio Context Ref
  const audioCtxRef = useRef<AudioContext | null>(null);
  const tanpuraTimerRef = useRef<any>(null);
  const metronomeTimerRef = useRef<any>(null);

  const currentTaal = TAAL_DEFINITIONS[selectedTaalKey] || TAAL_DEFINITIONS.teentaal;

  // Initialize Web Audio Context on user gesture
  const getOrCreateAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtxRef.current = new AudioCtxClass();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  // --- Pluck Tanpura String Synthesizer ---
  // String indices: 0 = First string (Pa/Ma/Ni), 1 = Jodi 1 (Sa upper), 2 = Jodi 2 (Sa upper), 3 = Kharaj (Lower Sa)
  const pluckTanpuraString = useCallback((stringIndex: number) => {
    const ctx = getOrCreateAudioCtx();
    if (!ctx) return;

    setActiveStringIndex(stringIndex);
    setTimeout(() => {
      setActiveStringIndex((prev) => (prev === stringIndex ? null : prev));
    }, 450);

    const baseFreq = selectedSa.freq;
    let freq = baseFreq;

    if (stringIndex === 0) {
      // First string
      if (tuningFirstString === 'Pa') freq = baseFreq * 1.5;
      else if (tuningFirstString === 'Ma') freq = baseFreq * (4 / 3);
      else if (tuningFirstString === 'Ni') freq = baseFreq * (15 / 8 * 0.5); // Mandra Ni
    } else if (stringIndex === 1 || stringIndex === 2) {
      // Jodi strings (Middle Sa)
      freq = baseFreq;
    } else if (stringIndex === 3) {
      // Kharaj (Mandra Sa, lower octave)
      freq = baseFreq * 0.5;
    }

    const now = ctx.currentTime;
    const duration = tanpuraSpeed * 1.6;

    // Harmonic Richness (Javari simulation): fundamental + overtones
    const harmonics = [1, 2, 3, 4, 5, 6];
    const amplitudes = [1.0, 0.75, 0.5, 0.35, 0.2, 0.1];

    harmonics.forEach((harmonic, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Gentle random detune for string warmth
      const detuneCents = (Math.random() - 0.5) * 4;
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * harmonic, now);
      osc.detune.setValueAtTime(detuneCents, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + duration);

      const amp = amplitudes[idx] * tanpuraVolume * 0.18;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(amp, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }, [getOrCreateAudioCtx, selectedSa.freq, tuningFirstString, tanpuraSpeed, tanpuraVolume]);

  // --- Tanpura Cycling Loop ---
  useEffect(() => {
    if (!tanpuraRunning) {
      if (tanpuraTimerRef.current) clearInterval(tanpuraTimerRef.current);
      setActiveStringIndex(null);
      return;
    }

    let currentStr = 0;
    const stringSequence = [0, 1, 2, 3];
    const stepInterval = (tanpuraSpeed * 1000) / 4;

    // Initial pluck
    pluckTanpuraString(stringSequence[0]);
    currentStr = 1;

    tanpuraTimerRef.current = setInterval(() => {
      pluckTanpuraString(stringSequence[currentStr]);
      currentStr = (currentStr + 1) % 4;
    }, stepInterval);

    return () => {
      if (tanpuraTimerRef.current) clearInterval(tanpuraTimerRef.current);
    };
  }, [tanpuraRunning, tanpuraSpeed, pluckTanpuraString]);

  // --- Metronome Audio Click Synthesizer (Realistic Indian Classical Tabla Bols) ---
  const playMetronomeTick = useCallback((matra: number) => {
    if (!isMetronomeSoundOn) return;
    const ctx = getOrCreateAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const isSam = matra === currentTaal.sam;
    const isKhaali = currentTaal.khaalis.includes(matra);
    const isTaali = currentTaal.taalis.includes(matra);
    const currentBol = currentTaal.bols[matra - 1] || 'Dha';

    // 1. Dayan (Treble metallic skin ring)
    const dayaOsc = ctx.createOscillator();
    const dayaGain = ctx.createGain();
    const dayaFilter = ctx.createBiquadFilter();

    dayaFilter.type = 'bandpass';
    dayaFilter.frequency.setValueAtTime(isSam ? 880 : (isTaali ? 740 : (isKhaali ? 520 : 660)), now);
    dayaFilter.Q.setValueAtTime(10, now);

    dayaOsc.type = 'triangle';
    dayaOsc.frequency.setValueAtTime(isSam ? 440 : (isTaali ? 370 : 330), now);

    const dayaVol = (isSam ? 0.45 : isTaali ? 0.35 : 0.25) * metronomeVolume;
    dayaGain.gain.setValueAtTime(dayaVol, now);
    dayaGain.gain.exponentialRampToValueAtTime(0.0001, now + (isSam ? 0.22 : 0.12));

    dayaOsc.connect(dayaFilter);
    dayaFilter.connect(dayaGain);
    dayaGain.connect(ctx.destination);

    dayaOsc.start(now);
    dayaOsc.stop(now + (isSam ? 0.25 : 0.15));

    // 2. Bayan (Acoustic bass drop on Sam & Taali: Dha, Dhin, Ge)
    const hasBass = isSam || isTaali || currentBol.toLowerCase().includes('dh') || currentBol.toLowerCase().includes('ge');
    if (hasBass && !isKhaali) {
      const bayanOsc = ctx.createOscillator();
      const bayanGain = ctx.createGain();

      bayanOsc.type = 'sine';
      bayanOsc.frequency.setValueAtTime(95, now);
      bayanOsc.frequency.exponentialRampToValueAtTime(45, now + 0.18);

      const bayanVol = (isSam ? 0.55 : 0.4) * metronomeVolume;
      bayanGain.gain.setValueAtTime(bayanVol, now);
      bayanGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      bayanOsc.connect(bayanGain);
      bayanGain.connect(ctx.destination);

      bayanOsc.start(now);
      bayanOsc.stop(now + 0.25);
    }
  }, [getOrCreateAudioCtx, isMetronomeSoundOn, currentTaal, metronomeVolume]);

  // --- Metronome Loop ---
  useEffect(() => {
    if (!isMetronomeRunning) {
      if (metronomeTimerRef.current) clearInterval(metronomeTimerRef.current);
      return;
    }

    const intervalMs = (60 / bpm) * 1000;
    playMetronomeTick(currentMatra);

    metronomeTimerRef.current = setInterval(() => {
      setCurrentMatra((prev) => {
        const next = prev >= currentTaal.matras ? 1 : prev + 1;
        playMetronomeTick(next);
        return next;
      });
    }, intervalMs);

    return () => {
      if (metronomeTimerRef.current) clearInterval(metronomeTimerRef.current);
    };
  }, [isMetronomeRunning, bpm, currentTaal.matras, playMetronomeTick]);

  // Reset matra when changing taal
  const handleSelectTaal = (key: string) => {
    setSelectedTaalKey(key);
    setCurrentMatra(1);
  };

  // --- Tap Tempo Calculator ---
  const handleTapTempo = () => {
    const now = Date.now();
    const newTaps = [...tapTimes, now].filter((t) => now - t < 3000); // Keep taps in last 3s

    if (newTaps.length > 1) {
      const intervals = [];
      for (let i = 1; i < newTaps.length; i++) {
        intervals.push(newTaps[i] - newTaps[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const calculatedBpm = Math.round(60000 / avgInterval);
      if (calculatedBpm >= 30 && calculatedBpm <= 280) {
        setBpm(calculatedBpm);
      }
    }
    setTapTimes(newTaps);
  };

  // --- Swara Pitch Audition ---
  const playSwaraTone = (ratio: number, symbol: string) => {
    setActiveSwaraSymbol(symbol);
    const ctx = getOrCreateAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(selectedSa.freq * ratio, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 1.3);
  };

  // Determine current matra details
  const isCurrentSam = currentMatra === currentTaal.sam;
  const isCurrentKhaali = currentTaal.khaalis.includes(currentMatra);
  const isCurrentTaali = currentTaal.taalis.includes(currentMatra);
  const currentBol = currentTaal.bols[currentMatra - 1] || 'Dha';

  // Find vibhaag partition indices
  let accumulated = 0;
  const vibhaagBoundaries: number[] = [];
  currentTaal.vibhaags.forEach((count) => {
    accumulated += count;
    vibhaagBoundaries.push(accumulated);
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 selection:bg-[var(--accent)] selection:text-black">
      {/* Page Header */}
      <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-12 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30">
                <Music2 className="w-3.5 h-3.5" /> Riyaz & Sur Abhyas
              </span>
              <span className="text-xs text-[var(--muted)]">Web Audio Acoustic Synthesis</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--text)]">
              Riyaz Room
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--muted)] max-w-xl">
              Immerse yourself in acoustic practice with a real-time Tanpura drone, dynamic metronome, and classical Taal cycle visualizer.
            </p>
          </div>

          {/* Quick Master Controls */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                getOrCreateAudioCtx();
                setTanpuraRunning(!tanpuraRunning);
              }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md ${
                tanpuraRunning
                  ? 'bg-[var(--accent)] text-black hover:opacity-90 shadow-[var(--accent)]/20'
                  : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)]'
              }`}
            >
              {tanpuraRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              {tanpuraRunning ? 'Stop Tanpura' : 'Start Tanpura Drone'}
            </button>

            <button
              onClick={() => {
                getOrCreateAudioCtx();
                setIsMetronomeRunning(!isMetronomeRunning);
              }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all border ${
                isMetronomeRunning
                  ? 'bg-[var(--blue)] text-white border-[var(--blue)] shadow-[var(--blue)]/20'
                  : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--blue)]'
              }`}
            >
              {isMetronomeRunning ? <Pause className="w-4 h-4 fill-current" /> : <Clock className="w-4 h-4" />}
              {isMetronomeRunning ? 'Pause Taal' : 'Start Taal Metronome'}
            </button>

            <button
              onClick={() => setIsRecordModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all bg-rose-500 hover:bg-rose-600 text-white shadow-md active:scale-95 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Record a Take</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* TOP ROW: Tanpura Controls & Taal Visualizer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* TANPURA CONSOLE (5 cols) */}
          <div className="lg:col-span-5 bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 flex items-center justify-center text-[var(--accent)]">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-medium text-[var(--text)]">Tanpura Drone</h3>
                  <p className="text-xs text-[var(--muted)]">4-string harmonic drone</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${tanpuraRunning ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
                <span className="text-xs text-[var(--muted)]">{tanpuraRunning ? 'Active' : 'Silent'}</span>
              </div>
            </div>

            {/* Root Pitch (Sa) Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Select Sa (Root Pitch)
                </label>
                <button
                  type="button"
                  onClick={() => setIsFindSaOpen(true)}
                  className="text-[11px] text-[var(--accent)] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Sparkles size={11} />
                  <span>Find Your Sa (Mic)</span>
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {SA_PITCHES.map((pitch) => (
                  <button
                    key={pitch.note}
                    onClick={() => {
                      setSelectedSa(pitch);
                      getOrCreateAudioCtx();
                    }}
                    className={`px-2.5 py-2 rounded-xl text-xs font-medium transition-all text-center border cursor-pointer ${
                      selectedSa.note === pitch.note
                        ? 'bg-[#F0EADF] text-[#171614] font-bold border-[#F0EADF]'
                        : 'bg-swar-surface text-swar-muted border-swar-border hover:border-swar-brass/50 hover:text-swar-text'
                    }`}
                  >
                    <div className="font-mono font-bold">{pitch.note}</div>
                    <div className="text-[10px] opacity-80 truncate">{pitch.freq.toFixed(1)} Hz</div>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[var(--muted)] mt-2">
                Current: <span className="text-[var(--text)] font-medium">{selectedSa.label}</span>
              </p>
            </div>

            {/* First String Tuning (Pa / Ma / Ni) */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2 block">
                First String Tuning
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'Pa', name: 'Pa (Pancham)', desc: 'Standard (Yaman, Bhairav)' },
                  { key: 'Ma', name: 'Ma (Madhyam)', desc: 'No Pa (Malkauns, Bageshri)' },
                  { key: 'Ni', name: 'Ni (Nishad)', desc: 'Teevra (Marwa, Puriya)' },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setTuningFirstString(item.key as TuningFirstString)}
                    className={`p-3 rounded-xl text-left border transition-all ${
                      tuningFirstString === item.key
                        ? 'bg-[var(--surface-2)] border-[var(--accent)] text-[var(--text)] shadow-sm'
                        : 'bg-[var(--bg-2)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--muted)]'
                    }`}
                  >
                    <div className="font-medium text-xs text-[var(--text)]">{item.name}</div>
                    <div className="text-[10px] text-[var(--muted)] mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Interactive Strings Visualizer */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Strings (Tap to Pluck)
                </span>
                <span className="text-[11px] text-[var(--muted)]">Cycle: {tanpuraSpeed.toFixed(1)}s</span>
              </div>
              
              <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-[var(--border)] grid grid-cols-4 gap-3 text-center">
                {[
                  { index: 0, label: tuningFirstString, title: '1st (Tuning)' },
                  { index: 1, label: 'Sa', title: '2nd (Jodi)' },
                  { index: 2, label: 'Sa', title: '3rd (Jodi)' },
                  { index: 3, label: 'Sạ', title: '4th (Kharaj)' },
                ].map((str) => {
                  const isActive = activeStringIndex === str.index;
                  return (
                    <button
                      key={str.index}
                      onClick={() => pluckTanpuraString(str.index)}
                      className={`relative flex flex-col items-center justify-center p-3 rounded-xl border transition-all group ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent)]/15 scale-105 shadow-md shadow-[var(--accent)]/20'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50'
                      }`}
                    >
                      <div className="h-16 w-1 rounded-full relative my-1 overflow-hidden bg-zinc-700/60 flex items-center justify-center">
                        <motion.div
                          animate={isActive ? { x: [-2, 2, -1, 1, 0] } : { x: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`w-full h-full rounded-full ${
                            isActive ? 'bg-[var(--accent)]' : 'bg-zinc-400 group-hover:bg-[var(--text)]'
                          }`}
                        />
                      </div>
                      <span className="font-serif font-bold text-sm text-[var(--text)]">{str.label}</span>
                      <span className="text-[10px] text-[var(--muted)]">{str.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders: Pluck Speed & Volume */}
            <div className="space-y-4 pt-2 border-t border-[var(--border)]">
              <div>
                <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Cycle Speed</span>
                  <span>{tanpuraSpeed.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min="1.5"
                  max="5.0"
                  step="0.1"
                  value={tanpuraSpeed}
                  onChange={(e) => setTanpuraSpeed(parseFloat(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Drone Volume</span>
                  <span>{Math.round(tanpuraVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={tanpuraVolume}
                  onChange={(e) => setTanpuraVolume(parseFloat(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* TAAL CYCLE VISUALIZER (7 cols) */}
          <div className="lg:col-span-7 bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm flex flex-col justify-between space-y-6">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[var(--blue)]/15 flex items-center justify-center text-[var(--blue)]">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-medium text-[var(--text)]">Taal Cycle Visualizer</h3>
                    <p className="text-xs text-[var(--muted)]">Rhythm meter with Sam, Taali & Khaali</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsMetronomeSoundOn(!isMetronomeSoundOn)}
                    className="p-2 rounded-lg bg-[var(--bg-2)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] transition-colors"
                    title={isMetronomeSoundOn ? 'Mute Tick' : 'Unmute Tick'}
                  >
                    {isMetronomeSoundOn ? <Volume2 className="w-4 h-4 text-[var(--accent)]" /> : <VolumeX className="w-4 h-4 text-[var(--muted)]" />}
                  </button>
                </div>
              </div>

              {/* Taal Selector Tabs */}
              <div className="flex flex-wrap gap-2 mt-4">
                {Object.keys(TAAL_DEFINITIONS).map((key) => {
                  const t = TAAL_DEFINITIONS[key];
                  const isSelected = selectedTaalKey === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleSelectTaal(key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all border ${
                        isSelected
                          ? 'bg-[var(--surface-2)] text-[var(--accent)] border-[var(--accent)] shadow-sm'
                          : 'bg-[var(--bg-2)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                      }`}
                    >
                      <span className="font-semibold">{t.name}</span>{' '}
                      <span className="opacity-70">({t.matras} Matras)</span>
                    </button>
                  );
                })}
              </div>

              {/* Central Beat Hero Display */}
              <div className="my-8 flex flex-col items-center justify-center text-center p-6 bg-[var(--bg-2)] rounded-2xl border border-[var(--border)] relative overflow-hidden">
                {/* Visual pulse glow on Sam */}
                {isCurrentSam && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0.7 }}
                    animate={{ scale: 1.4, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 bg-[var(--accent)]/20 rounded-2xl pointer-events-none"
                  />
                )}

                <div className="text-xs font-mono uppercase tracking-widest text-[var(--muted)] mb-1">
                  Matra {currentMatra} of {currentTaal.matras} •{' '}
                  {isCurrentSam ? (
                    <span className="text-[var(--accent)] font-bold">SAM (X)</span>
                  ) : isCurrentTaali ? (
                    <span className="text-[var(--ice)] font-semibold">TAALI</span>
                  ) : isCurrentKhaali ? (
                    <span className="text-[#9E5B68] font-semibold">KHAALI (0)</span>
                  ) : (
                    <span>BEAT</span>
                  )}
                </div>

                {/* Big Bol Name */}
                <motion.div
                  key={`${selectedTaalKey}-${currentMatra}`}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.15 }}
                  className="font-serif text-5xl sm:text-6xl font-bold my-2"
                  style={{
                    color: isCurrentSam ? 'var(--accent)' : isCurrentTaali ? '#F0EADF' : isCurrentKhaali ? '#9E5B68' : 'var(--text)'
                  }}
                >
                  {currentBol}
                </motion.div>

                <div className="text-sm text-[var(--muted)] font-serif italic">
                  {currentTaal.devanagari} ({currentTaal.name})
                </div>
              </div>

              {/* Linear Matra Grid with Vibhaag Partitions */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2 block">
                  Matra Cycle Track
                </label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {currentTaal.bols.map((bol, idx) => {
                    const matraNum = idx + 1;
                    const isActive = currentMatra === matraNum;
                    const isSam = matraNum === currentTaal.sam;
                    const isKhaali = currentTaal.khaalis.includes(matraNum);
                    const isTaali = currentTaal.taalis.includes(matraNum);
                    const isVibhaagEnd = vibhaagBoundaries.includes(matraNum) && matraNum !== currentTaal.matras;

                    return (
                      <React.Fragment key={matraNum}>
                        <button
                          onClick={() => setCurrentMatra(matraNum)}
                          className={`relative flex flex-col items-center justify-between p-2 rounded-xl text-center border min-w-[50px] flex-1 transition-all ${
                            isActive
                              ? isSam
                                ? 'bg-[var(--accent)] text-black border-[var(--accent)] font-bold scale-105 shadow-md shadow-[var(--accent)]/20'
                                : 'bg-[var(--blue)] text-white border-[var(--blue)] font-bold scale-105 shadow-md shadow-[var(--blue)]/20'
                              : 'bg-[var(--bg-2)] border-[var(--border)] text-[var(--text)] hover:border-[var(--muted)]'
                          }`}
                        >
                          <span className="text-[10px] opacity-75 font-mono">
                            {matraNum}
                            {isSam && ' (X)'}
                            {isKhaali && ' (0)'}
                          </span>
                          <span className="text-xs font-medium my-0.5 truncate">{bol}</span>
                          <span className="w-1.5 h-1.5 rounded-full mt-0.5" style={{
                            backgroundColor: isSam ? '#F2A33A' : isTaali ? '#8FB8FF' : isKhaali ? '#C084FC' : 'transparent'
                          }} />
                        </button>

                        {/* Vibhaag separator bar */}
                        {isVibhaagEnd && (
                          <div className="w-[1px] bg-[var(--border)] self-stretch mx-0.5 my-1" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tempo Metronome Controls */}
            <div className="pt-4 border-t border-[var(--border)] space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* BPM & Speed Category */}
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="bg-[var(--bg-2)] px-4 py-2 rounded-xl border border-[var(--border)] text-center min-w-[90px]">
                    <div className="font-mono text-2xl font-bold text-[var(--accent)]">{bpm}</div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">BPM</div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[var(--text)]">
                      {bpm < 70 ? 'Vilambit Laya (Slow)' : bpm <= 130 ? 'Madhya Laya (Medium)' : bpm <= 200 ? 'Drut Laya (Fast)' : 'Ati-Drut (Very Fast)'}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">Tempo cadence</div>
                  </div>
                </div>

                {/* Slider */}
                <div className="flex-1 w-full px-2">
                  <input
                    type="range"
                    min="30"
                    max="260"
                    value={bpm}
                    onChange={(e) => setBpm(parseInt(e.target.value, 10))}
                    className="w-full accent-[var(--blue)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[var(--muted)] mt-1">
                    <span>30 (Vilambit)</span>
                    <span>80 (Madhya)</span>
                    <span>160 (Drut)</span>
                    <span>260</span>
                  </div>
                </div>

                {/* Tap Tempo Button */}
                <button
                  onClick={handleTapTempo}
                  className="px-4 py-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--border)] text-[var(--text)] border border-[var(--border)] text-xs font-semibold tracking-wider uppercase transition-all shadow-sm active:scale-95 shrink-0"
                >
                  Tap Tempo
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: Swara Reference Tuner / Sargam Keyboard */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="font-serif text-base font-medium text-[var(--text)]">
                Sur Tuner & Sargam Reference (Relative to {selectedSa.note})
              </h3>
            </div>
            <span className="text-xs text-[var(--muted)]">Audition individual notes to tune your voice or instrument</span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
            {/* Sa */}
            <button
              onClick={() => playSwaraTone(1.0, 'Sa')}
              className={`p-3 rounded-xl border text-center transition-all group ${
                activeSwaraSymbol === 'Sa'
                  ? 'bg-[var(--accent)] text-slate-950 border-2 border-[var(--accent)] font-bold shadow-md shadow-[var(--accent)]/30 scale-105'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]'
              }`}
            >
              <div className={`font-serif font-bold text-lg ${activeSwaraSymbol === 'Sa' ? 'text-slate-950' : 'text-[var(--accent)]'}`}>सा</div>
              <div className={`text-xs font-semibold ${activeSwaraSymbol === 'Sa' ? 'text-slate-950' : 'text-[var(--text)]'}`}>Sa</div>
              <div className={`text-[10px] ${activeSwaraSymbol === 'Sa' ? 'text-slate-900 font-medium' : 'text-[var(--muted)]'}`}>Shuddha</div>
            </button>

            {/* 11 Other Swaras */}
            {SWARA_INTERVALS.map((swara) => {
              const isSelected = activeSwaraSymbol === swara.symbol;
              return (
                <button
                  key={swara.symbol}
                  onClick={() => playSwaraTone(swara.ratio, swara.symbol)}
                  className={`p-3 rounded-xl border text-center transition-all group ${
                    isSelected
                      ? 'bg-[var(--accent)] text-slate-950 border-2 border-[var(--accent)] font-bold shadow-md shadow-[var(--accent)]/30 scale-105'
                      : 'bg-[var(--bg-2)] border-[var(--border)] text-center hover:border-[var(--accent)]/60 hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <div className={`font-serif font-bold text-lg ${isSelected ? 'text-slate-950' : 'text-[var(--text)] group-hover:text-[var(--accent)]'}`}>
                    {swara.dev}
                  </div>
                  <div className={`text-xs font-semibold ${isSelected ? 'text-slate-950' : 'text-[var(--muted)] group-hover:text-[var(--text)]'}`}>
                    {swara.symbol}
                  </div>
                  <div className={`text-[9px] truncate ${isSelected ? 'text-slate-900 font-medium' : 'text-[var(--muted)]'}`}>
                    {swara.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {/* Record a Take Modal */}
      <RecordATakeModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        targetContext="riyaz"
      />

      {/* Find Your Sa Modal */}
      <FindYourSaModal
        isOpen={isFindSaOpen}
        onClose={() => setIsFindSaOpen(false)}
        onSaved={(sa) => {
          const match = SA_PITCHES.find(p => p.note === sa);
          if (match) setSelectedSa(match);
        }}
      />
    </div>
  );
};
export default RiyazRoomPage;