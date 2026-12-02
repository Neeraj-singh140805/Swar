import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Play, Pause, Heart, CheckCircle2, User as UserIcon, Sparkles } from 'lucide-react';
import { Entry } from '../types';
import { stageService } from '../stageService';

interface EntryCardProps {
  entry: Entry;
  isPlaying?: boolean;
  onTogglePlay?: (entry: Entry) => void;
  onVoteSuccess?: (entry: Entry, newVotesCount: number) => void;
  showRank?: boolean;
}

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  isPlaying = false,
  onTogglePlay,
  onVoteSuccess,
  showRank = false
}) => {
  const [hasVoted, setHasVoted] = useState(entry.hasVoted || stageService.hasVoted(entry.id));
  const [votesCount, setVotesCount] = useState(entry.votesCount);
  const [votingLoading, setVotingLoading] = useState(false);
  const [votePopping, setVotePopping] = useState(false);

  const handleVote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (votingLoading) return;

    setVotingLoading(true);
    setVotePopping(true);

    try {
      const res = await stageService.voteEntry(entry.id);
      if (res.success) {
        setHasVoted(true);
        setVotesCount(res.votesCount);
        onVoteSuccess?.(entry, res.votesCount);

        // Fire festive marigold confetti bursts from button location
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = (rect.left + rect.width / 2) / window.innerWidth;
        const y = (rect.top + rect.height / 2) / window.innerHeight;

        confetti({
          particleCount: 28,
          spread: 60,
          origin: { x, y },
          colors: ['#F2A33A', '#FFA451', '#183B2B', '#E68924'],
          disableForReducedMotion: true
        });
      }
    } catch {
      // Handled silently
    } finally {
      setVotingLoading(false);
      setTimeout(() => setVotePopping(false), 400);
    }
  };

  return (
    <div className="group p-4 sm:p-5 rounded-2xl bg-swar-card border border-swar-border hover:border-swar-marigold/60 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Top Artist Bar */}
        <div className="flex items-center justify-between mb-3.5">
          <Link 
            to={`/explore/${entry.artistUsername}`}
            className="flex items-center gap-2.5 min-w-0 group/artist"
          >
            <div className="relative flex-shrink-0">
              <img
                src={entry.artistAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                alt={entry.artistName}
                className="w-9 h-9 rounded-full object-cover border border-swar-border"
              />
              {showRank && entry.rank && (
                <span className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[10px] font-bold font-serif flex items-center justify-center text-white ${
                  entry.rank === 1 ? 'bg-swar-marigold' : entry.rank === 2 ? 'bg-slate-400' : 'bg-amber-700'
                }`}>
                  #{entry.rank}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <h4 className="font-serif font-bold text-xs sm:text-sm text-swar-text group-hover/artist:text-swar-marigold transition-colors truncate">
                {entry.artistName}
              </h4>
              <p className="text-[10px] font-mono text-swar-muted truncate">
                @{entry.artistUsername} {entry.artistProfession ? `• ${entry.artistProfession}` : ''}
              </p>
            </div>
          </Link>

          {/* Timestamp / Duration */}
          <span className="text-[10px] font-mono text-swar-muted flex-shrink-0">
            {entry.duration}
          </span>
        </div>

        {/* Track Title & Optional description */}
        <div className="mb-3">
          <h3 className="font-serif font-bold text-sm sm:text-base text-swar-text truncate">
            {entry.title}
          </h3>
          {entry.description && (
            <p className="text-xs text-swar-muted line-clamp-2 mt-1 leading-relaxed">
              {entry.description}
            </p>
          )}
        </div>

        {/* Interactive Waveform Strip */}
        <div 
          onClick={() => onTogglePlay?.(entry)}
          className="relative h-12 w-full my-2.5 rounded-xl bg-swar-bg/60 border border-swar-border/60 p-2 flex items-center gap-1 cursor-pointer overflow-hidden group/wave"
          title="Click to preview track"
        >
          {/* Waveform Bars */}
          <div className="flex items-center justify-between w-full h-full gap-[3px]">
            {entry.waveform.map((bar, i) => {
              const heightPct = Math.max(15, Math.min(100, Math.round(bar * 100)));
              return (
                <div
                  key={i}
                  className={`w-full rounded-full transition-all duration-150 ${
                    isPlaying 
                      ? 'bg-swar-marigold animate-pulse' 
                      : 'bg-swar-text/30 group-hover/wave:bg-swar-marigold/70'
                  }`}
                  style={{
                    height: `${heightPct}%`,
                    animationDelay: `${(i % 5) * 80}ms`
                  }}
                />
              );
            })}
          </div>

          {/* Play/Pause overlay button */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-2xs opacity-0 group-hover/wave:opacity-100 transition-opacity">
            <div className="w-8 h-8 rounded-full bg-swar-marigold text-white flex items-center justify-center shadow-md">
              {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between pt-3 border-t border-swar-border/60 mt-1">
        {/* Play toggle */}
        <button
          onClick={() => onTogglePlay?.(entry)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            isPlaying
              ? 'bg-swar-brass text-[#171614]'
              : 'bg-swar-surface hover:bg-swar-brass/15 text-swar-text'
          }`}
        >
          {isPlaying ? (
            <>
              <Pause size={12} fill="currentColor" />
              <span>Playing</span>
            </>
          ) : (
            <>
              <Play size={12} fill="currentColor" className="ml-0.5" />
              <span>Preview</span>
            </>
          )}
        </button>

        {/* Pop-animated Vote Button */}
        <motion.button
          onClick={handleVote}
          animate={votePopping ? { scale: [1, 1.25, 0.95, 1] } : {}}
          transition={{ duration: 0.35 }}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
            hasVoted
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-500 shadow-xs'
              : 'bg-swar-card border-swar-border hover:border-swar-marigold text-swar-text'
          }`}
          title={hasVoted ? 'You voted for this entry' : 'Vote for this entry'}
        >
          <Heart 
            size={13} 
            className={`transition-colors ${hasVoted ? 'fill-rose-500 text-rose-500' : 'text-swar-muted'}`} 
          />
          <span className="font-mono font-bold text-xs">{votesCount}</span>
          <span className="hidden sm:inline text-[11px] font-normal opacity-80">
            {hasVoted ? 'Voted' : 'Vote'}
          </span>
        </motion.button>
      </div>
    </div>
  );
};
