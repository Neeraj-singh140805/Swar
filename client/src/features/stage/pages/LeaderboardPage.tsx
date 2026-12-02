import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart3, 
  Trophy, 
  ArrowUp, 
  ArrowDown, 
  Minus, 
  HelpCircle, 
  Users, 
  Filter, 
  CheckCircle2, 
  Calendar,
  Sparkles,
  ArrowUpRight,
  Share2
} from 'lucide-react';
import { stageService } from '../stageService';
import { LeaderboardRow, LeaderboardScope, Season } from '../types';
import { Podium, PodiumItem } from '../components/Podium';
import { BadgePill } from '../components/BadgePill';
import { HowRankingWorksModal } from '../components/HowRankingWorksModal';
import { ShareCardModal } from '../../../components/engagement/ShareCardModal';
import { tokenStorage, api } from '../../../lib/api';

const SCOPES: { id: LeaderboardScope; label: string }[] = [
  { id: 'SEASON', label: 'This season' },
  { id: 'OVERALL', label: 'Overall' },
  { id: 'RISING', label: 'Rising stars' }
];

const GENRE_FILTERS = [
  'All genres',
  'Hindustani',
  'Carnatic',
  'Sufi',
  'Indie pop',
  'Jazz',
  'Punjabi folk',
  'Classical fusion'
];

const INSTRUMENT_FILTERS = [
  'All instruments',
  'Singer & Vocalist',
  'Tabla & Percussion',
  'Guitarist',
  'Violinist',
  'Music Producer',
  'Lyricist',
  'Pianist'
];

