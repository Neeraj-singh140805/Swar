import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, 
  Filter, 
  Clock, 
  Sparkles, 
  ArrowRight, 
  Music2, 
  CheckCircle2, 
  Search, 
  RotateCcw, 
  ShieldCheck,
  AlertCircle,
  Play,
  Pause
} from 'lucide-react';
import { api, tokenStorage } from '../../../lib/api';
import { useAudioEngine } from '../../../context/AudioContext';
import { stageService } from '../stageService';
import { Challenge, ChallengeStatus } from '../types';
import { CountdownTimer } from '../components/CountdownTimer';
import { BadgePill } from '../components/BadgePill';

const GENRE_OPTIONS = ['All Genres', 'Hindustani Classical', 'Carnatic', 'Sufi Fusion', 'Indie Folk', 'Electronic Fusion'];
const INSTRUMENT_OPTIONS = ['All Instruments', 'Singers & Vocalists', 'Tabla & Percussion', 'Violin & Strings', 'Sarod & Sitar', 'Music Production'];

const GeneratedChallengeCover: React.FC<{ title: string; genre: string; coverUrl?: string }> = ({ title, coverUrl }) => {
  const isCustomUpload = coverUrl && (coverUrl.startsWith('/uploads/') || coverUrl.startsWith('/api/uploads/') || coverUrl.startsWith('data:audio') || coverUrl.startsWith('blob:'));
  const [imgError, setImgError] = useState(!isCustomUpload);

  if (isCustomUpload && !imgError) {
    return (
      <img
        src={coverUrl}
        alt={title}
        onError={() => setImgError(true)}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
    );
  }

  // Deterministic seed from title
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash << 5) - hash + title.charCodeAt(i);
    hash |= 0;
  }
  const colorSchemes = [
    { from: '#0A1226', via: '#1E3A8A', to: '#05070D', stroke: '#F2A33A' },
    { from: '#05070D', via: '#1E293B', to: '#0A1226', stroke: '#4C7DFF' },
    { from: '#0A1226', via: '#312E81', to: '#05070D', stroke: '#8FB8FF' },
    { from: '#05070D', via: '#164E63', to: '#0A1226', stroke: '#2DD4BF' }
  ];
  const scheme = colorSchemes[Math.abs(hash) % colorSchemes.length];

  const bars = Array.from({ length: 32 }, (_, i) => {
    const v = Math.abs(Math.sin((i + Math.abs(hash)) * 0.45) * 60 + Math.cos(i * 0.7) * 30);
    return Math.max(15, Math.min(85, v));
  });

  return (
    <div 
      className="w-full h-full relative overflow-hidden flex items-center justify-center select-none"
      style={{
        background: `linear-gradient(135deg, ${scheme.from} 0%, ${scheme.via} 50%, ${scheme.to} 100%)`
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(242,163,58,0.12)_0%,_transparent_70%)]" />
      <div className="flex items-center justify-center gap-1.5 px-6 w-full opacity-60 group-hover:opacity-85 transition-opacity">
        {bars.map((h, idx) => (
          <span 
            key={idx}
            className="w-1.5 rounded-full transition-all duration-300"
            style={{
              height: `${h}%`,
              backgroundColor: scheme.stroke
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const ChallengesPage: React.FC = () => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [statusFilter, setStatusFilter] = useState<ChallengeStatus>('LIVE');
  const [genreFilter, setGenreFilter] = useState('All Genres');
  const [instrumentFilter, setInstrumentFilter] = useState('All Instruments');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasAdminSession, setHasAdminSession] = useState(false);
  const { activeTrackId, isStemPlaying, playStem, stopStem } = useAudioEngine();

  const currentUser = tokenStorage.getUser();

  useEffect(() => {
    let isMounted = true;
    api.getAdminSession().then(s => {
      if (isMounted) setHasAdminSession(!!s);
    }).catch(() => {
      if (isMounted) setHasAdminSession(false);
    });
    return () => { isMounted = false; };
  }, []);

  const isAdmin = hasAdminSession || tokenStorage.hasAdminToken() || (currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'OWNER'));

  const fetchChallenges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await stageService.getChallenges({
        status: statusFilter,
        genre: genreFilter === 'All Genres' ? undefined : genreFilter,
        instrument: instrumentFilter === 'All Instruments' ? undefined : instrumentFilter
      });
      const list = Array.isArray(data) ? data : data?.challenges || [];
      setChallenges(list);
    } catch (err: any) {
      console.error('[ChallengesPage] Fetch failed:', err);
      setError(err.message || 'Failed to load challenges from server');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, genreFilter, instrumentFilter]);

  useEffect(() => {
    fetchChallenges();
  }, [fetchChallenges]);

  // Refetch when tab regains focus or visibility, or when admin dispatches challenge changes
  useEffect(() => {
    const handleFocus = () => {
      fetchChallenges();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchChallenges();
      }
    };

    const handleChallengeUpdate = () => {
      fetchChallenges();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('swar:challenges_changed', handleChallengeUpdate);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('swar:challenges_changed', handleChallengeUpdate);
    };
  }, [fetchChallenges]);

  const filteredChallenges = useMemo(() => {
    if (!searchQuery.trim()) return challenges;
    const q = searchQuery.toLowerCase();
    return challenges.filter(c => 
      c.title.toLowerCase().includes(q) ||
      (c.brief && c.brief.toLowerCase().includes(q)) ||
      (c.tagline && c.tagline.toLowerCase().includes(q)) ||
      c.genre.toLowerCase().includes(q) ||
      c.instrument.toLowerCase().includes(q) ||
      (c.tags && c.tags.some(t => t.toLowerCase().includes(q)))
    );
  }, [challenges, searchQuery]);

  // Format local deadline string
  const formatLocalTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-swar-border/60">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-marigold/15 border border-swar-marigold/30 text-swar-marigold text-xs font-mono font-bold uppercase tracking-wider mb-3">
              <Trophy size={13} />
              <span>Weekly Prompt Sprints</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-black text-swar-text tracking-tight">
              Sound Challenges
            </h1>
            <p className="text-xs sm:text-sm text-swar-muted font-sans mt-2 max-w-xl">
              Download real stems recorded by collective members, compose your interpretation, and earn seasonal leaderboard points with peer votes.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 hover:bg-swar-accent-hover text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
              >
                <ShieldCheck size={14} />
                <span>Admin Controls</span>
              </Link>
            )}
            <Link
              to="/stage/leaderboard"
              className="px-5 py-2.5 rounded-full border border-swar-border bg-swar-card hover:border-swar-blue text-xs font-semibold text-swar-text transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <span>View Leaderboard</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Filter Bar: Status Tabs + Selects + Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center p-1.5 rounded-xl bg-swar-surface border border-swar-border w-fit">
            {[
              { id: 'LIVE', label: 'Live' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'PAST', label: 'Past' }
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setStatusFilter(id as any)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === id
                    ? 'btn-primary font-bold'
                    : 'text-swar-muted hover:text-swar-text'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Selects & Search */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Genre Select */}
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-brass cursor-pointer"
            >
              {GENRE_OPTIONS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            {/* Instrument Select */}
            <select
              value={instrumentFilter}
              onChange={(e) => setInstrumentFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-brass cursor-pointer"
            >
              {INSTRUMENT_OPTIONS.map(i => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-swar-muted" />
              <input
                type="text"
                placeholder="Search challenges..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-text placeholder-swar-muted focus:outline-none focus:border-swar-brass"
              />
            </div>
          </div>
        </div>

        {/* Challenges Grid */}
        {error ? (
          <div className="py-16 text-center rounded-3xl bg-rose-500/10 border border-rose-500/30 p-8 space-y-4 max-w-md mx-auto text-rose-500">
            <AlertCircle size={36} className="mx-auto" />
            <h3 className="font-serif font-bold text-lg text-swar-text">Unable to load challenges</h3>
            <p className="text-xs text-swar-muted">{error}</p>
            <button
              onClick={fetchChallenges}
              className="px-5 py-2.5 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Retry</span>
            </button>
          </div>
        ) : loading ? (
          <div className="py-24 text-center space-y-3">
            <div className="w-9 h-9 border-2 border-swar-marigold border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-mono text-swar-muted">Loading challenges...</p>
          </div>
        ) : filteredChallenges.length === 0 ? (
          <div className="py-20 text-center rounded-3xl bg-swar-card border border-swar-border p-8 space-y-3 max-w-md mx-auto">
            <Trophy size={36} className="mx-auto text-swar-muted/40" />
            <h3 className="font-serif font-bold text-lg text-swar-text">
              No {statusFilter.toLowerCase()} challenges match your filter
            </h3>
            <p className="text-xs text-swar-muted">
              Try resetting your genre or instrument filters to explore all available prompts.
            </p>
            <button
              onClick={() => {
                setGenreFilter('All Genres');
                setInstrumentFilter('All Instruments');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-full border border-swar-blue text-swar-blue hover:bg-swar-blue/10 text-xs font-semibold transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredChallenges.map((challenge) => (
              <motion.div
                key={challenge.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl bg-swar-card border border-swar-border hover:border-swar-brass/50 shadow-studio-sm transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Top Image Banner */}
                <div className="relative h-44 w-full overflow-hidden bg-swar-bg">
                  <GeneratedChallengeCover
                    title={challenge.title}
                    genre={challenge.genre}
                    coverUrl={challenge.coverUrl}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#171614]/90 via-[#171614]/30 to-transparent" />

                  {/* Badges on image */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#171614]/80 text-[10px] font-sans text-[#F0EADF] font-semibold border border-white/10">
                      {challenge.genre}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {Boolean((challenge as any).sponsorName || (challenge as any).prizeAmount) && (
                        <span className="px-2.5 py-0.5 rounded-full bg-swar-brass/20 text-swar-brass font-sans text-[10px] font-bold border border-swar-brass/35">
                          Featured
                        </span>
                      )}
                      {challenge.status === 'LIVE' ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-swar-burgundy text-[#F0EADF] font-sans text-[10px] font-bold">
                          Live
                        </span>
                      ) : challenge.status === 'UPCOMING' ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-swar-brass/20 text-swar-brass font-sans text-[10px] font-bold border border-swar-brass/30">
                          Upcoming
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#292723]/80 text-[#8C8981] font-sans text-[10px] font-bold border border-white/10">
                          Past
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3">
                    <span className="text-[10px] font-sans text-[#F0EADF]/80">
                      Target instrument: {challenge.instrument}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-serif font-bold text-xl text-swar-text group-hover:text-swar-brass transition-colors">
                      {challenge.title}
                    </h3>
                    <p className="text-xs text-swar-muted leading-relaxed line-clamp-2">
                      {challenge.brief}
                    </p>

                    {challenge.tags && challenge.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {challenge.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-[10px] font-mono text-swar-muted">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reward & Countdown */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <BadgePill badge={challenge.reward.badge} size="sm" />
                      <span className="text-xs font-mono font-bold text-swar-brass">
                        +{challenge.reward.points} pts
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-swar-muted">
                      Deadline: {formatLocalTime(challenge.endAt || challenge.endDate)}
                    </div>

                    {challenge.status === 'LIVE' && (
                      <CountdownTimer targetDate={challenge.endAt || challenge.endDate} compact />
                    )}
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-4 border-t border-swar-border flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-swar-muted">
                      {challenge.entriesCount} tracks submitted
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (isStemPlaying && activeTrackId === challenge.id) {
                            stopStem();
                          } else {
                            const synthKey = challenge.title.toLowerCase().includes('tabla') ? 'tabla_chop' : (challenge.title.toLowerCase().includes('malhar') ? 'monsoon_malhar' : 'bhairav_dusk');
                            playStem(challenge.id, challenge.stemPackUrl, synthKey, 25);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                          isStemPlaying && activeTrackId === challenge.id
                            ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy'
                            : 'bg-swar-surface border-swar-border text-swar-text hover:border-swar-brass/50'
                        }`}
                        title={isStemPlaying && activeTrackId === challenge.id ? 'Stop Stem Preview' : 'Audition Stems'}
                      >
                        {isStemPlaying && activeTrackId === challenge.id ? (
                          <>
                            <Pause size={11} fill="currentColor" />
                            <span className="text-[10px]">Playing</span>
                          </>
                        ) : (
                          <>
                            <Play size={11} fill="currentColor" />
                            <span className="text-[10px]">Audition</span>
                          </>
                        )}
                      </button>

                      <Link
                        to={`/stage/challenges/${challenge.id}`}
                        className="btn-primary px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{challenge.status === 'PAST' ? 'View Winners' : 'Join'}</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
