import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  Heart, 
  UserPlus, 
  UserCheck, 
  Send, 
  CheckCircle2, 
  Play, 
  Pause, 
  User as UserIcon,
  Trophy 
} from 'lucide-react';
import { MusicianProfile } from '../../../../shared/types';
import { useAudioEngine } from '../../context/AudioContext';
import { useSavedArtists } from '../../context/SavedArtistsContext';
import { api, tokenStorage } from '../../lib/api';
import { TiltCard } from '../common/TiltCard';
import { BadgePill } from '../../features/stage/components/BadgePill';

function getInitials(name?: string, username?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (username && username.trim()) {
    return username.trim().slice(0, 2).toUpperCase();
  }
  return 'A';
}

interface ShowcaseArtistCardProps {
  profile: MusicianProfile;
  onOpenProposal: (profile: MusicianProfile) => void;
  onUpdate?: () => void;
}

// 28 baseline bar heights (0.2 to 1.0) generating an organic audio-stem contour
const BASE_BARS_28 = [
  0.25, 0.45, 0.70, 0.90, 0.65, 0.85, 0.95, 0.55, 
  0.40, 0.75, 1.00, 0.80, 0.60, 0.90, 0.75, 0.50, 
  0.85, 0.95, 0.65, 0.40, 0.60, 0.80, 0.70, 0.90, 
  0.60, 0.45, 0.35, 0.20
];

