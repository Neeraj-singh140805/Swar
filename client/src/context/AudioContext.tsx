import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { SWAR_CONFIG } from '../config/swarConfig';
import { swarIntroAudio } from '../lib/introAudio';

export interface AudioContextType {
  isInitialized: boolean;
  droneOn: boolean;
  currentMoodId: string;
  activeTrackId: string | null;
  isStemPlaying: boolean;
  stemCurrentTime: number;
  stemDuration: number;
  toggleDrone: () => Promise<boolean>;
  setDroneOn: (on: boolean) => Promise<void>;
  setMood: (moodId: string) => void;
  pluck: (freq: number, duration?: number) => void;
  playSwara: (swaraId: string) => void;
  getFrequencyData: (target?: Uint8Array) => Uint8Array;
  getWaveformData: (target?: Uint8Array) => Uint8Array;
  connectMediaElement: (audioEl: HTMLAudioElement) => void;
  playStem: (trackId: string, audioUrl?: string, synthKey?: string, duration?: number) => void;
  stopStem: () => void;
}

const AudioContext = createContext<AudioContextType | null>(null);

// Audio Engine Singleton Implementation
class SwarAudioEngineCore {
  public ctx: AudioContext | null = null;
  public masterGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;
  
  // Drone subsystem
  public droneGain: GainNode | null = null;
  public droneOscs: OscillatorNode[] = [];
  public droneFilter: BiquadFilterNode | null = null;
  public droneLfo: OscillatorNode | null = null;
  public droneOn = false;
  public currentRootFreq = SWAR_CONFIG.audio.drone.defaultRootFreq;

  // Single shared audio element connection cache
  private connectedElements = new WeakSet<HTMLAudioElement>();

  // Frequency and waveform data buffers
  public freqDataBuffer = new Uint8Array(SWAR_CONFIG.audio.fftSize / 2);
  public waveDataBuffer = new Uint8Array(SWAR_CONFIG.audio.fftSize / 2);

  // Active synthesized synth source nodes
  public activeSynthSources: { stop: () => void }[] = [];

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    
    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);

    // Analyser Node (fftSize: 128 -> 64 frequency bins)
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = SWAR_CONFIG.audio.fftSize;
    this.analyser.smoothingTimeConstant = SWAR_CONFIG.audio.smoothingTimeConstant;
    this.analyser.minDecibels = SWAR_CONFIG.audio.minDecibels;
    this.analyser.maxDecibels = SWAR_CONFIG.audio.maxDecibels;

    // Connect: Master Gain -> Analyser -> Speakers
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Setup ambient drone subsystem
    this.setupDrone();
  }

  private setupDrone() {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Drone Gain
    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.0001, now); // start muted

    // Drone Low-pass Filter with warm resonance
    this.droneFilter = ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.setValueAtTime(320, now);
    this.droneFilter.Q.setValueAtTime(SWAR_CONFIG.audio.drone.resonance, now);

    // LFO to slowly sweep filter cutoff
    this.droneLfo = ctx.createOscillator();
    this.droneLfo.type = 'sine';
    this.droneLfo.frequency.setValueAtTime(SWAR_CONFIG.audio.drone.lfoFreq, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(220, now); // sweeps +- 220Hz

    this.droneLfo.connect(lfoGain);
    lfoGain.connect(this.droneFilter.frequency);
    this.droneLfo.start(now);

    // Create the 4 sawtooth harmonic oscillators
    this.droneOscs = SWAR_CONFIG.audio.drone.harmonics.map((multiplier, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(this.currentRootFreq * multiplier, now);
      
      // Slight detune for organic acoustic chorus
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);

      const oscGain = ctx.createGain();
      // Higher harmonics slightly quieter for warm tonal balance
      oscGain.gain.setValueAtTime(0.3 / (idx + 1), now);

      osc.connect(oscGain);
      if (this.droneFilter) {
        oscGain.connect(this.droneFilter);
      }
      osc.start(now);
      return osc;
    });

    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);
  }

  public setDrone(on: boolean) {
    this.init();
    if (!this.ctx || !this.droneGain) return;
    const now = this.ctx.currentTime;
    this.droneOn = on;

    this.droneGain.gain.cancelScheduledValues(now);
    if (on) {
      this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
      this.droneGain.gain.exponentialRampToValueAtTime(SWAR_CONFIG.audio.drone.gain, now + 1.2);
    } else {
      this.droneGain.gain.setValueAtTime(Math.max(0.0001, this.droneGain.gain.value), now);
      this.droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    }
  }

  public setMood(rootFreq: number) {
    this.init();
    this.currentRootFreq = rootFreq;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Smoothly glide drone oscillators to new root
    this.droneOscs.forEach((osc, idx) => {
      const targetFreq = rootFreq * SWAR_CONFIG.audio.drone.harmonics[idx];
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setValueAtTime(osc.frequency.value, now);
      osc.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.8);
    });

    // Pluck root note to acoustically anchor the mood change
    this.pluck(rootFreq * 2, 1.4);
  }

  public pluck(freq: number, duration = SWAR_CONFIG.audio.pluck.decayTime) {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    // Warm high-cut filter that opens on attack and decays
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.8, now + duration);

    // Fast attack + natural exponential decay
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(SWAR_CONFIG.audio.pluck.gain, now + SWAR_CONFIG.audio.pluck.attackTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);

    // Dispatch a subtle click ripple event for 3D turntable reaction
    window.dispatchEvent(new CustomEvent('swar-audio-pluck', { detail: { freq } }));
  }

  public connectMediaElement(audioEl: HTMLAudioElement) {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this.connectedElements.has(audioEl)) return;

    try {
      const source = this.ctx.createMediaElementSource(audioEl);
      source.connect(this.masterGain);
      this.connectedElements.add(audioEl);
    } catch {
      // Already connected or cross-origin restriction
    }
  }

  public getFrequencyData(target?: Uint8Array): Uint8Array {
    if (!this.analyser) {
      if (target) {
        target.fill(0);
        return target;
      }
      this.freqDataBuffer.fill(0);
      return this.freqDataBuffer;
    }
    const buf = target || this.freqDataBuffer;
    this.analyser.getByteFrequencyData(buf as any);
    return buf;
  }

  public getWaveformData(target?: Uint8Array): Uint8Array {
    if (!this.analyser) {
      if (target) {
        target.fill(128);
        return target;
      }
      this.waveDataBuffer.fill(128);
      return this.waveDataBuffer;
    }
    const buf = target || this.waveDataBuffer;
    this.analyser.getByteTimeDomainData(buf as any);
    return buf;
  }

  public stopAllSynths() {
    this.activeSynthSources.forEach(s => {
      try { s.stop(); } catch {}
    });
    this.activeSynthSources = [];
  }
}

