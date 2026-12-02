import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  Mic, 
  Square, 
  Upload, 
  Trash2, 
  Volume2, 
  Sparkles, 
  Music2, 
  Disc3,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { swarAudio } from '../../lib/audio';

interface AudioHookPlayerProps {
  audioHookUrl?: string;
  audioHookDuration?: number;
  artistName: string;
  primaryProfession: string;
  isSelf: boolean;
  onSaveHook: (url: string, duration: number) => Promise<void>;
  onRemoveHook?: () => Promise<void>;
}

export const AudioHookPlayer: React.FC<AudioHookPlayerProps> = ({
  audioHookUrl,
  audioHookDuration = 15,
  artistName,
  primaryProfession,
  isSelf,
  onSaveHook,
  onRemoveHook
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSecondsLeft, setRecordSecondsLeft] = useState(15);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stop playback when component unmounts
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      swarAudio.stop();
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    };
  }, []);

  const togglePlayback = () => {
    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      swarAudio.stop();
      setIsPlaying(false);
      setPlaybackTime(0);
    } else {
      if (audioHookUrl) {
        if (!audioRef.current) {
          audioRef.current = new Audio(audioHookUrl);
          audioRef.current.onended = () => {
            setIsPlaying(false);
            setPlaybackTime(0);
          };
          audioRef.current.ontimeupdate = () => {
            if (audioRef.current) {
              setPlaybackTime(audioRef.current.currentTime);
            }
          };
        } else {
          audioRef.current.src = audioHookUrl;
        }
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(() => {
          // If native play fails, fallback to synthesizer
          fallbackSynthesizer();
        });
      } else {
        fallbackSynthesizer();
      }
    }
  };

  const fallbackSynthesizer = () => {
    const key = primaryProfession.toLowerCase().includes('sitar') ? 'sitar_alaap'
      : primaryProfession.toLowerCase().includes('tabla') ? 'tabla_solo'
      : primaryProfession.toLowerCase().includes('flute') ? 'bansuri_raag'
      : primaryProfession.toLowerCase().includes('producer') ? 'synth_electronic_groove'
      : 'acoustic_guitar_fingerstyle';

    swarAudio.play(
      'audio-hook-preview',
      key,
      (time) => setPlaybackTime(time),
      () => {
        setIsPlaying(false);
        setPlaybackTime(0);
      }
    );
    setIsPlaying(true);
  };

  // Start live microphone recording with 15s limit
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());

        // Convert to base64
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          setIsSaving(true);
          try {
            await onSaveHook(base64Audio, 15 - recordSecondsLeft || 15);
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 2500);
          } catch (err) {
            alert('Failed to save recorded audio hook');
          } finally {
            setIsSaving(false);
          }
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordSecondsLeft(15);

      recordIntervalRef.current = setInterval(() => {
        setRecordSecondsLeft(prev => {
          if (prev <= 1) {
            stopRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      alert('Microphone access is required to record your 15-second audio hook. ' + (err.message || ''));
    }
  };

  const stopRecording = () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // Upload an audio file (.mp3, .wav, .m4a)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 12 * 1024 * 1024) {
      alert('Audio file must be under 12MB');
      return;
    }

    setIsSaving(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Audio = reader.result as string;
        await onSaveHook(base64Audio, 15);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
      } catch (err: any) {
        alert(err.message || 'Failed to upload audio hook');
      } finally {
        setIsSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Distinct wave heights
  const bars = [40, 65, 90, 45, 80, 100, 70, 85, 55, 95, 60, 75, 50, 85, 65, 45, 90, 80, 60, 40];

  return (
    <div className="w-full rounded-2xl bg-gradient-to-r from-[var(--swar-surface)] via-[var(--swar-surface-2)] to-[var(--swar-surface)] border border-swar-border p-4 sm:p-5 shadow-lg relative overflow-hidden transition-all">
      {/* Background glow when playing */}
      {isPlaying && (
        <div className="absolute inset-0 bg-swar-accent/5 pointer-events-none animate-pulse" />
      )}

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
        {/* Left: Play button & Track Info */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={togglePlayback}
            className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-all cursor-pointer shadow-md shrink-0 active:scale-95 ${
              isPlaying
                ? 'bg-swar-accent text-slate-950 ring-4 ring-swar-accent/20'
                : 'bg-swar-surface-2 hover:bg-swar-accent hover:text-slate-950 text-swar-accent border border-swar-border'
            }`}
            title={isPlaying ? 'Pause audio hook' : 'Play 15-second signature hook'}
            aria-label={isPlaying ? 'Pause hook' : 'Play hook'}
          >
            {isPlaying ? (
              <Pause size={22} className="fill-current" />
            ) : (
              <Play size={22} className="fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-swar-accent/15 text-swar-accent text-[10px] font-mono font-bold uppercase tracking-wider">
                <Disc3 size={11} className={isPlaying ? 'animate-spin' : ''} />
                15-Second Hook
              </span>
              {audioHookUrl ? (
                <span className="text-[10px] font-mono text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 size={11} /> Master Audio
                </span>
              ) : (
                <span className="text-[10px] font-mono text-swar-muted">
                  Acoustic Signature
                </span>
              )}
            </div>

            <h3 className="font-serif font-bold text-sm sm:text-base text-swar-text truncate mt-0.5">
              {artistName}’s Sound Signature
            </h3>
            <p className="text-xs text-swar-muted truncate">
              {primaryProfession} &middot; 0:{Math.floor(playbackTime).toString().padStart(2, '0')} / 0:15
            </p>
          </div>
        </div>

        {/* Center: Interactive Waveform Display */}
        <div className="flex-1 w-full md:max-w-md flex items-center gap-1 h-9 px-2">
          {bars.map((height, i) => {
            const activeThreshold = (i / bars.length) * 15;
            const isBarActive = isPlaying && playbackTime >= activeThreshold;
            return (
              <div
                key={i}
                className="flex-1 flex items-center justify-center h-full"
              >
                <div
                  className={`w-full rounded-full transition-all duration-150 ${
                    isBarActive
                      ? 'bg-swar-brass'
                      : isPlaying
                      ? 'bg-swar-burgundy/60'
                      : 'bg-swar-border/70 hover:bg-swar-muted'
                  }`}
                  style={{
                    height: isPlaying ? `${Math.max(15, (height * (isBarActive ? 1 : 0.6)))}%` : `${height * 0.45}%`
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Right: Actions (Self editing & Controls) */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          {isSelf ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              {isRecording ? (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 animate-pulse shadow-md cursor-pointer"
                >
                  <Square size={13} className="fill-current" />
                  <span>Stop ({recordSecondsLeft}s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={isSaving}
                  className="px-3 py-2 rounded-xl bg-swar-surface-2 hover:bg-swar-surface text-swar-text text-xs font-semibold border border-swar-border flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
                  title="Record 15-second hook from your microphone"
                >
                  <Mic size={14} className="text-swar-accent" />
                  <span className="hidden sm:inline">Record 15s</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSaving || isRecording}
                className="px-3 py-2 rounded-xl bg-swar-surface-2 hover:bg-swar-surface text-swar-text text-xs font-semibold border border-swar-border flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
                title="Upload audio file (.wav, .mp3, .m4a)"
              >
                <Upload size={14} className="text-swar-blue" />
                <span className="hidden sm:inline">Upload Audio</span>
              </button>

              {audioHookUrl && onRemoveHook && (
                <button
                  type="button"
                  onClick={onRemoveHook}
                  disabled={isSaving || isRecording}
                  className="p-2 rounded-xl bg-swar-surface-2 hover:bg-rose-500/10 text-swar-muted hover:text-rose-500 border border-swar-border transition-colors cursor-pointer"
                  title="Remove custom audio hook"
                >
                  <Trash2 size={14} />
                </button>
              )}

              {saveSuccess && (
                <span className="text-[11px] font-mono text-emerald-500 font-bold animate-in fade-in">
                  Saved!
                </span>
              )}
              {isSaving && (
                <span className="text-[11px] font-mono text-swar-accent flex items-center gap-1">
                  <RefreshCw size={12} className="animate-spin" /> Saving...
                </span>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1 text-xs text-swar-muted font-mono">
              <Sparkles size={13} className="text-swar-accent" />
              <span>Preview Hook</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
