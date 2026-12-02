import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Upload, 
  Download, 
  Sliders, 
  Volume2, 
  Check, 
  Sparkles, 
  AlertCircle, 
  RotateCcw, 
  Layers, 
  Send,
  Radio,
  FileCheck2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { soundFx } from '../../lib/soundFx';
import { stageService } from '../../features/stage/stageService';

interface RecordATakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetContext?: 'riyaz' | 'challenge' | 'studio' | 'general';
  targetChallengeId?: string;
  targetProjectId?: string;
  onTakeRecorded?: (audioBlob: Blob, base64Url: string) => void;
}

export const RecordATakeModal: React.FC<RecordATakeModalProps> = ({
  isOpen,
  onClose,
  targetContext = 'general',
  targetChallengeId,
  targetProjectId,
  onTakeRecorded
}) => {
  const { user } = useAuth();

  const [phase, setPhase] = useState<'idle' | 'countin' | 'recording' | 'review'>('idle');
  const [countInValue, setCountInValue] = useState<number>(3);
  const [recordSecs, setRecordSecs] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [base64Audio, setBase64Audio] = useState<string | null>(null);
  
  // Backing drone option
  const [tanpuraSa, setTanpuraSa] = useState<string>('C#');
  const [enableDrone, setEnableDrone] = useState<boolean>(true);

  // Playback state
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);

  // Submitting state
  const [takeTitle, setTakeTitle] = useState<string>('Take 1 - Live Vocal');
  const [takeRole, setTakeRole] = useState<string>('Vocals');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const countInTimerRef = useRef<any>(null);
  const recordTimerRef = useRef<any>(null);
  const animFrameRef = useRef<number | null>(null);
  const droneOscRef = useRef<OscillatorNode | null>(null);
  const droneGainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const stopAllAudio = () => {
    if (countInTimerRef.current) clearInterval(countInTimerRef.current);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    stopDrone();

    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const startDrone = (ctx: AudioContext, note: string) => {
    try {
      const freqs: { [key: string]: number } = {
        'C': 130.81,
        'C#': 138.59,
        'D': 146.83,
        'D#': 155.56,
        'E': 164.81
      };
      const rootFreq = freqs[note] || 138.59;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(rootFreq, ctx.currentTime);

      // Low pass filter to make warm acoustic drone
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, ctx.currentTime);

      gain.gain.setValueAtTime(0.04, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      droneOscRef.current = osc;
      droneGainRef.current = gain;
    } catch {
      // Ignore drone synthesis failures
    }
  };

  const stopDrone = () => {
    if (droneOscRef.current) {
      try {
        droneOscRef.current.stop();
        droneOscRef.current.disconnect();
      } catch {}
      droneOscRef.current = null;
    }
  };

  const handleStartCountIn = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: true
        }
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      setPhase('countin');
      setCountInValue(3);
      soundFx.playClick();

      let val = 3;
      countInTimerRef.current = setInterval(() => {
        val -= 1;
        setCountInValue(val);
        soundFx.playClick();

        if (val <= 0) {
          clearInterval(countInTimerRef.current!);
          startRecording(stream, ctx);
        }
      }, 900);

    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError('Microphone permission was denied. Please allow microphone access in your browser to record a take.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMicError('No microphone hardware was detected on this device.');
      } else {
        setMicError('Could not access microphone: ' + (err.message || 'Unknown error'));
      }
    }
  };

  const startRecording = (stream: MediaStream, ctx: AudioContext) => {
    audioChunksRef.current = [];
    setRecordSecs(0);
    setPhase('recording');
    soundFx.playChime();

    if (enableDrone) {
      startDrone(ctx, tanpuraSa);
    }

    // Connect analyzer for live waveform & VU level
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const drawMeter = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const avg = sum / dataArray.length;
      setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));

      // Render waveform to canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const cCtx = canvas.getContext('2d');
        if (cCtx) {
          cCtx.clearRect(0, 0, canvas.width, canvas.height);
          const barWidth = (canvas.width / dataArray.length) * 2;
          let x = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const barHeight = (dataArray[i] / 255) * canvas.height;
            cCtx.fillStyle = '#F2A33A';
            cCtx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);
            x += barWidth;
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(drawMeter);
    };
    drawMeter();

    // Start MediaRecorder
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
    } catch {
      recorder = new MediaRecorder(stream);
    }
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        audioChunksRef.current.push(e.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      setAudioBlob(blob);
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      // Convert to base64 for API upload
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = reader.result as string;
        setBase64Audio(b64);
        if (onTakeRecorded) {
          onTakeRecorded(blob, b64);
        }
      };
      reader.readAsDataURL(blob);

      stream.getTracks().forEach(t => t.stop());
    };

    recorder.start(100);

    // Recording duration counter
    recordTimerRef.current = setInterval(() => {
      setRecordSecs(s => s + 1);
    }, 1000);
  };

  const handleStopRecording = () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    stopDrone();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }

    setPhase('review');
    soundFx.playChime();
  };

  const handleTogglePreview = () => {
    if (!audioUrl) return;
    if (isPlayingPreview) {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio(audioUrl);
        previewAudioRef.current.onended = () => setIsPlayingPreview(false);
      }
      previewAudioRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleRetake = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setAudioUrl(null);
    setAudioBlob(null);
    setBase64Audio(null);
    setRecordSecs(0);
    setPhase('idle');
  };

  // Submit as project stem
  const handleSaveToProject = async () => {
    if (!targetProjectId || !base64Audio) {
      alert('No target collaboration project specified. You can download the take as lossless audio below.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.addCollabStem(targetProjectId, {
        name: takeTitle.trim(),
        role: takeRole,
        version: 'v1',
        url: base64Audio,
        size: `${Math.max(1, Math.round((audioBlob?.size || 1024 * 1024) / (1024 * 1024)))} MB`
      });
      confetti({ particleCount: 50, spread: 60 });
      soundFx.playChime();
      setSubmitSuccess('Stem saved to your session!');
      setTimeout(() => onClose(), 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to save stem');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit take directly to challenge
  const handleSubmitToChallenge = async () => {
    if (!targetChallengeId || !base64Audio) {
      alert('No recorded audio found to submit to challenge.');
      return;
    }
    setIsSubmitting(true);
    try {
      await stageService.submitEntry(targetChallengeId, {
        title: takeTitle.trim(),
        audioUrl: base64Audio,
        duration: `${Math.floor(recordSecs / 60)}:${(recordSecs % 60).toString().padStart(2, '0')}`,
        description: `Live acoustic take (${takeRole}) recorded via SWAR Studio.`
      });
      confetti({ particleCount: 60, spread: 70 });
      soundFx.playChime();
      setSubmitSuccess('Take submitted to challenge entry pool!');
      setTimeout(() => onClose(), 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to submit take to challenge');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden p-6 sm:p-8"
        role="dialog"
        aria-labelledby="record-take-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Mic size={20} />
            </div>
            <div>
              <h3 id="record-take-title" className="font-serif font-bold text-lg text-[var(--text)]">
                Record a Take
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Lossless studio recording over classical drone or loop
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopAllAudio();
              onClose();
            }}
            className="p-2 rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card)] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error Alert */}
        {micError && (
          <div className="my-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{micError}</span>
          </div>
        )}

        {/* PHASE 1: IDLE / CONFIGURATION */}
        {phase === 'idle' && (
          <div className="py-6 space-y-6">
            {/* Drone backing control */}
            <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text)] flex items-center gap-1.5">
                  <Volume2 size={14} className="text-[var(--accent)]" />
                  Tanpura Drone Backing
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableDrone}
                    onChange={(e) => setEnableDrone(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--accent)]"></div>
                </label>
              </div>

              {enableDrone && (
                <div className="pt-2 flex items-center gap-2">
                  <span className="text-[11px] text-[var(--muted)]">Sa Root:</span>
                  {['C', 'C#', 'D', 'D#', 'E'].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTanpuraSa(n)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                        tanpuraSa === n
                          ? 'bg-[var(--accent)] text-slate-950'
                          : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Take Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Take Title</label>
                <input
                  type="text"
                  value={takeTitle}
                  onChange={(e) => setTakeTitle(e.target.value)}
                  placeholder="e.g. Lead Sitar take 1"
                  className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Instrument / Role</label>
                <select
                  value={takeRole}
                  onChange={(e) => setTakeRole(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="Vocals">Vocals</option>
                  <option value="Strings">Sitar / Sarod / Strings</option>
                  <option value="Flute">Bansuri / Flute</option>
                  <option value="Percussion">Tabla / Percussion</option>
                  <option value="Harmonium">Harmonium / Keys</option>
                  <option value="Beats">Acoustic Strum / Beats</option>
                </select>
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleStartCountIn}
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
              >
                <Mic size={16} />
                <span>Start Take (3-Sec Count-in)</span>
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: COUNT-IN PULSE */}
        {phase === 'countin' && (
          <div className="py-12 text-center space-y-4 animate-in fade-in-50">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent)]">
              Get Ready
            </span>
            <div className="w-24 h-24 mx-auto rounded-full bg-[var(--accent)]/15 border-2 border-[var(--accent)] flex items-center justify-center font-serif font-black text-4xl text-[var(--accent)] animate-pulse">
              {countInValue}
            </div>
            <p className="text-xs text-[var(--muted)]">Take starts in {countInValue}...</p>
          </div>
        )}

        {/* PHASE 3: RECORDING LIVE */}
        {phase === 'recording' && (
          <div className="py-6 space-y-5 animate-in fade-in-50 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
              <span className="font-mono font-bold text-rose-400 text-sm tracking-wider">
                RECORDING LIVE
              </span>
            </div>

            <div className="font-mono text-3xl font-black text-[var(--text)]">
              {Math.floor(recordSecs / 60)}:{(recordSecs % 60).toString().padStart(2, '0')}
            </div>

            {/* Waveform Canvas */}
            <div className="h-20 w-full rounded-2xl bg-[var(--card)] border border-[var(--border)] overflow-hidden p-2 flex items-center justify-center">
              <canvas ref={canvasRef} width={420} height={70} className="w-full h-full" />
            </div>

            {/* VU Meter */}
            <div className="space-y-1 max-w-xs mx-auto">
              <div className="flex justify-between text-[10px] font-mono text-[var(--muted)]">
                <span>Signal Level</span>
                <span>{micLevel}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--card)] overflow-hidden border border-[var(--border)]">
                <div 
                  className={`h-full transition-all duration-75 ${
                    micLevel > 85 ? 'bg-rose-500' : micLevel > 65 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleStopRecording}
              className="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
            >
              <Square size={16} className="fill-current" />
              <span>Stop & Review Take</span>
            </button>
          </div>
        )}

        {/* PHASE 4: REVIEW & ACTIONS */}
        {phase === 'review' && (
          <div className="py-5 space-y-5 animate-in fade-in-50">
            {submitSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                <Check size={16} />
                <span>{submitSuccess}</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] flex items-center justify-between gap-4">
              <div>
                <h5 className="font-serif font-bold text-sm text-[var(--text)]">{takeTitle}</h5>
                <span className="text-[11px] font-mono text-[var(--muted)]">
                  Duration: {Math.floor(recordSecs / 60)}:{(recordSecs % 60).toString().padStart(2, '0')} • {takeRole}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePreview}
                  className="p-3 rounded-xl bg-[var(--accent)] text-slate-950 font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md active:scale-95"
                >
                  {isPlayingPreview ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {targetContext === 'challenge' && targetChallengeId ? (
                <button
                  type="button"
                  onClick={handleSubmitToChallenge}
                  disabled={isSubmitting}
                  className="p-3 rounded-xl bg-[var(--accent)] text-slate-950 font-bold text-xs hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Sparkles size={14} />
                  <span>{isSubmitting ? 'Submitting Take...' : 'Submit to Challenge'}</span>
                </button>
              ) : null}

              {targetContext === 'studio' || targetProjectId ? (
                <button
                  type="button"
                  onClick={handleSaveToProject}
                  disabled={isSubmitting}
                  className="p-3 rounded-xl bg-[var(--accent)] text-slate-950 font-bold text-xs hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Layers size={14} />
                  <span>{isSubmitting ? 'Saving Stem...' : 'Save as Stem to Project'}</span>
                </button>
              ) : null}

              {audioUrl && (
                <a
                  href={audioUrl}
                  download={`${takeTitle.toLowerCase().replace(/\s+/g, '-')}.webm`}
                  className="p-3 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--text)] font-semibold text-xs hover:border-[var(--accent)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download size={14} />
                  <span>Download Audio (.webm)</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleRetake}
                className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Discard & Retake</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