export const ShowcaseArtistCard: React.FC<ShowcaseArtistCardProps> = ({
  profile,
  onOpenProposal,
  onUpdate
}) => {
  const navigate = useNavigate();
  const { 
    activeTrackId, 
    isStemPlaying, 
    stemCurrentTime, 
    stemDuration, 
    playStem, 
    stopStem, 
    getFrequencyData 
  } = useAudioEngine();

  const { isSaved, toggleSave } = useSavedArtists();
  const currentUser = tokenStorage.getUser();
  const isSelf = currentUser?.id === profile.userId;

  const [isFollowing, setIsFollowing] = useState(profile.isFollowing || false);
  const [followLoading, setFollowLoading] = useState(false);
  const [heartPopping, setHeartPopping] = useState(false);
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(profile.fullName, profile.username);

  const featuredTrack = useMemo(() => {
    return profile.portfolio?.find(p => p.type === 'AUDIO' && p.url);
  }, [profile.portfolio]);

  const hasRealAudio = Boolean(featuredTrack?.url && (featuredTrack.url.startsWith('http') || featuredTrack.url.startsWith('/uploads') || featuredTrack.url.startsWith('/api/uploads') || featuredTrack.url.startsWith('data:audio')));

  const isCurrentPlaying = activeTrackId === profile.id && isStemPlaying;

  // Real-time frequency modulation for the 28 bars
  const [dynamicBars, setDynamicBars] = useState<number[]>(BASE_BARS_28);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isCurrentPlaying) {
      setDynamicBars(BASE_BARS_28);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const freqBuffer = new Uint8Array(64);
    const updateBars = () => {
      getFrequencyData(freqBuffer);
      const updated = BASE_BARS_28.map((base, i) => {
        const binIndex = Math.floor((i / 28) * 32);
        const energy = freqBuffer[binIndex] / 255;
        return Math.min(1, Math.max(0.18, base * 0.4 + energy * 0.85));
      });
      setDynamicBars(updated);
      animFrameRef.current = requestAnimationFrame(updateBars);
    };

    animFrameRef.current = requestAnimationFrame(updateBars);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isCurrentPlaying, getFrequencyData]);

  // Active progress index among 28 bars
  const activeBarIndex = isCurrentPlaying
    ? Math.floor((stemCurrentTime / Math.max(stemDuration, 1)) * 28)
    : -1;

  const handlePlayToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentPlaying) {
      stopStem();
    } else {
      const audioUrl = featuredTrack?.url && (featuredTrack.url.startsWith('http') || featuredTrack.url.startsWith('/uploads') || featuredTrack.url.startsWith('/api/uploads')) ? featuredTrack.url : undefined;
      if (!audioUrl) return;
      playStem(profile.id, audioUrl, featuredTrack?.audioKey, 30);
    }
  };

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setHeartPopping(true);
    setTimeout(() => setHeartPopping(false), 500);

    const wasSaved = isSaved(profile.userId);
    if (!wasSaved) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 16,
        spread: 45,
        startVelocity: 12,
        origin: { x, y },
        colors: ['#F2A33A', '#C25F12', '#E11D48', '#183B2B'],
        ticks: 50,
        scalar: 0.7,
        disableForReducedMotion: true
      });
    }

    await toggleSave(profile.userId);
  };

  const handleFollowClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }

    setFollowLoading(true);
    try {
      const res = await api.toggleFollow(profile.userId);
      setIsFollowing(res.isFollowing);
      if (onUpdate) onUpdate();
    } catch {
      // Graceful fallback
    } finally {
      setFollowLoading(false);
    }
  };

  const saved = isSaved(profile.userId);

  return (
    <TiltCard maxTilt={5} glare={true} className="h-full">
      <div className="group relative bg-swar-card/90 backdrop-blur-md rounded-2xl border border-swar-border/80 hover:border-swar-marigold/70 hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-full p-4 sm:p-4.5 select-none overflow-hidden">
        
        {/* Top: Avatar, Name, Role & City, Heart */}
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link to={`/explore/${profile.username}`} className="relative flex-shrink-0">
                {profile.avatarUrl && !imgError ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    onError={() => setImgError(true)}
                    className="w-10 h-10 rounded-full object-cover border border-swar-border shadow-xs"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[var(--swar-bg-2)] to-[var(--swar-surface-2)] text-[var(--swar-accent)] font-serif font-black text-xs flex items-center justify-center border border-swar-border shadow-xs">
                    {initials}
                  </div>
                )}
                {profile.isVerified && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-swar-accent text-slate-950 flex items-center justify-center border border-swar-card shadow-xs">
                    <CheckCircle2 size={9} />
                  </span>
                )}
              </Link>

              <div className="min-w-0">
                <Link to={`/explore/${profile.username}`} className="font-serif font-bold text-sm sm:text-base text-swar-text hover:text-swar-marigold transition-colors truncate block leading-snug">
                  {profile.fullName}
                </Link>
                <div className="text-[11px] font-mono text-swar-muted truncate">
                  {profile.primaryProfession}, {profile.city}
                </div>
              </div>
            </div>

            {/* Heart / Save Button (Hidden on self) */}
            {!isSelf ? (
              <motion.button
                whileTap={{ scale: 0.8 }}
                onClick={handleHeartClick}
                className={`p-1.5 rounded-full border transition-all flex-shrink-0 ${
                  saved
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 shadow-xs'
                    : 'bg-swar-surface/80 border-swar-border text-swar-muted hover:text-rose-500 hover:border-rose-400'
                }`}
                title={saved ? 'Remove from saved' : 'Save musician'}
              >
                <Heart
                  size={13}
                  fill={saved ? 'currentColor' : 'none'}
                  className={heartPopping ? 'scale-125 transition-transform' : ''}
                />
              </motion.button>
            ) : (
              <span className="text-[10px] font-mono text-swar-muted px-2 py-0.5 rounded-full bg-swar-surface border border-swar-border/60">
                You
              </span>
            )}
          </div>

          {/* Real Badges if earned */}
          {profile.badges && profile.badges.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              {profile.badges.slice(0, 2).map((badge, bIdx) => (
                <BadgePill key={bIdx} badge={badge} size="sm" showPoints={false} />
              ))}
            </div>
          )}

          {/* Genre Tags */}
          <div className="mt-2.5 flex flex-wrap gap-1">
            {profile.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="text-[9.5px] font-mono px-2 py-0.5 rounded bg-swar-surface/70 border border-swar-border/60 text-swar-muted"
              >
                #{g}
              </span>
            ))}
            {profile.genres.length > 3 && (
              <span className="text-[9px] font-mono text-swar-muted self-center">
                +{profile.genres.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* Middle: 28-Bar Waveform & Play Session (Only when real audio track exists) */}
        {hasRealAudio ? (
          <div className="mt-3 py-2 px-2.5 rounded-xl bg-swar-surface/60 border border-swar-border/70 flex items-center gap-2.5">
            {/* Circular Play Button */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handlePlayToggle}
              className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                isCurrentPlaying
                  ? 'bg-swar-brass text-[#171614]'
                  : 'bg-swar-surface text-swar-text border border-swar-border hover:bg-swar-brass hover:text-[#171614]'
              }`}
              title={isCurrentPlaying ? 'Pause stem' : 'Play stem'}
            >
              {isCurrentPlaying ? <Pause size={12} /> : <Play size={12} className="ml-0.5" />}
            </motion.button>

            {/* 28 Discrete Waveform Bars */}
            <div className="flex-1 flex items-center justify-between gap-[1.5px] h-6 px-0.5">
              {dynamicBars.map((h, idx) => {
                const isPassed = isCurrentPlaying && idx <= activeBarIndex;
                const barHeight = Math.max(3, Math.round(h * 22));

                return (
                  <span
                    key={idx}
                    style={{ height: `${barHeight}px` }}
                    className={`w-[2px] rounded-full transition-all duration-75 ${
                      isPassed
                        ? 'bg-swar-brass'
                        : isCurrentPlaying
                        ? 'bg-swar-brass/35'
                        : 'bg-swar-border group-hover:bg-swar-border/90'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        ) : isSelf ? (
          <Link
            to={`/explore/${profile.username}`}
            className="mt-3 p-2 rounded-xl border border-dashed border-swar-border hover:border-swar-brass/50 bg-swar-surface/40 flex items-center justify-between text-xs text-swar-muted hover:text-swar-text transition-all group"
          >
            <span className="text-[10px] font-sans">No track uploaded yet</span>
            <span className="text-[10px] font-medium text-swar-brass group-hover:underline">+ Add Stem</span>
          </Link>
        ) : null}

        {/* Bottom Actions: Follow (or Edit) & FULL-WIDTH Propose Button */}
        <div className="mt-3 pt-2.5 border-t border-swar-border/60 flex items-center gap-2">
          {!isSelf ? (
            <>
              <button
                onClick={handleFollowClick}
                disabled={followLoading}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border flex items-center gap-1 flex-shrink-0 ${
                  isFollowing
                    ? 'bg-swar-surface text-swar-brass border-swar-brass/40'
                    : 'bg-swar-surface text-swar-text hover:border-swar-brass/60 border-swar-border'
                }`}
              >
                {isFollowing ? <UserCheck size={12} /> : <UserPlus size={12} />}
                <span>{isFollowing ? 'Following' : 'Follow'}</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProposal(profile);
                }}
                className="btn-primary flex-1 py-1.5 px-3 rounded-lg font-bold text-xs text-center flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send size={11} />
                <span>Propose</span>
              </button>
            </>
          ) : (
            <Link
              to={`/explore/${profile.username}`}
              className="btn-primary w-full py-1.5 rounded-lg font-bold text-xs text-center"
            >
              Edit Profile
            </Link>
          )}
        </div>

      </div>
    </TiltCard>
  );
};