// Global Core Instance
const audioEngine = new SwarAudioEngineCore();

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [droneOn, setDroneState] = useState(false);
  const [currentMoodId, setCurrentMoodId] = useState('morning');
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isStemPlaying, setIsStemPlaying] = useState(false);
  const [stemCurrentTime, setStemCurrentTime] = useState(0);
  const [stemDuration, setStemDuration] = useState(30);

  const sharedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const progressTimerRef = useRef<any>(null);

  // Lazy initialize on first interaction
  const initEngine = useCallback(() => {
    if (!audioEngine.ctx) {
      audioEngine.init();
      setIsInitialized(true);
    } else if (audioEngine.ctx.state === 'suspended') {
      audioEngine.ctx.resume();
      setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    const handleGesture = () => {
      initEngine();
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };

    window.addEventListener('pointerdown', handleGesture, { once: true });
    window.addEventListener('keydown', handleGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [initEngine]);

  // Create shared audio element for stems
  useEffect(() => {
    const audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'none';

    audioEl.onended = () => {
      setIsStemPlaying(false);
      setActiveTrackId(null);
      setStemCurrentTime(0);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };

    audioEl.onerror = () => {
      setIsStemPlaying(false);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };

    sharedAudioElRef.current = audioEl;

    return () => {
      audioEl.pause();
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  const toggleDrone = useCallback(async () => {
    initEngine();
    const next = !droneOn;
    if (next) swarIntroAudio.stop();
    audioEngine.setDrone(next);
    setDroneState(next);
    return next;
  }, [droneOn, initEngine]);

  const setDroneOn = useCallback(async (on: boolean) => {
    initEngine();
    if (on) swarIntroAudio.stop();
    audioEngine.setDrone(on);
    setDroneState(on);
  }, [initEngine]);

  const setMood = useCallback((moodId: string) => {
    initEngine();
    const mood = SWAR_CONFIG.audio.moods.find(m => m.id === moodId) || SWAR_CONFIG.audio.moods[0];
    setCurrentMoodId(mood.id);
    audioEngine.setMood(mood.rootFreq);

    // Retint page CSS accent tokens (buttons, links, borders, active states) animated over 400ms
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.style.setProperty('--swar-marigold', mood.turntableAccent);
      root.style.setProperty('--swar-marigold-hover', mood.lightColor);
      root.style.setProperty('--swar-record-label', mood.labelColor);
    }

    window.dispatchEvent(new CustomEvent('swar-mood-change', { detail: mood }));
  }, [initEngine]);

  const pluck = useCallback((freq: number, duration?: number) => {
    initEngine();
    audioEngine.pluck(freq, duration);
  }, [initEngine]);

  const playSwara = useCallback((swaraId: string) => {
    initEngine();
    const swara = SWAR_CONFIG.audio.swaras.find(s => s.id === swaraId);
    if (swara) {
      audioEngine.pluck(swara.freq, 1.3);
      window.dispatchEvent(new CustomEvent('swar-swara-played', { detail: swara }));
    }
  }, [initEngine]);

  const getFrequencyData = useCallback((target?: Uint8Array) => {
    return audioEngine.getFrequencyData(target);
  }, []);

  const getWaveformData = useCallback((target?: Uint8Array) => {
    return audioEngine.getWaveformData(target);
  }, []);

  const connectMediaElement = useCallback((audioEl: HTMLAudioElement) => {
    audioEngine.connectMediaElement(audioEl);
  }, []);

  const stopStem = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (sharedAudioElRef.current) {
      sharedAudioElRef.current.pause();
      sharedAudioElRef.current.currentTime = 0;
    }
    audioEngine.stopAllSynths();
    setIsStemPlaying(false);
    setActiveTrackId(null);
    setStemCurrentTime(0);
  }, []);

  const playStem = useCallback((trackId: string, audioUrl?: string, synthKey?: string, duration = 30) => {
    initEngine();
    swarIntroAudio.stop();
    // Stop any existing playback first
    stopStem();

    setActiveTrackId(trackId);
    setIsStemPlaying(true);
    setStemDuration(duration);
    setStemCurrentTime(0);

    // If real audio URL exists, stream through shared audio element
    if (audioUrl && sharedAudioElRef.current) {
      const el = sharedAudioElRef.current;
      audioEngine.connectMediaElement(el);
      el.src = audioUrl;
      el.play().then(() => {
        progressTimerRef.current = setInterval(() => {
          setStemCurrentTime(el.currentTime);
          setStemDuration(el.duration || duration);
        }, 100);
      }).catch(() => {
        // Fall back to synth on decode/network failure
        playSynthPreview(trackId, synthKey, duration);
      });
      return;
    }

    // If no real audio URL and no explicit synth key, do not fake a member track
    if (!audioUrl && !synthKey) {
      stopStem();
      return;
    }

    // Synthesized preview only if explicitly requested for sound tool
    playSynthPreview(trackId, synthKey || 'indian_raga', duration);
  }, [initEngine, stopStem]);

  const playSynthPreview = (trackId: string, synthKey = 'indian_raga', duration: number) => {
    if (!audioEngine.ctx || !audioEngine.masterGain) return;
    const ctx = audioEngine.ctx;
    const now = ctx.currentTime;

    const isTabla = synthKey.includes('tabla');
    const isMalhar = synthKey.includes('malhar');
    const isBhairav = synthKey.includes('bhairav');
    const baseFreq = (synthKey.includes('sufi') || synthKey.includes('raga') || isBhairav || isMalhar) ? 146.83 : (isTabla ? 90.0 : 130.81);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isTabla ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);

    // Dynamic scale and rhythm per genre & challenge theme
    let arpeggio = [baseFreq, baseFreq * 1.25, baseFreq * 1.5, baseFreq * 1.875];
    if (isTabla) {
      arpeggio = [90, 440, 90, 520, 90, 440, 660, 440];
    } else if (isMalhar) {
      arpeggio = [146.83, 165.0, 196.0, 220.0, 261.63, 293.66, 261.63, 220.0];
    } else if (isBhairav) {
      arpeggio = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 277.18, 293.66];
    }
    arpeggio.forEach((f, i) => {
      osc.frequency.setValueAtTime(f, now + i * 0.4);
    });

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioEngine.masterGain);

    osc.start(now);
    osc.stop(now + duration);

    audioEngine.activeSynthSources.push(osc);

    let currentSimTime = 0;
    progressTimerRef.current = setInterval(() => {
      currentSimTime += 0.2;
      setStemCurrentTime(currentSimTime);
      if (currentSimTime >= duration) {
        stopStem();
      }
    }, 200);
  };

  const value = {
    isInitialized,
    droneOn,
    currentMoodId,
    activeTrackId,
    isStemPlaying,
    stemCurrentTime,
    stemDuration,
    toggleDrone,
    setDroneOn,
    setMood,
    pluck,
    playSwara,
    getFrequencyData,
    getWaveformData,
    connectMediaElement,
    playStem,
    stopStem
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudioEngine = (): AudioContextType => {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudioEngine must be used within an AudioProvider');
  }
  return ctx;
};
