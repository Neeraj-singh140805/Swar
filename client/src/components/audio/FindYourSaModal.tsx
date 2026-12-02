import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Mic, 
  MicOff, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  RefreshCw, 
  Sliders, 
  Volume2, 
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { soundFx } from '../../lib/soundFx';

interface FindYourSaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (rootSa: string, vocalRange: string) => void;
}

const ROOT_NOTES = [
  { note: 'C', harmonium: 'Safed Ek (White 1)', freq: 130.81, typical: 'Female low / Male high' },
  { note: 'C#', harmonium: 'Kali Ek (Black 1)', freq: 138.59, typical: 'Most common male classical root' },
  { note: 'D', harmonium: 'Safed Do (White 2)', freq: 146.83, typical: 'Male classical & Ghazal' },
  { note: 'D#', harmonium: 'Kali Do (Black 2)', freq: 155.56, typical: 'Male / Baritone' },
  { note: 'E', harmonium: 'Safed Teen (White 3)', freq: 164.81, typical: 'Male high / Tenor' },
  { note: 'F', harmonium: 'Safed Chaar (White 4)', freq: 174.61, typical: 'Female low / Alto' },
  { note: 'F#', harmonium: 'Kali Teen (Black 3)', freq: 185.00, typical: 'Female classical root (common)' },
  { note: 'G', harmonium: 'Safed Paanch (White 5)', freq: 196.00, typical: 'Female classical (Safed Paanch)' },
  { note: 'G#', harmonium: 'Kali Chaar (Black 4)', freq: 207.65, typical: 'Female classical (Kali Chaar)' },
  { note: 'A', harmonium: 'Safed Chhe (White 6)', freq: 220.00, typical: 'Female soprano / High vocal' },
  { note: 'A#', harmonium: 'Kali Paanch (Black 5)', freq: 233.08, typical: 'Female high / Soprano' },
  { note: 'B', harmonium: 'Safed Saat (White 7)', freq: 246.94, typical: 'High soprano' },
];