export const LeaderboardPage: React.FC = () => {
  const [scope, setScope] = useState<LeaderboardScope>('SEASON');
  const [genreFilter, setGenreFilter] = useState('All genres');
  const [instrumentFilter, setInstrumentFilter] = useState('All instruments');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('season-monsoon-2026');
  const [userRow, setUserRow] = useState<LeaderboardRow | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [howRankingOpen, setHowRankingOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const currentUser = tokenStorage.getUser();

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const data = await stageService.getLeaderboard({
          scope: scope as LeaderboardScope,
          season: selectedSeasonId
        });
        setRows(data.rows || []);
        setSeasons(data.seasons || []);
        setUserRow(data.userRow);
      } catch {
        // Handled silently
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [scope, selectedSeasonId]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (genreFilter !== 'All genres') {
        const prof = (r.primaryProfession || '').toLowerCase();
        if (!prof.includes(genreFilter.toLowerCase())) return false;
      }
      if (instrumentFilter !== 'All instruments') {
        const prof = (r.primaryProfession || '').toLowerCase();
        if (!prof.includes(instrumentFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [rows, genreFilter, instrumentFilter]);

  const top3 = filteredRows.slice(0, 3);
  const restRows = filteredRows.slice(3);

  const podiumItems: PodiumItem[] = top3.map((r) => ({
    rank: r.rank as 1 | 2 | 3,
    id: r.artistId,
    name: r.artistName,
    username: r.artistUsername,
    avatarUrl: r.artistAvatar,
    subtitle: r.primaryProfession,
    points: r.points,
    badge: r.badges[0]
  }));

  const getRankDeltaIcon = (row: LeaderboardRow) => {
    if (row.rankChange === 'UP') {
      const delta = row.previousRank ? row.previousRank - row.rank : 1;
      return (
        <span className="inline-flex items-center gap-0.5 text-emerald-500 font-mono text-[11px] font-bold">
          <ArrowUp size={12} />
          <span>{delta}</span>
        </span>
      );
    }
    if (row.rankChange === 'DOWN') {
      const delta = row.previousRank ? row.rank - row.previousRank : 1;
      return (
        <span className="inline-flex items-center gap-0.5 text-rose-500 font-mono text-[11px] font-bold">
          <ArrowDown size={12} />
          <span>{delta}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center text-swar-muted font-mono text-[11px]">
        <Minus size={12} />
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-swar-border/60">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-accent/15 border border-swar-accent/30 text-swar-accent text-xs font-sans font-semibold mb-3">
              <BarChart3 size={13} />
              <span>Verified Musical Rankings</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-black text-swar-text tracking-tight">
              The Stage Leaderboard
            </h1>

            <p className="text-xs sm:text-sm text-swar-muted font-sans mt-2 max-w-xl">
              Rankings earned through finished collaborative stems, challenge wins, and weighted peer evaluations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Season Selector */}
            {seasons.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-swar-card border border-swar-border text-xs font-semibold">
                <Calendar size={13} className="text-swar-marigold" />
                <select
                  value={selectedSeasonId}
                  onChange={(e) => setSelectedSeasonId(e.target.value)}
                  className="bg-transparent text-swar-text focus:outline-none cursor-pointer"
                >
                  {seasons.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isActive ? '(Active)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* How Ranking Works Trigger Button */}
            <button
              onClick={() => setHowRankingOpen(true)}
              className="px-4 py-2 rounded-xl border border-swar-border bg-swar-card hover:border-swar-marigold text-xs font-semibold text-swar-text transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <HelpCircle size={14} className="text-swar-marigold" />
              <span>How ranking works</span>
            </button>

            {/* Phase 6: Share Rank Card Button */}
            <button
              onClick={() => setShareModalOpen(true)}
              className="px-4 py-2 rounded-xl border border-swar-border bg-swar-card hover:border-[var(--accent)] text-xs font-semibold text-swar-text transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Share2 size={14} className="text-[var(--accent)]" />
              <span>Share Rank Card</span>
            </button>
          </div>
        </div>

        {/* Scope Navigation Tabs & Dropdowns */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-2 border-b border-swar-border/40">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {SCOPES.map(s => (
              <button
                key={s.id}
                onClick={() => setScope(s.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  scope === s.id
                    ? 'bg-swar-accent text-slate-950 font-bold shadow-xs'
                    : 'bg-swar-card border border-swar-border text-swar-muted hover:text-swar-text hover:border-swar-blue'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-swar-card border border-swar-border text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-marigold cursor-pointer"
            >
              {GENRE_FILTERS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            <select
              value={instrumentFilter}
              onChange={(e) => setInstrumentFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-swar-card border border-swar-border text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-marigold cursor-pointer"
            >
              {INSTRUMENT_FILTERS.map(i => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Top 3 Podium (Shown on Season & Overall tabs) */}
        {!loading && top3.length === 3 && (
          <section className="rounded-3xl bg-swar-card border border-swar-border p-6 sm:p-10 shadow-lg">
            <Podium items={podiumItems} title={`Top 3 Artists • ${scope === 'SEASON' ? 'Monsoon 2026' : 'Overall'}`} />
          </section>
        )}

        {/* Ranked Leaderboard Table */}
        <section className="rounded-3xl bg-swar-card border border-swar-border overflow-hidden shadow-lg">
          {loading ? (
            <div className="py-24 text-center space-y-3">
              <div className="w-9 h-9 border-2 border-swar-accent border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-sans text-swar-muted">Recalculating rank standings...</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="py-20 text-center p-8 space-y-3 max-w-md mx-auto">
              <Trophy size={40} className="mx-auto text-swar-accent opacity-60" />
              <h3 className="font-serif text-lg font-bold text-swar-text">No rankings found</h3>
              <p className="text-xs text-swar-muted font-sans leading-relaxed">
                No musicians match the selected genre or instrument filter. Try resetting your filter.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => {
                    setGenreFilter('All genres');
                    setInstrumentFilter('All instruments');
                  }}
                  className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-swar-border bg-swar-surface/40 text-[11px] font-sans font-semibold text-swar-muted">
                    <th className="py-4 px-4 sm:px-6 w-16 text-center">Rank</th>
                    <th className="py-4 px-4 sm:px-6">Artist</th>
                    <th className="py-4 px-4 sm:px-6 hidden md:table-cell">Discipline</th>
                    <th className="py-4 px-4 sm:px-6 text-center hidden sm:table-cell">Collabs</th>
                    <th className="py-4 px-4 sm:px-6 hidden lg:table-cell">Top Badges</th>
                    <th className="py-4 px-4 sm:px-6 text-right">Points</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-swar-border/50 text-xs">
                  {filteredRows.map((row) => {
                    const isCurrentUser = currentUser?.id === row.artistId || currentUser?.username === row.username;

                    return (
                      <tr
                        key={row.artistId || row.username}
                        className={`transition-colors hover:bg-swar-surface/60 ${
                          isCurrentUser 
                            ? 'bg-swar-marigold/10 font-medium border-l-4 border-l-swar-marigold' 
                            : ''
                        }`}
                      >
                        {/* Rank & Change arrow */}
                        <td className="py-4 px-4 sm:px-6 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <span className={`font-serif font-black text-sm sm:text-base ${
                              row.rank === 1 ? 'text-swar-marigold' : row.rank === 2 ? 'text-slate-400' : row.rank === 3 ? 'text-amber-700 dark:text-amber-500' : 'text-swar-text'
                            }`}>
                              #{row.rank}
                            </span>
                            {getRankDeltaIcon(row)}
                          </div>
                        </td>

                        {/* Artist Info */}
                        <td className="py-4 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={row.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                              alt={row.artistName}
                              className="w-10 h-10 rounded-full object-cover border border-swar-border flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/explore/${row.username}`}
                                className="font-serif font-bold text-xs sm:text-sm text-swar-text hover:text-swar-marigold transition-colors truncate flex items-center gap-1 group"
                              >
                                <span className="truncate">{row.artistName}</span>
                                <ArrowUpRight size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                              </Link>
                              <p className="text-[10px] font-mono text-swar-muted truncate">
                                @{row.artistUsername}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Discipline */}
                        <td className="py-4 px-4 sm:px-6 hidden md:table-cell text-swar-muted">
                          {row.primaryProfession}
                        </td>

                        {/* Collabs completed */}
                        <td className="py-4 px-4 sm:px-6 text-center hidden sm:table-cell font-mono font-bold text-swar-text">
                          {row.completedCollaborations}
                        </td>

                        {/* Badges */}
                        <td className="py-4 px-4 sm:px-6 hidden lg:table-cell">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {row.badges.slice(0, 2).map(b => (
                              <BadgePill key={b.id} badge={b} size="sm" showPoints={false} />
                            ))}
                          </div>
                        </td>

                        {/* Points */}
                        <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                          <span className="font-mono font-bold text-xs sm:text-sm text-swar-marigold">
                            {row.points.toLocaleString()} pts
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pinned User Row at bottom if not in top list or signed in */}
          {userRow && (
            <div className="p-4 sm:p-5 bg-swar-marigold/15 border-t-2 border-swar-marigold flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-xs text-swar-marigold bg-swar-marigold/20 px-2.5 py-1 rounded-full">
                  Your Rank: #{userRow.rank}
                </span>

                <div className="flex items-center gap-2">
                  <img
                    src={userRow.artistAvatar}
                    alt={userRow.artistName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="font-serif font-bold text-xs text-swar-text">
                    {userRow.artistName} (You)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-xs font-mono text-swar-muted hidden sm:inline">
                  {userRow.completedCollaborations} collabs completed
                </span>
                <span className="font-mono font-black text-sm text-swar-marigold">
                  {userRow.points.toLocaleString()} pts
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* How Ranking Works Modal */}
      <HowRankingWorksModal
        isOpen={howRankingOpen}
        onClose={() => setHowRankingOpen(false)}
      />

      {/* Phase 6: Share Rank Card Modal */}
      <ShareCardModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        data={{
          type: 'RANK',
          title: 'The Stage Season Leaderboard',
          userName: userRow?.artistName || currentUser?.fullName || 'Verified Musician',
          userUsername: userRow?.artistUsername || currentUser?.username,
          rank: userRow?.rank || 1,
          points: userRow?.points || 520,
          xpTier: 'Maestro',
          streakDays: 7
        }}
      />
    </div>
  );
};
