import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  Heart, 
  UserPlus, 
  UserCheck, 
  MapPin, 
  Send, 
  CheckCircle2,
  FileText,
  Sliders,
  AudioWaveform,
  User as UserIcon
} from 'lucide-react';
import { MusicianProfile } from '../../../../shared/types';
import { WaveformPlayer } from '../audio/WaveformPlayer';
import { CollabRequestModal } from '../../features/collaborations/CollabRequestModal';
import { api, tokenStorage } from '../../lib/api';
import { TiltCard } from '../common/TiltCard';
import { MagneticButton } from '../common/MagneticButton';

interface ArtistCardProps {
  profile: MusicianProfile;
  onUpdate?: () => void;
}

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

// Algorithmic genre-specific wave contour styling
function getGenreTheme(genres: string[], profession: string) {
  const gStr = (genres.join(' ') + ' ' + profession).toLowerCase();
  if (gStr.includes('sufi') || gStr.includes('hindustani') || gStr.includes('carnatic') || gStr.includes('classical')) {
    return {
      gradient: 'from-[#1D1B18] via-[#292723] to-[#3A2328]',
      accent: '#B18A50',
      waveFill: 'rgba(177, 138, 80, 0.16)',
      waveStroke: 'rgba(177, 138, 80, 0.55)',
      mood: 'Raga Harmonic Waves'
    };
  }
  if (gStr.includes('electronic') || gStr.includes('beat') || gStr.includes('synth') || gStr.includes('producer')) {
    return {
      gradient: 'from-[#171614] via-[#24221E] to-[#2F2A22]',
      accent: '#B18A50',
      waveFill: 'rgba(177, 138, 80, 0.14)',
      waveStroke: 'rgba(240, 234, 223, 0.45)',
      mood: 'Console Synthetics'
    };
  }
  if (gStr.includes('violin') || gStr.includes('strings') || gStr.includes('ambient') || gStr.includes('folk')) {
    return {
      gradient: 'from-[#1A1816] via-[#2B1F22] to-[#3D252B]',
      accent: '#713D48',
      waveFill: 'rgba(113, 61, 72, 0.22)',
      waveStroke: 'rgba(240, 234, 223, 0.45)',
      mood: 'Resonant Acoustic'
    };
  }
  // Indie / Songwriter / Acoustic default
  return {
    gradient: 'from-[#171614] via-[#292723] to-[#302B22]',
    accent: '#B18A50',
    waveFill: 'rgba(177, 138, 80, 0.14)',
    waveStroke: 'rgba(240, 234, 223, 0.4)',
    mood: 'Indie Organic Spectrum'
  };
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ profile, onUpdate }) => {
  const navigate = useNavigate();
  const currentUser = tokenStorage.getUser();
  const isSelf = currentUser?.id === profile.userId;

  const [isFollowing, setIsFollowing] = useState(profile.isFollowing || false);
  const [followersCount, setFollowersCount] = useState(profile.followersCount);
  const [isFavourited, setIsFavourited] = useState(profile.isFavourited || false);
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const initials = getInitials(profile.fullName, profile.username);

  // Only pick real, authentic audio tracks with a valid URL
  const featuredTrack = profile.portfolio?.find(p => p.type === 'AUDIO' && p.url);
  const hasRealAudio = Boolean(featuredTrack?.url && (featuredTrack.url.startsWith('http') || featuredTrack.url.startsWith('/uploads') || featuredTrack.url.startsWith('/api/uploads') || featuredTrack.url.startsWith('data:audio')));
  const genreTheme = getGenreTheme(profile.genres, profile.primaryProfession);

  // Check if coverUrl is custom (and not the generic stock mic photo)
  const isGenericStockPhoto = !profile.coverUrl || profile.coverUrl.includes('photo-1511671782779-c97d3d27a1d4');

  const handleFollowToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }

    setActionLoading(true);
    try {
      const res = await api.toggleFollow(profile.userId);
      setIsFollowing(res.isFollowing);
      setFollowersCount(res.newFollowerCount);
      if (onUpdate) onUpdate();
    } catch (err: any) {
      alert(err.message || 'Could not update follow status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFavouriteToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }

    // Trigger celebratory micro-confetti burst when adding to favourites
    if (!isFavourited) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 22,
        spread: 48,
        startVelocity: 14,
        origin: { x, y },
        colors: ['#E11D48', '#FDA4AF', '#F43F5E', '#D96B27', '#E5A93C'],
        ticks: 60,
        scalar: 0.75,
        disableForReducedMotion: true
      });
    }

    try {
      const res = await api.toggleFavourite(profile.userId);
      setIsFavourited(res.isFavourited);
      if (onUpdate) onUpdate();
    } catch (err: any) {
      alert(err.message || 'Could not update favourite status');
    }
  };

  const handleOpenCollab = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }
    setCollabModalOpen(true);
  };

  const availabilityConfig = {
    AVAILABLE: { label: 'Available Now', dot: 'bg-swar-brass', bg: 'bg-[#171614]/85 text-[#F0EADF] border-swar-brass/40' },
    OPEN_TO_COLLAB: { label: 'Open to Collab', dot: 'bg-[#9E5B68]', bg: 'bg-[#171614]/85 text-[#F0EADF] border-swar-burgundy/60' },
    WEEKENDS_ONLY: { label: 'Weekend Sessions', dot: 'bg-swar-brass', bg: 'bg-[#171614]/85 text-[#F0EADF] border-swar-brass/30' },
    CURRENTLY_BUSY: { label: 'Currently Busy', dot: 'bg-[#8C8981]', bg: 'bg-[#171614]/85 text-[#8C8981] border-white/10' },
    BUSY: { label: 'In the Studio', dot: 'bg-[#8C8981]', bg: 'bg-[#171614]/85 text-[#8C8981] border-white/10' }
  }[profile.availability] || { label: 'Open to Collab', dot: 'bg-[#9E5B68]', bg: 'bg-[#171614]/85 text-[#F0EADF] border-swar-burgundy/60' };

  return (
    <>
      <TiltCard maxTilt={3} glare={false} className="h-full">
        <div className="group bg-swar-card rounded-2xl border border-swar-border overflow-hidden hover:border-swar-brass/50 hover:shadow-studio-md transition-all duration-300 flex flex-col justify-between h-full">
          {/* Header Banner: Algorithmic Wave Gradient or Custom Visual */}
          <div className="relative">
            <div className={`h-36 w-full overflow-hidden bg-gradient-to-br ${genreTheme.gradient} relative flex items-center justify-center`}>
              {!isGenericStockPhoto ? (
                <>
                  <img 
                    src={profile.coverUrl} 
                    alt={profile.fullName} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#171614] via-[#171614]/35 to-transparent" />
                </>
              ) : (
                /* Dynamic Algorithmic Audio Waveform Banner */
                <div className="absolute inset-0 overflow-hidden flex flex-col justify-end">
                  {/* Organic Wave Harmonics */}
                  <svg 
                    className="w-full h-24 overflow-visible group-hover:opacity-95 transition-opacity" 
                    viewBox="0 0 400 100" 
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0 60 Q 50 30, 100 55 T 200 45 T 300 65 T 400 50 L 400 100 L 0 100 Z"
                      fill={genreTheme.waveFill}
                    />
                    <path
                      d="M0 60 Q 50 30, 100 55 T 200 45 T 300 65 T 400 50"
                      fill="none"
                      stroke={genreTheme.waveStroke}
                      strokeWidth="1.5"
                    />
                    <path
                      d="M0 75 Q 75 50, 150 70 T 300 60 T 400 70"
                      fill="none"
                      stroke="rgba(113, 61, 72, 0.45)"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                  </svg>

                  {/* Micro-label indicating harmonic signature */}
                  <div className="absolute bottom-2 right-3 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#171614]/85 text-[9px] font-mono text-swar-brass border border-white/10">
                    <AudioWaveform size={10} className="text-swar-brass" />
                    <span>{genreTheme.mood}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Favourite button with spring feedback */}
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={handleFavouriteToggle}
              className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isFavourited 
                  ? 'bg-swar-burgundy text-[#F0EADF] border border-swar-burgundy' 
                  : 'bg-[#171614]/75 text-[#F0EADF]/80 hover:bg-[#171614] hover:text-[#F0EADF] border border-white/10'
              }`}
              title={isFavourited ? 'Remove from favourites' : 'Save to favourites'}
            >
              <Heart 
                size={14} 
                fill={isFavourited ? 'currentColor' : 'none'} 
              />
            </motion.button>

            {/* Availability pill */}
            <div className="absolute top-3 left-3">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold border ${availabilityConfig.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${availabilityConfig.dot}`} />
                {availabilityConfig.label}
              </span>
            </div>

            {/* Avatar and verification */}
            <div className="absolute -bottom-7 left-5 flex items-end">
              <Link to={`/explore/${profile.username}`} className="relative group/avatar">
                {profile.avatarUrl && !imgError ? (
                  <img 
                    src={profile.avatarUrl} 
                    alt={profile.fullName} 
                    onError={() => setImgError(true)}
                    className="w-16 h-16 rounded-xl object-cover border-2 border-swar-card shadow-studio-sm group-hover/avatar:ring-2 group-hover/avatar:ring-swar-brass transition-all"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-swar-surface-2 border-2 border-swar-card text-swar-brass font-serif font-bold text-lg flex items-center justify-center shadow-studio-sm group-hover/avatar:ring-2 group-hover/avatar:ring-swar-brass transition-all">
                    {initials}
                  </div>
                )}
              </Link>
            </div>
          </div>

          {/* Content Body */}
          <div className="pt-9 p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link to={`/explore/${profile.username}`} className="inline-flex items-center gap-1.5">
                    <h3 className="font-serif text-lg font-bold text-swar-text hover:text-swar-brass transition-colors leading-tight">
                      {profile.fullName}
                    </h3>
                    {profile.isVerified && (
                      <span title="Verified Collective Musician" className="inline-flex text-swar-brass">
                        <CheckCircle2 size={15} className="flex-shrink-0" />
                      </span>
                    )}
                  </Link>
                  <div className="flex items-center gap-1.5 text-xs text-swar-muted mt-0.5 font-mono">
                    <span>@{profile.username}</span>
                    <span>&middot;</span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <MapPin size={11} className="text-swar-brass" />
                      {profile.city}, {profile.country}
                    </span>
                  </div>
                </div>

                {/* Follow Button (Hidden if viewing own card) */}
                {!isSelf ? (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    onClick={handleFollowToggle}
                    disabled={actionLoading}
                    className={`text-xs px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isFollowing
                        ? 'bg-swar-surface text-swar-muted border border-swar-border hover:border-swar-burgundy hover:text-swar-text'
                        : 'bg-swar-surface hover:bg-swar-surface-2 text-swar-text border border-swar-border hover:border-swar-brass/60'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck size={13} />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus size={13} />
                        <span>Follow</span>
                      </>
                    )}
                  </motion.button>
                ) : (
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-swar-burgundy/20 text-swar-brass border border-swar-burgundy/40 font-semibold flex items-center gap-1">
                    <UserIcon size={11} /> You
                  </span>
                )}
              </div>

              {/* Profession Badge & Experience */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-md bg-swar-brass/10 text-swar-brass border border-swar-brass/25 text-xs font-semibold">
                  {profile.primaryProfession}
                </span>
                <span className="text-[11px] font-mono text-swar-muted px-2 py-0.5 bg-swar-surface border border-swar-border rounded-md">
                  {profile.experienceLevel} &middot; {profile.yearsOfExperience}y exp
                </span>
              </div>

              {/* Tagline / Bio */}
              <p className="mt-3 text-xs text-swar-text/80 line-clamp-2 leading-relaxed">
                {profile.tagline || profile.bio}
              </p>

              {/* Portfolio Capabilities Badges */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {profile.portfolio.some(p => p.type === 'LYRICS') && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 bg-swar-brass/10 text-swar-brass border border-swar-brass/25 rounded">
                    <FileText size={10} /> Lyrics & Poetry
                  </span>
                )}
                {profile.portfolio.some(p => p.type === 'PRODUCTION') && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 bg-swar-burgundy/15 text-swar-text border border-swar-burgundy/35 rounded">
                    <Sliders size={10} className="text-swar-brass" /> Stems & Beats
                  </span>
                )}
              </div>

              {/* Genre Chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profile.genres.slice(0, 3).map((g) => (
                  <span key={g} className="text-[11px] font-mono px-2 py-0.5 bg-swar-surface text-swar-muted rounded border border-swar-border/70">
                    #{g}
                  </span>
                ))}
                {profile.genres.length > 3 && (
                  <span className="text-[10px] font-mono text-swar-muted self-center">
                    +{profile.genres.length - 3} more
                  </span>
                )}
              </div>

              {/* Playable Audio: Only when user has genuinely uploaded an authentic audio track */}
              {hasRealAudio && featuredTrack ? (
                <div className="mt-3">
                  <WaveformPlayer 
                    trackId={featuredTrack.id}
                    title={featuredTrack.title}
                    genre={featuredTrack.genre}
                    duration={featuredTrack.duration}
                    audioKey={featuredTrack.audioKey}
                    url={featuredTrack.url}
                    variant="card"
                  />
                </div>
              ) : isSelf ? (
                <Link
                  to={`/explore/${profile.username}`}
                  className="mt-3 p-2.5 rounded-xl border border-dashed border-swar-border hover:border-swar-brass/50 bg-swar-surface/50 flex items-center justify-between text-xs text-swar-muted hover:text-swar-text transition-all group"
                >
                  <span className="text-[11px] font-sans">No sound track uploaded yet</span>
                  <span className="text-[11px] font-medium text-swar-brass group-hover:underline">+ Add Stem</span>
                </Link>
              ) : null}
            </div>

            {/* Bottom Actions */}
            <div className="mt-4 pt-3.5 border-t border-swar-border flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-swar-muted">
                <strong className="text-swar-text font-bold">{followersCount}</strong> followers
              </span>

              <div className="flex items-center gap-2">
                {!isSelf ? (
                  <MagneticButton
                    magneticPower={0.2}
                    onClick={handleOpenCollab}
                    className="btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send size={12} />
                    <span>Collab</span>
                  </MagneticButton>
                ) : null}

                <Link
                  to={`/explore/${profile.username}`}
                  className="px-3 py-2 rounded-xl border border-swar-border bg-swar-surface text-xs font-semibold text-swar-text hover:border-swar-brass/50 transition-colors"
                >
                  {isSelf ? 'View Profile' : 'Profile'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </TiltCard>

      {/* Collaboration Request Modal */}
      <CollabRequestModal
        recipient={profile}
        isOpen={collabModalOpen}
        onClose={() => setCollabModalOpen(false)}
        onSuccess={() => {
          if (onUpdate) onUpdate();
        }}
      />
    </>
  );
};
