import React, { useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';

interface CountdownTimerProps {
  targetDate: string; // ISO date string
  label?: string;
  onExpire?: () => void;
  compact?: boolean;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

const calculateTimeRemaining = (targetDate: string): TimeRemaining => {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }

  const seconds = Math.floor((diff / 1000) % 60);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, totalMs: diff };
};

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetDate,
  label = 'Deadline in',
  onExpire,
  compact = false
}) => {
  const [timeLeft, setTimeLeft] = useState<TimeRemaining>(() => calculateTimeRemaining(targetDate));

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = calculateTimeRemaining(targetDate);
      setTimeLeft(remaining);
      if (remaining.totalMs <= 0) {
        clearInterval(timer);
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate, onExpire]);

  const isCritical = timeLeft.totalMs > 0 && timeLeft.totalMs < 24 * 60 * 60 * 1000;
  const isExpired = timeLeft.totalMs <= 0;

  if (isExpired) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-swar-muted/10 border border-swar-border text-swar-muted text-xs font-mono font-medium">
        <Clock size={13} />
        <span>Submissions closed</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div 
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-xs font-bold transition-colors ${
          isCritical 
            ? 'bg-swar-marigold/15 text-swar-marigold border border-swar-marigold/40 animate-pulse'
            : 'bg-swar-card border border-swar-border text-swar-text'
        }`}
      >
        <Clock size={12} className={isCritical ? 'text-swar-marigold' : 'text-swar-muted'} />
        <span>
          {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
          {String(timeLeft.hours).padStart(2, '0')}:
          {String(timeLeft.minutes).padStart(2, '0')}:
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
      </div>
    );
  }

  return (
    <div 
      className={`p-3.5 rounded-2xl border transition-all ${
        isCritical
          ? 'bg-swar-brass/10 border-swar-brass/50'
          : 'bg-swar-card border-swar-border'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-swar-muted flex items-center gap-1.5">
          <Clock size={12} className={isCritical ? 'text-swar-marigold animate-spin' : ''} />
          {label}
        </span>
        {isCritical && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-swar-marigold uppercase tracking-widest animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-swar-marigold" />
            Under 24h Left
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {/* Days */}
        <div className="p-2 rounded-xl bg-swar-bg/60 border border-swar-border/50">
          <span className={`block font-serif text-xl sm:text-2xl font-black ${isCritical ? 'text-swar-marigold' : 'text-swar-text'}`}>
            {String(timeLeft.days).padStart(2, '0')}
          </span>
          <span className="text-[9px] font-mono uppercase text-swar-muted">Days</span>
        </div>

        {/* Hours */}
        <div className="p-2 rounded-xl bg-swar-bg/60 border border-swar-border/50">
          <span className={`block font-serif text-xl sm:text-2xl font-black ${isCritical ? 'text-swar-marigold' : 'text-swar-text'}`}>
            {String(timeLeft.hours).padStart(2, '0')}
          </span>
          <span className="text-[9px] font-mono uppercase text-swar-muted">Hours</span>
        </div>

        {/* Minutes */}
        <div className="p-2 rounded-xl bg-swar-bg/60 border border-swar-border/50">
          <span className={`block font-serif text-xl sm:text-2xl font-black ${isCritical ? 'text-swar-marigold' : 'text-swar-text'}`}>
            {String(timeLeft.minutes).padStart(2, '0')}
          </span>
          <span className="text-[9px] font-mono uppercase text-swar-muted">Mins</span>
        </div>

        {/* Seconds */}
        <div className="p-2 rounded-xl bg-swar-bg/60 border border-swar-border/50">
          <span className={`block font-serif text-xl sm:text-2xl font-black ${isCritical ? 'text-swar-marigold animate-pulse' : 'text-swar-text'}`}>
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
          <span className="text-[9px] font-mono uppercase text-swar-muted">Secs</span>
        </div>
      </div>
    </div>
  );
};