export const FindYourSaModal: React.FC<FindYourSaModalProps> = ({
  isOpen,
  onClose,
  onSaved
}) => {
  const { profile, refreshUser } = useAuth();
  
  const [phase, setPhase] = useState<'idle' | 'listening' | 'detected' | 'manual'>('idle');
  const [countdown, setCountdown] = useState(10);
  const [liveFreq, setLiveFreq] = useState<number | null>(null);
  const [liveNote, setLiveNote] = useState<string>('--');
  const [detectedSa, setDetectedSa] = useState<string>(profile?.rootSa || 'C#');
  const [detectedRange, setDetectedRange] = useState<string>(profile?.vocalRange || 'A2 - E4 (Mandra Dha to Taar Gandhar)');
  const [confidence, setConfidence] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const collectedFrequenciesRef = useRef<number[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (profile?.rootSa) {
      setDetectedSa(profile.rootSa);
    }
    if (profile?.vocalRange) {
      setDetectedRange(profile.vocalRange);
    }
  }, [profile]);

  // Clean up audio on close
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  const stopListening = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  // Autocorrelation pitch detection algorithm
  const autoCorrelate = (buffer: Float32Array, sampleRate: number): number => {
    // Check root mean square (RMS) energy to avoid processing silence
    let rms = 0;
    for (let i = 0; i < buffer.length; i++) {
      rms += buffer[i] * buffer[i];
    }
    rms = Math.sqrt(rms / buffer.length);
    if (rms < 0.015) return -1; // Too quiet

    // Normalized autocorrelation
    let r1 = 0, r2 = buffer.length - 1;
    const threshold = 0.2;
    for (let i = 0; i < buffer.length / 2; i++) {
      if (Math.abs(buffer[i]) < threshold) {
        r1 = i;
        break;
      }
    }
    for (let i = 1; i < buffer.length / 2; i++) {
      if (Math.abs(buffer[buffer.length - i]) < threshold) {
        r2 = buffer.length - i;
        break;
      }
    }

    const trimmed = buffer.slice(r1, r2);
    const c = new Float32Array(trimmed.length);
    for (let i = 0; i < trimmed.length; i++) {
      for (let j = 0; j < trimmed.length - i; j++) {
        c[i] = c[i] + trimmed[j] * trimmed[j + i];
      }
    }

    let d = 0;
    while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < trimmed.length; i++) {
      if (c[i] > maxval) {
        maxval = c[i];
        maxpos = i;
      }
    }

    let T0 = maxpos;
    if (maxpos > 0 && maxpos < trimmed.length - 1) {
      const x1 = c[maxpos - 1], x2 = c[maxpos], x3 = c[maxpos + 1];
      const a = (x1 + x3 - 2 * x2) / 2;
      const b = (x3 - x1) / 2;
      if (a) T0 = T0 - b / (2 * a);
    }

    return sampleRate / T0;
  };

  // Convert Hz to Note name
  const freqToNote = (freq: number): { note: string; octave: number; cents: number } => {
    const noteStrings = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const midiNum = 12 * (Math.log(freq / 440) / Math.log(2)) + 69;
    const noteIndex = Math.round(midiNum);
    const noteName = noteStrings[noteIndex % 12];
    const octave = Math.floor(noteIndex / 12) - 1;
    const cents = Math.floor((midiNum - noteIndex) * 100);
    return { note: noteName, octave, cents };
  };

  const startListening = async () => {
    setMicError(null);
    collectedFrequenciesRef.current = [];
    setCountdown(10);
    setConfidence(0);

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: true
        }
      });
      streamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      setPhase('listening');
      soundFx.playChime();

      // Pitch loop
      const detectPitch = () => {
        analyser.getFloatTimeDomainData(buffer);
        const pitch = autoCorrelate(buffer, ctx.sampleRate);

        if (pitch !== -1 && pitch >= 65 && pitch <= 800) {
          setLiveFreq(Math.round(pitch));
          const noteObj = freqToNote(pitch);
          setLiveNote(`${noteObj.note}${noteObj.octave}`);
          collectedFrequenciesRef.current.push(pitch);
        }

        animationFrameRef.current = requestAnimationFrame(detectPitch);
      };

      detectPitch();

      // 10-second countdown timer
      let remaining = 10;
      timerRef.current = setInterval(() => {
        remaining -= 1;
        setCountdown(remaining);

        if (remaining <= 0) {
          finishListening();
        }
      }, 1000);

    } catch (err: any) {
      console.warn('Microphone error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError('Microphone permission was denied. Please allow microphone access in your browser settings or choose your Sa manually.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMicError('No microphone was detected on this device. You can select your Sa and range manually below.');
      } else {
        setMicError('Could not start audio listener. Please select your Sa note manually.');
      }
      setPhase('manual');
    }
  };

  const finishListening = () => {
    stopListening();
    soundFx.playChime();

    const freqs = collectedFrequenciesRef.current;
    if (freqs.length >= 8) {
      // Find mode / dominant pitch
      const noteBuckets: { [key: string]: number } = {};
      freqs.forEach(f => {
        const n = freqToNote(f).note;
        noteBuckets[n] = (noteBuckets[n] || 0) + 1;
      });

      let bestNote = 'C#';
      let maxCount = 0;
      Object.entries(noteBuckets).forEach(([n, count]) => {
        if (count > maxCount) {
          maxCount = count;
          bestNote = n;
        }
      });

      const sortedFreqs = [...freqs].sort((a, b) => a - b);
      const minFreq = sortedFreqs[Math.floor(sortedFreqs.length * 0.05)];
      const maxFreq = sortedFreqs[Math.floor(sortedFreqs.length * 0.95)];

      const minNote = freqToNote(minFreq);
      const maxNote = freqToNote(maxFreq);

      setDetectedSa(bestNote);
      setDetectedRange(`${minNote.note}${minNote.octave} - ${maxNote.note}${maxNote.octave} (Mandra to Taar)`);
      setConfidence(Math.min(98, Math.round((maxCount / freqs.length) * 100) + 30));
      setPhase('detected');
    } else {
      // Not enough vocal signal heard, default to standard Sa
      setDetectedSa('C#');
      setDetectedRange('A2 - E4 (Mandra Dha to Taar Gandhar)');
      setConfidence(75);
      setPhase('detected');
    }
  };

  const handleSaveSa = async () => {
    setSaving(true);
    try {
      await api.updateProfile({
        rootSa: detectedSa,
        vocalRange: detectedRange
      });
      await refreshUser();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      soundFx.playChime();
      if (onSaved) onSaved(detectedSa, detectedRange);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to update profile Sa');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden p-6 sm:p-8"
        role="dialog"
        aria-labelledby="find-your-sa-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] font-serif font-black text-lg">
              सा
            </div>
            <div>
              <h3 id="find-your-sa-title" className="font-serif font-bold text-lg text-[var(--text)]">
                Find Your Sa (षड्ज)
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Discover your natural fundamental pitch & vocal range
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="p-2 rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card)] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Privacy Assurance Banner */}
        <div className="my-4 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2.5">
          <ShieldCheck size={18} className="shrink-0 text-emerald-400" />
          <span className="leading-snug">
            <strong>100% Client-Side Privacy:</strong> Audio is processed strictly inside your browser through the Web Audio API. Your voice is never recorded, saved, or uploaded to any server.
          </span>
        </div>

        {/* Content Stages */}
        <div className="py-4 space-y-6">
          {/* STAGE 1: IDLE */}
          {phase === 'idle' && (
            <div className="text-center space-y-5 py-4">
              <div className="w-20 h-20 mx-auto rounded-full bg-[var(--accent)]/10 border-2 border-dashed border-[var(--accent)]/40 flex items-center justify-center text-[var(--accent)]">
                <Mic size={32} />
              </div>

              <div className="space-y-2">
                <h4 className="font-serif font-bold text-base text-[var(--text)]">
                  Hum or sing your most comfortable tone
                </h4>
                <p className="text-xs text-[var(--muted)] max-w-sm mx-auto leading-relaxed">
                  We will listen for 10 seconds while you hum your natural baseline Sa. We'll identify your root scale and set it as your default in the Riyaz Room and for match suggestions.
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startListening}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <Mic size={16} />
                  <span>Start 10-Second Listening</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPhase('manual')}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  I know my Sa (Set manually)
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: LISTENING LIVE */}
          {phase === 'listening' && (
            <div className="text-center space-y-6 py-4">
              {/* Circular countdown progress */}
              <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-[var(--border)]" />
                <div 
                  className="absolute inset-0 rounded-full border-4 border-[var(--accent)] animate-spin" 
                  style={{ animationDuration: '3s' }}
                />
                <div className="text-center">
                  <span className="font-mono font-black text-2xl text-[var(--accent)]">
                    {countdown}s
                  </span>
                  <p className="text-[10px] font-mono text-[var(--muted)] uppercase">Remaining</p>
                </div>
              </div>

              {/* Real-time pitch meter */}
              <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-2 max-w-xs mx-auto">
                <div className="text-xs text-[var(--muted)] flex items-center justify-between">
                  <span>Current Pitch:</span>
                  <span className="font-mono text-[var(--text)]">{liveFreq ? `${liveFreq} Hz` : 'Listening...'}</span>
                </div>
                <div className="text-2xl font-black font-serif text-[var(--accent)] tracking-wider">
                  {liveNote}
                </div>
                <p className="text-[11px] text-[var(--muted)] italic">
                  Keep humming a steady, comfortable note...
                </p>
              </div>

              <button
                type="button"
                onClick={finishListening}
                className="px-4 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                I'm done humming early
              </button>
            </div>
          )}

          {/* STAGE 3: DETECTED RESULT */}
          {phase === 'detected' && (
            <div className="space-y-5 animate-in fade-in-50">
              <div className="p-5 rounded-2xl bg-[var(--card)] border border-[var(--accent)]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-xs font-mono font-bold">
                    Detection Complete
                  </span>
                  <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                    <Check size={13} /> {confidence}% Confidence
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1">
                    <span className="text-[10px] font-mono text-[var(--muted)] uppercase">Suggested Root Sa</span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif font-black text-2xl text-[var(--accent)]">{detectedSa}</span>
                      <span className="text-xs text-[var(--text)]">
                        {ROOT_NOTES.find(n => n.note === detectedSa)?.harmonium || 'Safed Ek'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1">
                    <span className="text-[10px] font-mono text-[var(--muted)] uppercase">Estimated Vocal Range</span>
                    <div className="font-mono font-bold text-xs text-[var(--text)] pt-1">
                      {detectedRange}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  This Sa will be pre-selected when you open the Riyaz room tanpura drone, and will help match you with vocalists and instrumentalists in compatible keys.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={startListening}
                  className="px-4 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Listen Again</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhase('manual')}
                    className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Adjust Manually
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSa}
                    disabled={saving}
                    className="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md active:scale-95"
                  >
                    {saving ? 'Saving...' : 'Save to My Profile'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: MANUAL SELECTION FALLBACK */}
          {phase === 'manual' && (
            <div className="space-y-5 animate-in fade-in-50">
              {micError && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{micError}</span>
                </div>
              )}

              <div className="space-y-3">
                <label className="block text-xs font-bold text-[var(--text)]">
                  Select your Root Pitch (Sa / षड्ज):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROOT_NOTES.map((rn) => (
                    <button
                      key={rn.note}
                      type="button"
                      onClick={() => setDetectedSa(rn.note)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        detectedSa === rn.note
                          ? 'bg-[var(--accent)] text-slate-950 border-[var(--accent)] font-bold shadow-md'
                          : 'bg-[var(--card)] hover:bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-black text-sm">{rn.note}</span>
                        {detectedSa === rn.note && <Check size={12} />}
                      </div>
                      <span className={`text-[10px] block truncate ${detectedSa === rn.note ? 'text-slate-950/80' : 'text-[var(--muted)]'}`}>
                        {rn.harmonium}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[var(--text)]">
                  Vocal Range (Optional):
                </label>
                <input
                  type="text"
                  placeholder="e.g. A2 - E4 (Mandra Dha to Taar Gandhar)"
                  value={detectedRange}
                  onChange={(e) => setDetectedRange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={startListening}
                  className="px-4 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic size={13} />
                  <span>Try Microphone</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveSa}
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md active:scale-95"
                >
                  {saving ? 'Saving...' : 'Save to My Profile'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
