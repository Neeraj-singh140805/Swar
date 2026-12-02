import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { RadioTrack } from '../../../../shared/types';
import { api } from '../../lib/api';
import { swarIntroAudio } from '../../lib/introAudio';

export interface RadioContextType {
  playlist: RadioTrack[];
  currentIndex: number;
  currentTrack: RadioTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  visualizerBars: number[];
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  playTrack: (trackOrIndex: RadioTrack | number) => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  refreshPlaylist: () => Promise<void>;
}

const RadioContext = createContext<RadioContextType | null>(null);

// Parse "MM:SS" or "SS" string to total seconds
const parseDuration = (durStr?: string): number => {
  if (!durStr) return 180;
  const parts = durStr.split(':').map((p) => parseInt(p, 10));
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 180;
};

interface MelodyNote {
  freq: number;
  dur: number;
  glideTo?: number; // Pitch bend / meend
  rest?: boolean;
}

interface TrackComposition {
  rootFreq: number; // For background Tanpura (Sa)
  paFreq: number;   // Pa drone
  tempoMs: number;
  notes: MelodyNote[];
}

const getCompositionForTrack = (track: RadioTrack | null): TrackComposition => {
  if (!track) {
    return {
      rootFreq: 146.83,
      paFreq: 220.0,
      tempoMs: 700,
      notes: [
        { freq: 220, dur: 0.6 },
        { freq: 247.5, dur: 0.6 },
        { freq: 275, dur: 0.8 },
        { freq: 330, dur: 1.0 },
      ]
    };
  }

  const titleLower = (track.title || '').toLowerCase();
  const idLower = (track.id || '').toLowerCase();

  // 1. Original Raga Bhairav (Morning Meditation)
  if (titleLower.includes('bhairav') || idLower.includes('bhairav')) {
    return {
      rootFreq: 130.81, // C3 Tanpura Sa
      paFreq: 196.00,   // G3 Tanpura Pa
      tempoMs: 700,
      notes: [
        { freq: 130.81, dur: 1.2 },                  // Sa
        { freq: 138.59, dur: 0.9, glideTo: 130.81 }, // komal Re -> Sa
        { freq: 164.81, dur: 1.1 },                  // Ga
        { freq: 174.61, dur: 0.8 },                  // Ma
        { freq: 196.00, dur: 1.4 },                  // Pa
        { freq: 207.65, dur: 0.9, glideTo: 196.00 }, // komal Dha -> Pa
        { freq: 246.94, dur: 1.0 },                  // Ni
        { freq: 261.63, dur: 1.6 },                  // Sa'
        { freq: 246.94, dur: 0.8 },                  // Ni
        { freq: 207.65, dur: 0.9 },                  // komal Dha
        { freq: 196.00, dur: 1.2 },                  // Pa
        { freq: 174.61, dur: 0.8 },                  // Ma
        { freq: 164.81, dur: 0.9 },                  // Ga
        { freq: 138.59, dur: 1.0, glideTo: 130.81 }, // komal Re -> Sa
        { freq: 130.81, dur: 2.0 },                  // Sa
      ]
    };
  }

  // 2. Original Raga Bageshri (Late Night Fusion)
  if (titleLower.includes('bageshri') || idLower.includes('bageshri') || titleLower.includes('ambient')) {
    return {
      rootFreq: 146.83, // D3 Tanpura Sa
      paFreq: 220.00,   // A3 Tanpura Pa
      tempoMs: 650,
      notes: [
        { freq: 146.83, dur: 0.8 },                  // Sa
        { freq: 164.81, dur: 0.7 },                  // Re
        { freq: 174.61, dur: 1.1 },                  // komal Ga
        { freq: 196.00, dur: 0.9 },                  // Ma
        { freq: 220.00, dur: 0.8 },                  // Pa
        { freq: 246.94, dur: 1.2 },                  // Dha
        { freq: 261.63, dur: 0.9 },                  // komal Ni
        { freq: 293.66, dur: 1.5 },                  // Sa'
        { freq: 261.63, dur: 0.8 },                  // komal Ni
        { freq: 246.94, dur: 1.0 },                  // Dha
        { freq: 196.00, dur: 1.1 },                  // Ma
        { freq: 174.61, dur: 0.9 },                  // komal Ga
        { freq: 164.81, dur: 0.7 },                  // Re
        { freq: 146.83, dur: 1.6 },                  // Sa
      ]
    };
  }

  // 3. Original Raga Yaman / Classical Sitar Alaap
  return {
    rootFreq: 146.83,
    paFreq: 220.0,
    tempoMs: 600,
    notes: [
      { freq: 220.0, dur: 0.55 },
      { freq: 247.5, dur: 0.55 },
      { freq: 275.0, dur: 0.65 },
      { freq: 311.1, dur: 0.75 },
      { freq: 330.0, dur: 0.85 },
      { freq: 371.25, dur: 0.65 },
      { freq: 412.5, dur: 0.75 },
      { freq: 440.0, dur: 1.2 },
      { freq: 412.5, dur: 0.65 },
      { freq: 371.25, dur: 0.65 },
      { freq: 330.0, dur: 0.85 },
      { freq: 275.0, dur: 0.75 },
    ]
  };
};

