import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Trophy, 
  Sparkles, 
  BarChart3, 
  ArrowRight, 
  Clock, 
  Users, 
  Flame, 
  HelpCircle,
  Play,
  Layers,
  ShieldCheck,
  Music
} from 'lucide-react';
import { tokenStorage, api } from '../../../lib/api';
import { stageService } from '../stageService';
import { Challenge, Contest, LeaderboardRow } from '../types';
import { MusicianProfile } from '../../../../../shared/types';
import { CountdownTimer } from '../components/CountdownTimer';
import { Podium, PodiumItem } from '../components/Podium';
import { BadgePill } from '../components/BadgePill';
import { HowRankingWorksModal } from '../components/HowRankingWorksModal';
import { ActivityFeed } from '../../../components/engagement/ActivityFeed';
import { useAudioEngine } from '../../../context/AudioContext';

export const StageOverviewPage: React.FC = () => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [topArtists, setTopArtists] = useState<LeaderboardRow[]>([]);
  const [spotlight, setSpotlight] = useState<{ spotlightArtist: MusicianProfile | null; trackOfTheWeek: any } | null>(null);
  const [loading, setLoading] = useState(true);
  const [howRankingOpen, setHowRankingOpen] = useState(false);
  const currentUser = tokenStorage.getUser();
  const isAdmin = currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'OWNER' || currentUser.email === 'neeraj@gmail.com');

  const { isStemPlaying, playStem, stopStem, activeTrackId } = useAudioEngine();

  useEffect(() => {
    const loadOverviewData = async () => {
      setLoading(true);
      try {
        const [cData, contestData, lbData, spotData] = await Promise.all([
          stageService.getChallenges({ status: 'LIVE' }),
          stageService.getContests(),
          stageService.getLeaderboard({ scope: 'SEASON' }),
          api.engagementGetSpotlight().catch(() => null)
        ]);
        setChallenges(Array.isArray(cData) ? cData : cData?.challenges || []);
        setContests(Array.isArray(contestData) ? contestData : contestData?.contests || []);
        setTopArtists(lbData.rows.slice(0, 3));
        setSpotlight(spotData);
      } catch {
        // Handled silently
      } finally {
        setLoading(false);
      }
    };

    loadOverviewData();
  }, []);

  const nearestChallenge = challenges[0];

  const podiumItems: PodiumItem[] = topArtists.map((artist, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    id: artist.artistId,
    name: artist.artistName,
    username: artist.artistUsername,
    avatarUrl: artist.artistAvatar,
    subtitle: artist.primaryProfession,
    points: artist.points,
    badge: artist.badges[0]
  }));

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        
        {/* Hero Section with Live Countdown to nearest challenge */}
        <section className="relative overflow-hidden rounded-3xl bg-swar-card border border-swar-border p-6 sm:p-10 lg:p-12 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Heading and Pitch */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-marigold/15 border border-swar-marigold/30 text-swar-marigold text-xs font-mono font-bold uppercase tracking-wider">
                <Flame size={13} />
                <span>The Stage • Season 2: Monsoon Malhar</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-black text-swar-text tracking-tight leading-[1.12]">
                Where Musical Mastery is Recognized
              </h1>

              <p className="text-sm sm:text-base text-swar-muted leading-relaxed font-sans max-w-xl">
                Compete in weekly prompt challenges, download raw stem packs, vote on peer submissions, and climb the seasonal ranking without playing social media games.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/stage/challenges"
                  className="px-6 py-3 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-2 shadow-md active:scale-95 cursor-pointer"
                >
                  <Trophy size={14} />
                  <span>Explore Weekly Challenges</span>
                </Link>

                <button
                  onClick={() => setHowRankingOpen(true)}
                  className="px-5 py-3 rounded-full border border-swar-border bg-swar-surface hover:border-swar-blue text-xs font-semibold text-swar-text transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle size={14} className="text-swar-muted" />
                  <span>How Ranking Works</span>
                </button>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="px-5 py-3 rounded-full bg-swar-marigold text-white text-xs font-semibold hover:bg-swar-marigold-hover transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <ShieldCheck size={14} />
                    <span>Admin Controls</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Right Column: Nearest Challenge Live Countdown Card */}
            {nearestChallenge && (
              <div className="lg:col-span-5">
                <div className="p-5 sm:p-6 rounded-2xl bg-swar-bg/80 border border-swar-border shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-swar-marigold font-bold">
                      Active Sprint
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-mono text-[10px] font-bold animate-pulse">
                      Live Now
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif font-black text-xl text-swar-text">
                      {nearestChallenge.title}
                    </h3>
                    <p className="text-xs text-swar-muted mt-1 line-clamp-2">
                      {nearestChallenge.tagline}
                    </p>
                  </div>

                  {/* Countdown Timer */}
                  <CountdownTimer targetDate={nearestChallenge.endDate} label="Submissions close in" />

                  <div className="flex items-center justify-between pt-2 border-t border-swar-border/60 text-xs">
                    <span className="text-swar-muted font-mono">
                      {nearestChallenge.entriesCount} tracks submitted
                    </span>
                    <Link
                      to={`/stage/challenges/${nearestChallenge.id}`}
                      className="font-bold text-swar-marigold hover:underline flex items-center gap-1"
                    >
                      <span>Join Challenge</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Live Challenges Row */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif font-black text-2xl sm:text-3xl text-swar-text">
                Live Challenges
              </h2>
              <p className="text-xs text-swar-muted font-sans">
                Download stems, record your interpretation, and earn seasonal points.
              </p>
            </div>

            <Link
              to="/stage/challenges"
              className="text-xs font-bold text-swar-marigold hover:underline flex items-center gap-1"
            >
              <span>View all ({challenges.length})</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {challenges.map((c) => (
              <div
                key={c.id}
                className="group rounded-2xl bg-swar-card border border-swar-border hover:border-swar-marigold/60 shadow-xs hover:shadow-lg transition-all p-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted font-bold">
                      {c.genre} • {c.instrument}
                    </span>
                    <CountdownTimer targetDate={c.endDate} compact />
                  </div>

                  <h3 className="font-serif font-bold text-lg text-swar-text group-hover:text-swar-marigold transition-colors">
                    {c.title}
                  </h3>

                  <p className="text-xs text-swar-muted line-clamp-2 leading-relaxed">
                    {c.brief}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <BadgePill badge={c.reward.badge} size="sm" />
                    <span className="text-[11px] font-mono text-swar-muted">
                      +{c.reward.points} pts
                    </span>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-swar-border/60 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-swar-muted">
                    {c.entriesCount} entries
                  </span>

                  <Link
                    to={`/stage/challenges/${c.id}`}
                    className="px-4 py-1.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <span>View Brief</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top 3 Seasonal Podium Preview */}
        <section className="rounded-3xl bg-swar-card border border-swar-border p-6 sm:p-10 shadow-lg space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-swar-border/60">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 size={20} className="text-swar-marigold" />
                <h2 className="font-serif font-black text-2xl text-swar-text">
                  Season 2 Podium Leaders
                </h2>
              </div>
              <p className="text-xs text-swar-muted font-sans mt-0.5">
                Top artists leading the Monsoon 2026 Season rankings.
              </p>
            </div>

            <Link
              to="/stage/leaderboard"
              className="px-5 py-2.5 rounded-full border border-swar-border bg-swar-surface hover:border-swar-marigold text-xs font-semibold text-swar-text transition-all self-start sm:self-auto flex items-center gap-1.5"
            >
              <span>Full Leaderboard</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <Podium items={podiumItems} />
        </section>

        {/* Sponsored Contests Feature */}
        {contests.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif font-black text-2xl sm:text-3xl text-swar-text">
                  Sponsored Contests
                </h2>
                <p className="text-xs text-swar-muted font-sans">
                  Official music competitions with major prize pools and industry spotlights.
                </p>
              </div>

              <Link
                to="/stage/contests"
                className="text-xs font-bold text-swar-marigold hover:underline flex items-center gap-1"
              >
                <span>View all contests</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {contests.map((contest) => (
                <div
                  key={contest.id}
                  className="rounded-3xl bg-swar-card border border-swar-border p-6 shadow-md hover:border-swar-marigold/60 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-sans text-swar-accent font-semibold">
                        Sponsored by {contest.sponsorName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-swar-blue/15 text-swar-blue font-sans text-xs font-bold">
                        {contest.status}
                      </span>
                    </div>

                    <h3 className="font-serif font-bold text-xl text-swar-text">
                      {contest.title}
                    </h3>

                    <p className="text-xs text-swar-muted leading-relaxed">
                      {contest.description}
                    </p>

                    {/* Prize Summary */}
                    <div className="p-3.5 rounded-2xl bg-swar-surface border border-swar-border/60 flex items-center justify-between text-xs">
                      <span className="font-semibold text-swar-text">1st Prize</span>
                      <span className="font-mono font-bold text-swar-accent">
                        {contest.prizes[0]?.reward}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-swar-border/60">
                    <span className="text-xs font-mono text-swar-muted">
                      {contest.registeredCount} musicians registered
                    </span>

                    <Link
                      to="/stage/contests"
                      className="px-5 py-2 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-xs flex items-center gap-1"
                    >
                      <span>Contest Details</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Phase 6: Spotlight Artist & Track of the Week */}
        {spotlight && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Spotlight Artist Card */}
            {spotlight.spotlightArtist && (
              <div className="lg:col-span-6 bg-swar-card border border-swar-border rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 flex items-center gap-1">
                      <Sparkles size={11} /> Artist Spotlight
                    </span>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-swar-border">
                      {spotlight.spotlightArtist.avatarUrl ? (
                        <img src={spotlight.spotlightArtist.avatarUrl} alt={spotlight.spotlightArtist.fullName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-base text-amber-400">
                          {spotlight.spotlightArtist.fullName.slice(0, 2)}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-serif text-xl font-bold text-swar-text">
                        {spotlight.spotlightArtist.fullName}
                      </h3>
                      <p className="text-xs text-swar-muted">
                        {spotlight.spotlightArtist.primaryProfession} • {spotlight.spotlightArtist.city}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-swar-muted mt-3 italic line-clamp-3">
                    "{spotlight.spotlightArtist.bio || spotlight.spotlightArtist.tagline}"
                  </p>
                </div>

                <div className="pt-3 border-t border-swar-border/60 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-swar-muted">
                    {spotlight.spotlightArtist.yearsOfExperience || 5} yrs experience
                  </span>

                  <Link
                    to={`/explore/${spotlight.spotlightArtist.username}`}
                    className="px-4 py-1.5 rounded-full bg-swar-surface text-swar-text hover:text-swar-marigold border border-swar-border text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>View Profile</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            )}

            {/* Track of the Week Card */}
            {spotlight.trackOfTheWeek && (
              <div className="lg:col-span-6 bg-swar-card border border-swar-border rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--blue)]/15 text-[var(--ice)] border border-[var(--blue)]/30 flex items-center gap-1">
                      <Music size={11} /> Track of the Week
                    </span>
                    <span className="text-[11px] font-mono text-swar-muted">
                      {spotlight.trackOfTheWeek.weekLabel || 'Current Rotation'}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-bold text-swar-text leading-tight">
                    {spotlight.trackOfTheWeek.title}
                  </h3>
                  <p className="text-xs text-swar-muted mt-0.5">
                    By <span className="text-swar-text font-semibold">{spotlight.trackOfTheWeek.artistName}</span> • {spotlight.trackOfTheWeek.genre}
                  </p>

                  <p className="text-xs text-swar-muted mt-2 line-clamp-2">
                    {spotlight.trackOfTheWeek.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-swar-border/60 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-swar-accent font-semibold">
                    Curated Community Master
                  </span>

                  <Link
                    to="/radio"
                    className="px-4 py-1.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 shadow-xs"
                  >
                    <Play size={12} fill="currentColor" />
                    <span>Play on Radio</span>
                  </Link>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Phase 6: Live Activity Feed */}
        <section>
          <ActivityFeed limit={8} />
        </section>
      </div>

      {/* How Ranking Works Modal */}
      <HowRankingWorksModal
        isOpen={howRankingOpen}
        onClose={() => setHowRankingOpen(false)}
      />
    </div>
  );
};
