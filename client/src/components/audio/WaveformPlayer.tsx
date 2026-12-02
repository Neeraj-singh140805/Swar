import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, Music } from 'lucide-react';
import { swarAudio } from '../../lib/audio';

interface WaveformPlayerProps {
  trackId: string;
  title: string;
  genre?: string;
  duration?: string;
  audioKey?: string;
  url?: string;
  variant?: 'card' | 'expanded';
}

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  trackId,
  title,
  genre,
  duration = '03:15',
  audioKey = 'acoustic_guitar_fingerstyle',
  url,
  variant = 'card'
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (url) {
      const audio = new Audio(url);
      audio.crossOrigin = 'anonymous';
      audioRef.current = audio;

      const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
      const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
      };
      const handleError = () => {
        setIsPlaying(false);
      };

      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);

      return () => {
        audio.pause();
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        audioRef.current = null;
      };
    }

    // Check if another track started playing (swarAudio fallback)
    const interval = setInterval(() => {
      const status = swarAudio.getStatus();
      if (status.currentTrackId === trackId) {
        setIsPlaying(status.isPlaying);
        setCurrentTime(status.currentTime);
      } else if (isPlaying) {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    }, 250);
    return () => clearInterval(interval);
  }, [trackId, url]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (url && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        swarAudio.stop();
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    if (isPlaying) {
      swarAudio.stop();
      setIsPlaying(false);
    } else {
      swarAudio.play(
        trackId,
        audioKey,
        (time) => setCurrentTime(time),
        () => setIsPlaying(false)
      );
      setIsPlaying(true);
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Generate 16 distinct waveform bar heights for visual texture
  const barHeights = [45, 75, 30, 90, 60, 85, 40, 100, 65, 80, 35, 95, 50, 70, 45, 85];

  if (variant === 'expanded') {
    return (
      <div className="bg-swar-surface border border-swar-border rounded-xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-sm hover:border-swar-blue/40 transition-all">
        <button
          onClick={togglePlay}
          className="w-12 h-12 rounded-full bg-swar-accent text-slate-950 font-bold flex items-center justify-center hover:bg-swar-accent-hover transition-transform active:scale-95 shadow-md flex-shrink-0 cursor-pointer"
          aria-label={isPlaying ? 'Pause track' : 'Play track'}
        >
          {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
        </button>

        <div className="flex-1 w-full min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 truncate">
              <Music size={14} className="text-swar-accent flex-shrink-0" />
              <h4 className="font-semibold text-sm text-swar-text truncate">{title}</h4>
              {genre && (
                <span className="text-xs font-sans px-2.5 py-0.5 bg-swar-blue/15 text-swar-blue rounded-full font-semibold">
                  {genre}
                </span>
              )}
            </div>
            <span className="text-xs font-mono text-swar-muted flex-shrink-0">
              {isPlaying ? `${formatSeconds(currentTime)} / ${duration}` : duration}
            </span>
          </div>

          {/* Interactive animated waveform */}
          <div className="h-8 flex items-center gap-1.5 w-full bg-swar-surface-2 px-3 py-1 rounded-lg border border-swar-border/60">
            {barHeights.map((h, i) => (
              <div
                key={i}
                className={`flex-1 rounded-full transition-all duration-200 ${
                  isPlaying
                    ? 'bg-swar-blue wave-bar'
                    : 'bg-swar-border hover:bg-swar-blue/40'
                }`}
                style={{
                  height: isPlaying ? undefined : `${h}%`,
                  animationDuration: `${0.8 + (i % 5) * 0.25}s`
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Card compact variant
  return (
    <div className="mt-3 pt-3 border-t border-swar-border flex items-center gap-3">
      <button
        onClick={togglePlay}
        className="w-9 h-9 rounded-full bg-swar-accent text-slate-950 flex items-center justify-center hover:bg-swar-accent-hover transition-transform active:scale-95 shadow-sm flex-shrink-0 cursor-pointer"
        aria-label={isPlaying ? 'Pause' : 'Play preview'}
      >
        {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-medium text-swar-text truncate pr-2">{title}</span>
          <span className="font-mono text-[11px] text-swar-muted flex-shrink-0">
            {isPlaying ? formatSeconds(currentTime) : duration}
          </span>
        </div>

        {/* Mini waveform bars */}
        <div className="h-4 flex items-center gap-1 w-full">
          {barHeights.slice(0, 12).map((h, i) => (
            <div
              key={i}
              className={`flex-1 rounded-full transition-all ${
                isPlaying
                  ? 'bg-swar-blue wave-bar'
                  : 'bg-swar-border'
              }`}
              style={{
                height: isPlaying ? undefined : `${Math.max(25, h * 0.7)}%`,
                animationDuration: `${0.9 + (i % 4) * 0.2}s`
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
