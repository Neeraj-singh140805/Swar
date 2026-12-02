import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Upload, 
  Mic, 
  Music, 
  Radio, 
  Sliders, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Disc3, 
  Sparkles,
  Layers
} from 'lucide-react';
import { useAudioEngine } from '../../context/AudioContext';
import { api, tokenStorage } from '../../lib/api';
import { CollaborationRequest } from '../../../../shared/types';

interface TrackLane {
  id: string;
  name: string;
  color: string;
  accentBg: string;
  icon: React.ElementType;
  isMuted: boolean;
  isSolo: boolean;
  gain: number;
  freqMultiplier: number;
  clips: { id: string; startPercent: number; widthPercent: number; name: string }[];
}

const TOTAL_DURATION_SEC = 32.0;
const BPM = 124;
const BEAT_DURATION = 60 / BPM; // ~0.48387s

export const StudioTimeline: React.FC = () => {
  const { pluck } = useAudioEngine();
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadPercent, setPlayheadPercent] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Real proposals list
  const [requests, setRequests] = useState<CollaborationRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // 4 DAW multitrack lanes
  const [lanes, setLanes] = useState<TrackLane[]>([
    {
      id: 'vocals',
      name: 'Vocals',
      color: '#B18A50',
      accentBg: 'bg-swar-brass/15 text-swar-brass border-swar-brass/30',
      icon: Mic,
      isMuted: false,
      isSolo: false,
      gain: 0.8,
      freqMultiplier: 1.0,
      clips: [
        { id: 'v1', startPercent: 5, widthPercent: 38, name: 'Lead_Vocal_Take02_Dmin.wav' },
        { id: 'v2', startPercent: 48, widthPercent: 45, name: 'Alaap_Harmonies_High.wav' }
      ]
    },
    {
      id: 'strings',
      name: 'Sitar & Strings',
      color: '#F0EADF',
      accentBg: 'bg-swar-surface-2 text-swar-text border-swar-border',
      icon: Music,
      isMuted: false,
      isSolo: false,
      gain: 0.75,
      freqMultiplier: 1.25,
      clips: [
        { id: 's1', startPercent: 0, widthPercent: 92, name: 'Sitar_Raga_Jhala_124bpm.wav' }
      ]
    },
    {
      id: 'tabla',
      name: 'Tabla & Percussion',
      color: '#F43F5E',
      accentBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      icon: Radio,
      isMuted: false,
      isSolo: false,
      gain: 0.85,
      freqMultiplier: 1.5,
      clips: [
        { id: 't1', startPercent: 12, widthPercent: 40, name: 'Teentaal_Groove_Bayan.wav' },
        { id: 't2', startPercent: 55, widthPercent: 42, name: 'Tihai_Climax_Tukda.wav' }
      ]
    },
    {
      id: 'bass',
      name: 'Synth Bass',
      color: '#06B6D4',
      accentBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      icon: Disc3,
      isMuted: false,
      isSolo: false,
      gain: 0.7,
      freqMultiplier: 0.5,
      clips: [
        { id: 'b1', startPercent: 0, widthPercent: 96, name: 'Sub_Drone_AnalogMoog.wav' }
      ]
    }
  ]);

  // Audio Engine Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const laneGainsRef = useRef<Record<string, GainNode>>({});
  const sequencerIntervalRef = useRef<any>(null);
  const currentStepRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const currentTimeRef = useRef<number>(0);
  const timelineCanvasRef = useRef<HTMLDivElement | null>(null);

  // Sync ref with state
  useEffect(() => {
    currentTimeRef.current = currentTimeSec;
  }, [currentTimeSec]);

  // Load real collaboration requests
  useEffect(() => {
    const fetchRequests = async () => {
      if (!tokenStorage.get()) {
        setRequests([]);
        return;
      }

      setLoadingRequests(true);
      try {
        const res = await api.getCollabRequests();
        const combined = [...(res.received || []), ...(res.sent || [])];
        if (combined.length > 0) {
          setRequests(combined);
        }
      } catch {
        // Fallback gracefully
      } finally {
        setLoadingRequests(false);
      }
    };

    fetchRequests();
  }, []);

  // Initialize Web Audio graph
  const initAudioEngine = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // Compressor limiter for clean master output
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.75, ctx.currentTime);
      masterGainRef.current = masterGain;

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Create individual track lane gains
      const gains: Record<string, GainNode> = {};
      lanes.forEach(lane => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(lane.gain, ctx.currentTime);
        g.connect(compressor);
        gains[lane.id] = g;
      });
      laneGainsRef.current = gains;
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  }, [lanes]);

  // Update track lane gains when mute/solo changes
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const anySolo = lanes.some(l => l.isSolo);
    lanes.forEach(lane => {
      const g = laneGainsRef.current[lane.id];
      if (g) {
        let target = 0;
        if (anySolo) {
          target = lane.isSolo ? lane.gain : 0;
        } else {
          target = lane.isMuted ? 0 : lane.gain;
        }
        g.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
      }
    });
  }, [lanes]);

  // Synthesis Voice 1: Vocals (Alaap phrase in D Minor)
  const triggerVocalVoice = useCallback((timeNow: number, beatIndex: number) => {
    const ctx = audioCtxRef.current;
    const laneGain = laneGainsRef.current['vocals'];
    if (!ctx || !laneGain) return;

    // Check if within vocal clips
    const currentPercent = (currentTimeRef.current / TOTAL_DURATION_SEC) * 100;
    const vocalLane = lanes.find(l => l.id === 'vocals');
    const inClip = vocalLane?.clips.some(c => 
      currentPercent >= c.startPercent && currentPercent <= (c.startPercent + c.widthPercent)
    );
    if (!inClip) return;

    // Alaap notes in D Minor: D4, F4, G4, A4, C5, D5
    const alaapScale = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 440.00, 349.23];
    const noteFreq = alaapScale[beatIndex % alaapScale.length];
    const nextFreq = alaapScale[(beatIndex + 1) % alaapScale.length];

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const voiceGain = ctx.createGain();
    const formantFilter = ctx.createBiquadFilter();

    formantFilter.type = 'bandpass';
    formantFilter.frequency.setValueAtTime(800 + (beatIndex % 3) * 300, timeNow);
    formantFilter.Q.setValueAtTime(4.0, timeNow);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(noteFreq, timeNow);
    // Smooth glissando / meend
    osc.frequency.exponentialRampToValueAtTime(nextFreq, timeNow + BEAT_DURATION * 0.9);

    // Natural vocal vibrato (5.5 Hz)
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.5, timeNow);
    lfoGain.gain.setValueAtTime(4.5, timeNow);
    lfo.connect(osc.frequency);

    // Expressive envelope
    voiceGain.gain.setValueAtTime(0.0001, timeNow);
    voiceGain.gain.linearRampToValueAtTime(0.28, timeNow + 0.08);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, timeNow + BEAT_DURATION * 1.4);

    osc.connect(formantFilter);
    formantFilter.connect(voiceGain);
    voiceGain.connect(laneGain);

    lfo.start(timeNow);
    osc.start(timeNow);
    lfo.stop(timeNow + BEAT_DURATION * 1.5);
    osc.stop(timeNow + BEAT_DURATION * 1.5);
  }, [lanes]);

  // Synthesis Voice 2: Sitar & Strings (Rhythmic Jhala strokes)
  const triggerSitarVoice = useCallback((timeNow: number, beatIndex: number) => {
    const ctx = audioCtxRef.current;
    const laneGain = laneGainsRef.current['strings'];
    if (!ctx || !laneGain) return;

    const currentPercent = (currentTimeRef.current / TOTAL_DURATION_SEC) * 100;
    const sitarLane = lanes.find(l => l.id === 'strings');
    const inClip = sitarLane?.clips.some(c => 
      currentPercent >= c.startPercent && currentPercent <= (c.startPercent + c.widthPercent)
    );
    if (!inClip) return;

    // Jhala fast pluck pattern on D3, A3, D4
    const pitches = [146.83, 220.0, 293.66, 220.0];
    const pitch = pitches[beatIndex % pitches.length];

    const osc = ctx.createOscillator();
    const jawariFilter = ctx.createBiquadFilter();
    const pluckGain = ctx.createGain();

    // Sitar jawari buzzing resonance filter
    jawariFilter.type = 'peaking';
    jawariFilter.frequency.setValueAtTime(1800, timeNow);
    jawariFilter.Q.setValueAtTime(5.0, timeNow);
    jawariFilter.gain.setValueAtTime(10.0, timeNow);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch, timeNow);

    pluckGain.gain.setValueAtTime(0.0001, timeNow);
    pluckGain.gain.linearRampToValueAtTime(0.24, timeNow + 0.005);
    pluckGain.gain.exponentialRampToValueAtTime(0.0001, timeNow + BEAT_DURATION * 0.7);

    osc.connect(jawariFilter);
    jawariFilter.connect(pluckGain);
    pluckGain.connect(laneGain);

    osc.start(timeNow);
    osc.stop(timeNow + BEAT_DURATION * 0.75);
  }, [lanes]);

  // Synthesis Voice 3: Tabla & Percussion (Teentaal rhythm: Bayan bass + Dayan rim)
  const triggerTablaVoice = useCallback((timeNow: number, beatIndex: number) => {
    const ctx = audioCtxRef.current;
    const laneGain = laneGainsRef.current['tabla'];
    if (!ctx || !laneGain) return;

    const currentPercent = (currentTimeRef.current / TOTAL_DURATION_SEC) * 100;
    const tablaLane = lanes.find(l => l.id === 'tabla');
    const inClip = tablaLane?.clips.some(c => 
      currentPercent >= c.startPercent && currentPercent <= (c.startPercent + c.widthPercent)
    );
    if (!inClip) return;

    // Teentaal 16-beat cycle:
    // 1-4: Dha, Dhin, Dhin, Dha (Bayan + Dayan)
    // 5-8: Dha, Dhin, Dhin, Dha (Bayan + Dayan)
    // 9-12: Dha, Tin, Tin, Ta (Dayan only - Khali)
    // 13-16: Ta, Dhin, Dhin, Dha (Bayan returns)
    const stepInTeentaal = beatIndex % 16;
    const isKhali = stepInTeentaal >= 8 && stepInTeentaal <= 11;
    const hasBayan = !isKhali;

    // Bayan (Deep resonant pitch modulation)
    if (hasBayan) {
      const bayanOsc = ctx.createOscillator();
      const bayanGain = ctx.createGain();

      bayanOsc.type = 'sine';
      bayanOsc.frequency.setValueAtTime(95, timeNow);
      bayanOsc.frequency.exponentialRampToValueAtTime(48, timeNow + 0.22);

      bayanGain.gain.setValueAtTime(0.0001, timeNow);
      bayanGain.gain.linearRampToValueAtTime(0.35, timeNow + 0.008);
      bayanGain.gain.exponentialRampToValueAtTime(0.0001, timeNow + 0.25);

      bayanOsc.connect(bayanGain);
      bayanGain.connect(laneGain);

      bayanOsc.start(timeNow);
      bayanOsc.stop(timeNow + 0.26);
    }

    // Dayan (Crisp high ringing rim strike)
    const dayanOsc = ctx.createOscillator();
    const dayanFilter = ctx.createBiquadFilter();
    const dayanGain = ctx.createGain();

    dayanFilter.type = 'bandpass';
    dayanFilter.frequency.setValueAtTime(isKhali ? 420 : 330, timeNow);
    dayanFilter.Q.setValueAtTime(8.0, timeNow);

    dayanOsc.type = 'triangle';
    dayanOsc.frequency.setValueAtTime(isKhali ? 420 : 330, timeNow);

    dayanGain.gain.setValueAtTime(0.0001, timeNow);
    dayanGain.gain.linearRampToValueAtTime(0.28, timeNow + 0.004);
    dayanGain.gain.exponentialRampToValueAtTime(0.0001, timeNow + 0.12);

    dayanOsc.connect(dayanFilter);
    dayanFilter.connect(dayanGain);
    dayanGain.connect(laneGain);

    dayanOsc.start(timeNow);
    dayanOsc.stop(timeNow + 0.13);
  }, [lanes]);

  // Synthesis Voice 4: Synth Bass (Sub Moog drone)
  const triggerBassVoice = useCallback((timeNow: number, beatIndex: number) => {
    const ctx = audioCtxRef.current;
    const laneGain = laneGainsRef.current['bass'];
    if (!ctx || !laneGain) return;

    const currentPercent = (currentTimeRef.current / TOTAL_DURATION_SEC) * 100;
    const bassLane = lanes.find(l => l.id === 'bass');
    const inClip = bassLane?.clips.some(c => 
      currentPercent >= c.startPercent && currentPercent <= (c.startPercent + c.widthPercent)
    );
    if (!inClip) return;

    // Only trigger on every 2nd beat (half notes)
    if (beatIndex % 2 !== 0) return;

    // D1 (36.71 Hz) / D2 (73.42 Hz)
    const rootPitch = (beatIndex % 8 >= 4) ? 43.65 : 36.71; // F1 or D1

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, timeNow);
    filter.frequency.exponentialRampToValueAtTime(70, timeNow + BEAT_DURATION * 1.8);
    filter.Q.setValueAtTime(2.5, timeNow);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(rootPitch, timeNow);

    gainNode.gain.setValueAtTime(0.0001, timeNow);
    gainNode.gain.linearRampToValueAtTime(0.32, timeNow + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, timeNow + BEAT_DURATION * 1.9);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(laneGain);

    osc.start(timeNow);
    osc.stop(timeNow + BEAT_DURATION * 1.95);
  }, [lanes]);

  // Playhead transport timer & multitrack sequencer
  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (sequencerIntervalRef.current) {
        clearInterval(sequencerIntervalRef.current);
        sequencerIntervalRef.current = null;
      }
      return;
    }

    initAudioEngine();
    lastTimeRef.current = performance.now();

    // Visual playhead smooth animation loop
    const loop = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      setCurrentTimeSec((prev) => {
        const next = (prev + dt) % TOTAL_DURATION_SEC;
        setPlayheadPercent((next / TOTAL_DURATION_SEC) * 100);
        return next;
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    // Audio step sequencer aligned to 124 BPM
    currentStepRef.current = Math.floor(currentTimeRef.current / BEAT_DURATION);
    const stepIntervalMs = Math.round(BEAT_DURATION * 1000);

    const runStep = () => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const timeNow = ctx.currentTime + 0.02; // Tiny lookahead
      const step = currentStepRef.current;

      triggerVocalVoice(timeNow, step);
      triggerSitarVoice(timeNow, step);
      triggerTablaVoice(timeNow, step);
      triggerBassVoice(timeNow, step);

      currentStepRef.current += 1;
    };

    // Immediate first step
    runStep();
    sequencerIntervalRef.current = setInterval(runStep, stepIntervalMs);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (sequencerIntervalRef.current) {
        clearInterval(sequencerIntervalRef.current);
        sequencerIntervalRef.current = null;
      }
    };
  }, [isPlaying, initAudioEngine, triggerVocalVoice, triggerSitarVoice, triggerTablaVoice, triggerBassVoice]);

  const togglePlay = () => {
    initAudioEngine();
    setIsPlaying(!isPlaying);
    pluck(isPlaying ? 146.83 : 220.0, 0.4);
  };

  const resetPlayhead = () => {
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setPlayheadPercent(0);
    currentStepRef.current = 0;
    pluck(146.83, 0.3);
  };

  const handleTimelineSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineCanvasRef.current) return;
    const rect = timelineCanvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
    const newTime = (percent / 100) * TOTAL_DURATION_SEC;

    setCurrentTimeSec(newTime);
    setPlayheadPercent(percent);
    currentStepRef.current = Math.floor(newTime / BEAT_DURATION);
    pluck(293.66, 0.2);
  };

  const toggleMute = (laneId: string) => {
    setLanes(prev => prev.map(l => l.id === laneId ? { ...l, isMuted: !l.isMuted } : l));
    pluck(185.0, 0.2);
  };

  const toggleSolo = (laneId: string) => {
    setLanes(prev => {
      const target = prev.find(l => l.id === laneId);
      const nextSolo = !target?.isSolo;
      return prev.map(l => ({
        ...l,
        isSolo: l.id === laneId ? nextSolo : false
      }));
    });
    pluck(246.94, 0.2);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      simulateStemUpload(file.name);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      simulateStemUpload(files[0].name);
    }
  };

  const simulateStemUpload = (fileName: string) => {
    setUploadProgress(15);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev === null) return 100;
        if (prev >= 95) {
          clearInterval(interval);
          setTimeout(() => {
            // Append new clip to Vocals or custom lane
            setLanes(lanesPrev => {
              const updated = [...lanesPrev];
              updated[0].clips.push({
                id: `upload-${Date.now()}`,
                startPercent: 25,
                widthPercent: 30,
                name: fileName
              });
              return updated;
            });
            setUploadProgress(null);
            pluck(293.66, 0.8);
          }, 350);
          return 100;
        }
        return prev + 25;
      });
    }, 180);
  };

  // Formatted digital time: MM:SS.SS
  const formattedTime = useMemo(() => {
    const mins = Math.floor(currentTimeSec / 60);
    const secs = Math.floor(currentTimeSec % 60);
    const ms = Math.floor((currentTimeSec % 1) * 100);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}.${ms < 10 ? '0' : ''}${ms}`;
  }, [currentTimeSec]);

  return (
    <div className="bg-swar-surface border border-swar-border rounded-2xl p-4 sm:p-5 shadow-studio-md text-swar-text select-none overflow-hidden max-h-[480px] flex flex-col justify-between transition-colors duration-300">
      {/* Top DAW Transport Console */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-swar-border">
        {/* Playback Controls & Status */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={togglePlay}
            className="btn-primary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            title={isPlaying ? 'Pause DAW' : 'Play multitrack preview'}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
          </button>

          <button
            onClick={resetPlayhead}
            className="w-8 h-8 rounded-xl bg-swar-bg hover:bg-swar-surface-2 border border-swar-border flex items-center justify-center text-swar-text transition-colors cursor-pointer"
            title="Rewind to start"
          >
            <RotateCcw size={13} />
          </button>

          {/* Running Clock */}
          <div className="px-3 py-1 rounded-lg bg-swar-bg border border-swar-border font-mono font-bold text-xs text-swar-brass tracking-widest min-w-[90px] text-center">
            {formattedTime}
          </div>
        </div>

        {/* Project Signature Badges */}
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <div className="px-2.5 py-1 rounded-lg bg-swar-brass/15 border border-swar-brass/30 text-swar-brass font-sans font-semibold flex items-center gap-1.5 text-[11px]">
            <Sparkles size={12} className="text-swar-brass" />
            <span>Sample session</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-swar-bg border border-swar-border flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-swar-brass' : 'bg-swar-muted'}`} />
            <span className="text-swar-text font-bold">124 BPM</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-swar-bg border border-swar-border text-swar-text font-bold">
            D Minor
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-swar-burgundy/20 border border-swar-burgundy/40 text-swar-text flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full bg-rose-500 ${isPlaying ? 'animate-ping' : ''}`} />
            <span className="font-bold">REC</span>
          </div>
        </div>
      </div>

      {/* Multitrack DAW Timeline Arena */}
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative mt-3 rounded-xl bg-swar-bg border transition-all p-2.5 space-y-2 overflow-hidden ${
          isDragOver 
            ? 'border-swar-brass ring-2 ring-swar-brass/30' 
            : 'border-swar-border'
        }`}
      >
        {/* Timeline Ruler Header with Bars & Beats */}
        <div className="flex items-center gap-2">
          <div className="w-36 shrink-0 text-[10px] font-mono text-swar-muted px-1.5 flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[9px]">Track</span>
            <span className="font-semibold uppercase tracking-wider text-[9px]">M / S</span>
          </div>

          <div 
            ref={timelineCanvasRef}
            onClick={handleTimelineSeek}
            className="flex-1 grid grid-cols-8 divide-x divide-swar-border bg-swar-surface rounded border border-swar-border py-1 text-[9px] font-mono text-swar-muted cursor-pointer"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
              <div key={bar} className="px-1.5 flex items-center justify-between select-none">
                <span className="font-bold text-swar-text/90">{bar < 10 ? `0${bar}.1` : `${bar}.1`}</span>
                <div className="hidden sm:flex items-center gap-1 opacity-45 text-[7px] text-swar-muted">
                  <span>.2</span>
                  <span>.3</span>
                  <span>.4</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Lanes Arena with Overlay Playhead */}
        <div className="relative space-y-2">
          {/* DAW Playhead Marker */}
          <div className="absolute inset-y-0 left-36 right-0 ml-2 pointer-events-none z-30">
            <div
              style={{ left: `${playheadPercent}%` }}
              className="absolute top-0 bottom-0 w-[2px] bg-swar-brass transition-all duration-75"
            >
              <div className="w-2.5 h-2.5 bg-swar-brass -ml-[4px] -mt-0.5 rounded-b-sm" />
            </div>
          </div>

          {/* 4 Track Lanes */}
          {lanes.map((lane) => {
            const Icon = lane.icon;
            const anySolo = lanes.some(l => l.isSolo);
            const isAudible = anySolo ? lane.isSolo : !lane.isMuted;

            return (
              <div
                key={lane.id}
                className={`flex items-center gap-2 h-11 rounded-lg border transition-all p-1 relative overflow-hidden ${
                  isAudible
                    ? 'bg-swar-surface border-swar-border'
                    : 'bg-swar-surface/30 border-swar-border/50 opacity-45'
                }`}
              >
                {/* Track Lane Control Strip */}
                <div className="w-36 shrink-0 flex items-center justify-between h-full px-1.5 border-r border-swar-border bg-swar-bg/50 rounded-l">
                  <div className="flex items-center gap-1.5 min-w-0 pr-1">
                    <Icon size={12} style={{ color: lane.color }} className="shrink-0" />
                    <span 
                      className="font-serif font-bold text-[11px] text-swar-text truncate"
                      title={lane.name}
                    >
                      {lane.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleMute(lane.id)}
                      title={lane.isMuted ? 'Unmute track' : 'Mute track (M)'}
                      className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[10px] transition-all cursor-pointer ${
                        lane.isMuted
                          ? 'bg-swar-burgundy text-[#F0EADF] border border-swar-burgundy'
                          : 'bg-swar-bg text-swar-muted hover:text-swar-text border border-swar-border'
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSolo(lane.id)}
                      title={lane.isSolo ? 'Unsolo track' : 'Solo track (S)'}
                      className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[10px] transition-all cursor-pointer ${
                        lane.isSolo
                          ? 'bg-swar-brass text-[#171614] font-black border border-swar-brass'
                          : 'bg-swar-bg text-swar-muted hover:text-swar-text border border-swar-border'
                      }`}
                    >
                      S
                    </button>
                  </div>
                </div>

                {/* Lane Audio Waveform Track Canvas */}
                <div 
                  onClick={handleTimelineSeek}
                  className="flex-1 h-full relative rounded bg-swar-bg overflow-hidden flex items-center border border-swar-border/80 cursor-pointer"
                >
                  {/* Visual Measure Grid Lines (8 major bars + sub-beat markers) */}
                  <div className="absolute inset-0 grid grid-cols-8 divide-x divide-swar-border/60 pointer-events-none">
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className="h-full w-full grid grid-cols-4 divide-x divide-swar-border/20" />
                    ))}
                  </div>

                  {/* Audio Stem Clips */}
                  {lane.clips.map((clip) => (
                    <div
                      key={clip.id}
                      style={{
                        left: `${clip.startPercent}%`,
                        width: `${clip.widthPercent}%`,
                        borderColor: lane.color
                      }}
                      className="absolute top-0.5 bottom-0.5 rounded border-l-2 bg-swar-surface-2 border border-swar-border px-1.5 flex items-center justify-between overflow-hidden group/clip hover:border-swar-brass/70 transition-colors"
                    >
                      <svg
                        className="absolute inset-0 w-full h-full opacity-40 pointer-events-none"
                        preserveAspectRatio="none"
                        viewBox="0 0 100 20"
                      >
                        <path
                          d="M0 10 Q 5 2, 10 10 T 20 18 T 30 10 T 40 4 T 50 16 T 60 8 T 70 12 T 80 5 T 90 15 T 100 10"
                          fill="none"
                          stroke={lane.color}
                          strokeWidth="1.5"
                        />
                      </svg>

                      <span className="text-[9.5px] font-mono text-swar-text/90 truncate z-10 font-medium">
                        {clip.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Drag & Drop Overlay Feedback */}
        {isDragOver && (
          <div className="absolute inset-0 bg-swar-brass/10 backdrop-blur-xs flex items-center justify-center border-2 border-dashed border-swar-brass rounded-xl z-40">
            <div className="text-center space-y-0.5">
              <Upload size={22} className="mx-auto text-swar-brass animate-bounce" />
              <p className="font-serif font-bold text-xs text-swar-text">Drop audio stem (.wav, .mp3, .flac)</p>
            </div>
          </div>
        )}
      </div>

      {/* Upload Progress Bar if active */}
      {uploadProgress !== null && (
        <div className="mt-2 p-2 rounded-lg bg-swar-bg border border-swar-border flex items-center justify-between gap-2 text-xs font-mono text-swar-brass">
          <span>Processing stem... {uploadProgress}%</span>
          <div className="w-28 h-1.5 bg-swar-surface rounded-full overflow-hidden border border-swar-border">
            <div 
              style={{ width: `${uploadProgress}%` }}
              className="h-full bg-swar-brass transition-all duration-150"
            />
          </div>
        </div>
      )}

      {/* Bottom: Stem Upload Zone & Proposals */}
      <div className="mt-3 pt-3 border-t border-swar-border flex items-center justify-between gap-3">
        <label className="flex-1">
          <input
            type="file"
            accept="audio/*"
            onChange={handleFileInput}
            className="hidden"
          />
          <span className="w-full py-2 px-3 rounded-xl border border-dashed border-swar-border hover:border-swar-brass/60 bg-swar-bg/60 hover:bg-swar-surface-2 text-[11px] font-mono text-swar-muted hover:text-swar-text flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload size={12} className="text-swar-brass" />
            <span>Drop WAV, AIFF, MP3 or FLAC stems here</span>
          </span>
        </label>
      </div>
    </div>
  );
};