export const RadioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [playlist, setPlaylist] = useState<RadioTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(180); // Default 03:00 community rotation
  const [volume, setVolumeState] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [visualizerBars, setVisualizerBars] = useState<number[]>(Array(16).fill(20));

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const melodyIntervalRef = useRef<any>(null);
  const progressTimerRef = useRef<any>(null);
  const activeOscsRef = useRef<{ osc: OscillatorNode; gain: GainNode }[]>([]);
  const tanpuraNodesRef = useRef<{ oscs: OscillatorNode[]; gain: GainNode } | null>(null);

  // Fetch playlist on mount
  const refreshPlaylist = useCallback(async () => {
    try {
      const tracks = await api.radioGetPlaylist();
      if (tracks && tracks.length > 0) {
        setPlaylist(tracks);
      }
    } catch (err) {
      console.warn('Failed to fetch radio playlist:', err);
    }
  }, []);

  useEffect(() => {
    refreshPlaylist();
  }, [refreshPlaylist]);

  const currentTrack = playlist[currentIndex] || null;

  // Ensure AudioContext is initialized and unlocked during user gesture
  const ensureAudioContext = useCallback(() => {
    try {
      if (!synthCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        synthCtxRef.current = new AudioCtx();
      }
      if (synthCtxRef.current && synthCtxRef.current.state === 'suspended') {
        synthCtxRef.current.resume();
      }
    } catch (err) {
      console.warn('AudioContext init error:', err);
    }
  }, []);

  // Update duration whenever currentTrack changes
  useEffect(() => {
    if (currentTrack?.duration) {
      const parsed = parseDuration(currentTrack.duration);
      setDuration(parsed);
    }
    setCurrentTime(0);
  }, [currentTrack?.id, currentTrack?.duration]);

  // Next track handler
  const nextTrack = useCallback(() => {
    if (playlist.length === 0) return;
    ensureAudioContext();
    setCurrentIndex((prev) => (prev + 1) % playlist.length);
    setCurrentTime(0);
    setIsPlaying(true);
  }, [playlist.length, ensureAudioContext]);

  // Previous track handler
  const prevTrack = useCallback(() => {
    if (playlist.length === 0) return;
    ensureAudioContext();
    setCurrentIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
    setCurrentTime(0);
    setIsPlaying(true);
  }, [playlist.length, ensureAudioContext]);

  // Initialize HTML5 Audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    // Do not set crossOrigin = 'anonymous' on pure media element to prevent CDN CORS blocking
    audioElRef.current = audio;

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration) && audio.duration > 0) {
        setDuration(Math.round(audio.duration));
      }
    };

    const handleTimeUpdate = () => {
      if (audio.currentTime > 0) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleEnded = () => {
      nextTrack();
    };

    const handleError = (e: any) => {
      console.warn('Audio stream error on current track; checking fallback', e);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [nextTrack]);

  // Stop synthesized music playback
  const stopSynthPlayback = useCallback(() => {
    if (melodyIntervalRef.current) {
      clearInterval(melodyIntervalRef.current);
      melodyIntervalRef.current = null;
    }
    activeOscsRef.current.forEach(({ osc, gain }) => {
      try {
        gain.gain.setValueAtTime(0.0001, synthCtxRef.current?.currentTime || 0);
        osc.stop();
        osc.disconnect();
      } catch {}
    });
    activeOscsRef.current = [];

    // Stop Tanpura accompaniment
    if (tanpuraNodesRef.current) {
      const { oscs, gain } = tanpuraNodesRef.current;
      try {
        gain.gain.setValueAtTime(0.0001, synthCtxRef.current?.currentTime || 0);
        oscs.forEach((o) => {
          o.stop();
          o.disconnect();
        });
      } catch {}
      tanpuraNodesRef.current = null;
    }
  }, []);

  // Start rich acoustic synth rendering for the current track with Tanpura drone
  const startSynthPlayback = useCallback(() => {
    try {
      ensureAudioContext();
      const ctx = synthCtxRef.current;
      if (!ctx) return;

      if (!synthGainRef.current) {
        synthGainRef.current = ctx.createGain();
        synthGainRef.current.connect(ctx.destination);
      }

      const masterGain = synthGainRef.current;
      masterGain.gain.setValueAtTime(isMuted ? 0 : volume * 0.28, ctx.currentTime);

      stopSynthPlayback();

      const composition = getCompositionForTrack(currentTrack);
      const { notes, intervalMs, rootFreq, paFreq } = {
        notes: composition.notes,
        intervalMs: composition.tempoMs,
        rootFreq: composition.rootFreq,
        paFreq: composition.paFreq
      };

      // 1. Setup gentle, warm acoustic Tanpura drone bed (Sa + Pa)
      const tanpuraGain = ctx.createGain();
      tanpuraGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      tanpuraGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 1.2);

      const tanpuraFilter = ctx.createBiquadFilter();
      tanpuraFilter.type = 'lowpass';
      tanpuraFilter.frequency.setValueAtTime(600, ctx.currentTime);

      const oscSa = ctx.createOscillator();
      oscSa.type = 'sawtooth';
      oscSa.frequency.setValueAtTime(rootFreq, ctx.currentTime);

      const oscPa = ctx.createOscillator();
      oscPa.type = 'sawtooth';
      oscPa.frequency.setValueAtTime(paFreq, ctx.currentTime);

      const oscSaHigh = ctx.createOscillator();
      oscSaHigh.type = 'sine';
      oscSaHigh.frequency.setValueAtTime(rootFreq * 2, ctx.currentTime);

      oscSa.connect(tanpuraFilter);
      oscPa.connect(tanpuraFilter);
      oscSaHigh.connect(tanpuraFilter);
      tanpuraFilter.connect(tanpuraGain);
      tanpuraGain.connect(masterGain);

      oscSa.start(ctx.currentTime);
      oscPa.start(ctx.currentTime);
      oscSaHigh.start(ctx.currentTime);

      tanpuraNodesRef.current = {
        oscs: [oscSa, oscPa, oscSaHigh],
        gain: tanpuraGain
      };

      // 2. Play lead melody phrase by phrase
      let noteIndex = 0;

      const playNextNote = () => {
        if (!synthCtxRef.current || !synthGainRef.current) return;
        const currentCtx = synthCtxRef.current;
        if (currentCtx.state === 'suspended') {
          currentCtx.resume();
        }

        const note = notes[noteIndex];
        noteIndex = (noteIndex + 1) % notes.length;

        if (note.rest || note.freq === 0) {
          return;
        }

        const now = currentCtx.currentTime;

        // Primary melodic voice (warm sine/triangle hybrid with singing vibrato)
        const osc1 = currentCtx.createOscillator();
        const osc2 = currentCtx.createOscillator(); // Soft warm overtone
        const noteGain = currentCtx.createGain();
        const filter = currentCtx.createBiquadFilter();

        // Warm acoustic voice filter
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.Q.setValueAtTime(1.5, now);

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(note.freq, now);

        // Expressive pitch bend / meend if note has glideTo
        if (note.glideTo) {
          osc1.frequency.linearRampToValueAtTime(note.glideTo, now + note.dur * 0.7);
        }

        // Overtone voice (octave up at gentle 12% gain)
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(note.freq * 2, now);
        if (note.glideTo) {
          osc2.frequency.linearRampToValueAtTime(note.glideTo * 2, now + note.dur * 0.7);
        }
        const osc2Gain = currentCtx.createGain();
        osc2Gain.gain.setValueAtTime(0.12, now);

        // Envelope: soft acoustic attack, singing sustain, smooth decay
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(0.36, now + 0.05);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + note.dur);

        osc1.connect(noteGain);
        osc2.connect(osc2Gain);
        osc2Gain.connect(noteGain);

        noteGain.connect(filter);
        filter.connect(masterGain);

        osc1.start(now);
        osc2.start(now);

        osc1.stop(now + note.dur + 0.06);
        osc2.stop(now + note.dur + 0.06);

        activeOscsRef.current.push({ osc: osc1, gain: noteGain });
      };

      playNextNote();
      melodyIntervalRef.current = setInterval(playNextNote, intervalMs);
    } catch (err) {
      console.warn('Synth playback failed:', err);
    }
  }, [currentTrack, isMuted, volume, ensureAudioContext, stopSynthPlayback]);

  // Synchronize playing state with Audio element & Synth Engine
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;

    audio.volume = isMuted ? 0 : volume;

    if (currentTrack) {
      const isRealHttpUrl = currentTrack.audioUrl && (
        currentTrack.audioUrl.startsWith('http') ||
        currentTrack.audioUrl.startsWith('data:audio') ||
        currentTrack.audioUrl.startsWith('/')
      );

      if (isRealHttpUrl) {
        if (audio.src !== currentTrack.audioUrl) {
          audio.src = currentTrack.audioUrl;
          audio.load();
        }
      } else {
        // Clear media element if current track has no physical audio file
        if (audio.src) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
      }
    }

    if (isPlaying) {
      swarIntroAudio.stop();
      const hasRealAudio = audio.src && audio.src !== window.location.href && !audio.src.endsWith('/');
      if (hasRealAudio) {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              // Real song playing successfully - silence any fallback synth
              stopSynthPlayback();
            })
            .catch((err) => {
              if (err.name !== 'AbortError') {
                console.warn('Real audio stream error, falling back to acoustic synthesis:', err);
                startSynthPlayback();
              }
            });
        }
      } else {
        startSynthPlayback();
      }
    } else {
      audio.pause();
      stopSynthPlayback();
    }
  }, [isPlaying, currentTrack, isMuted, volume, startSynthPlayback, stopSynthPlayback]);

  // Progress clock timer for synthesized / procedural tracks
  useEffect(() => {
    if (!isPlaying) {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      return;
    }

    const intervalMs = 250;
    progressTimerRef.current = setInterval(() => {
      // If a real audio element is playing, its timeupdate handles currentTime
      const audio = audioElRef.current;
      if (audio && audio.src && !audio.paused && audio.currentTime > 0) {
        return;
      }

      setCurrentTime((prev) => {
        const next = prev + 0.25;
        if (duration > 0 && next >= duration) {
          nextTrack();
          return 0;
        }
        return next;
      });
    }, intervalMs);

    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [isPlaying, duration, nextTrack]);

  // Animated visualizer equalizer loop
  useEffect(() => {
    let active = true;

    const animateVisualizer = () => {
      if (!active) return;
      if (isPlaying) {
        // Generate dynamic dancing frequency bars
        const bars = Array.from({ length: 16 }, (_, i) => {
          const t = Date.now() / 200 + i * 0.4;
          const height = Math.sin(t) * 35 + Math.cos(t * 1.5) * 25 + 40;
          return Math.max(10, Math.min(100, Math.round(height)));
        });
        setVisualizerBars(bars);
      } else {
        setVisualizerBars(Array(16).fill(15));
      }
      animFrameRef.current = requestAnimationFrame(animateVisualizer);
    };

    animFrameRef.current = requestAnimationFrame(animateVisualizer);

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  // Controls with synchronous AudioContext blessing
  const play = useCallback(() => {
    ensureAudioContext();
    setIsPlaying(true);
  }, [ensureAudioContext]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    ensureAudioContext();
    setIsPlaying((p) => !p);
  }, [ensureAudioContext]);

  const playTrack = useCallback((trackOrIndex: RadioTrack | number) => {
    ensureAudioContext();
    if (typeof trackOrIndex === 'number') {
      if (trackOrIndex >= 0 && trackOrIndex < playlist.length) {
        setCurrentIndex(trackOrIndex);
        setCurrentTime(0);
        setIsPlaying(true);
      }
    } else {
      const idx = playlist.findIndex((t) => t.id === trackOrIndex.id);
      if (idx !== -1) {
        setCurrentIndex(idx);
        setCurrentTime(0);
        setIsPlaying(true);
      }
    }
  }, [playlist, ensureAudioContext]);

  const seek = useCallback((seconds: number) => {
    ensureAudioContext();
    if (audioElRef.current && audioElRef.current.src) {
      try {
        audioElRef.current.currentTime = seconds;
      } catch {}
    }
    setCurrentTime(seconds);
  }, [ensureAudioContext]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioElRef.current) {
      audioElRef.current.volume = isMuted ? 0 : clamped;
    }
    if (synthGainRef.current && synthCtxRef.current) {
      synthGainRef.current.gain.setValueAtTime(
        isMuted ? 0 : clamped * 0.28,
        synthCtxRef.current.currentTime
      );
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioElRef.current) {
        audioElRef.current.volume = next ? 0 : volume;
      }
      if (synthGainRef.current && synthCtxRef.current) {
        synthGainRef.current.gain.setValueAtTime(
          next ? 0 : volume * 0.28,
          synthCtxRef.current.currentTime
        );
      }
      return next;
    });
  }, [volume]);

  return (
    <RadioContext.Provider
      value={{
        playlist,
        currentIndex,
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        visualizerBars,
        play,
        pause,
        togglePlay,
        nextTrack,
        prevTrack,
        playTrack,
        seek,
        setVolume,
        toggleMute,
        refreshPlaylist,
      }}
    >
      {children}
    </RadioContext.Provider>
  );
};

export const useRadio = () => {
  const context = useContext(RadioContext);
  if (!context) {
    throw new Error('useRadio must be used within a RadioProvider');
  }
  return context;
};
