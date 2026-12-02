import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Trophy, 
  Award, 
  Plus, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  UserCheck, 
  ShieldAlert,
  Search,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';
import { RightDrawer } from '../components/RightDrawer';

export const LeaderboardView: React.FC = () => {
  const [seasons, setSeasons] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Points adjustment state
  const [showPointsModal, setShowPointsModal] = useState(false);
  const [targetUsername, setTargetUsername] = useState('');
  const [pointsDelta, setPointsDelta] = useState(100);
  const [pointsReason, setPointsReason] = useState('');

  // Badge Creation & Award state
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [newBadge, setNewBadge] = useState({
    name: '',
    category: 'CHALLENGE',
    tier: 'gold',
    points: 250,
    description: '',
    criteria: ''
  });

  const [awardBadgeId, setAwardBadgeId] = useState<string | null>(null);
  const [awardUsername, setAwardUsername] = useState('');

  // Season creation state
  const [showSeasonModal, setShowSeasonModal] = useState(false);
  const [newSeasonTitle, setNewSeasonTitle] = useState('');
  const [newSeasonStart, setNewSeasonStart] = useState('');
  const [newSeasonEnd, setNewSeasonEnd] = useState('');

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [seasonList, badgeList] = await Promise.all([
        api.adminGetSeasons().catch(() => []),
        api.adminGetBadges().catch(() => [])
      ]);
      setSeasons(seasonList);
      setBadges(badgeList);
    } catch (err) {
      console.error('Failed to load leaderboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUsername.trim() || !pointsReason.trim()) {
      setStatusMsg({ type: 'error', text: 'Username and required reason must be provided.' });
      return;
    }
    try {
      await api.adminAdjustPoints(targetUsername.trim(), pointsDelta, pointsReason.trim());
      setStatusMsg({ type: 'success', text: `Adjusted points for @${targetUsername} (${pointsDelta > 0 ? '+' : ''}${pointsDelta} pts). Logged to audit log.` });
      setShowPointsModal(false);
      setTargetUsername('');
      setPointsReason('');
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Points adjustment failed' });
    }
  };

  const handleCreateBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBadge.name.trim()) return;
    try {
      await api.adminCreateBadge(newBadge);
      setStatusMsg({ type: 'success', text: `Badge "${newBadge.name}" minted successfully.` });
      setShowBadgeModal(false);
      setNewBadge({ name: '', category: 'CHALLENGE', tier: 'gold', points: 250, description: '', criteria: '' });
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Badge creation failed' });
    }
  };

  const handleAwardBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awardBadgeId || !awardUsername.trim()) return;
    try {
      await api.adminAwardBadge(awardBadgeId, awardUsername.trim());
      setStatusMsg({ type: 'success', text: `Badge awarded to @${awardUsername}.` });
      setAwardBadgeId(null);
      setAwardUsername('');
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Award badge failed' });
    }
  };

  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeasonTitle.trim() || !newSeasonStart || !newSeasonEnd) return;
    try {
      await api.adminCreateSeason({
        title: newSeasonTitle.trim(),
        startDate: new Date(newSeasonStart).toISOString(),
        endDate: new Date(newSeasonEnd).toISOString()
      });
      setStatusMsg({ type: 'success', text: `Season "${newSeasonTitle}" created.` });
      setShowSeasonModal(false);
      setNewSeasonTitle('');
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Season creation failed' });
    }
  };

  const handleActivateSeason = async (seasonId: string) => {
    try {
      await api.adminActivateSeason(seasonId);
      setStatusMsg({ type: 'success', text: 'Season activated as the current official ranking season.' });
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Activation failed' });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in-50">
      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs font-semibold ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' 
            : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
        }`}>
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Quick Actions Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-swar-text">
            Seasons, Rankings & Badges
          </h3>
          <p className="text-xs text-swar-muted">
            Configure competitive cycles, mint custom accolade badges, and audit points
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPointsModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs font-semibold text-swar-text hover:border-swar-marigold/50 transition-colors cursor-pointer"
          >
            <Sparkles size={14} className="text-swar-marigold" />
            <span>Adjust Artist Points</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBadgeModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Mint Badge</span>
          </button>
        </div>
      </div>

      {/* Seasons Management Section */}
      <div className="rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-swar-border">
          <div>
            <h4 className="font-serif font-bold text-base text-swar-text">Competition Seasons</h4>
            <p className="text-xs text-swar-muted">Cycles during which artist points and ranks accumulate</p>
          </div>
          <button
            type="button"
            onClick={() => setShowSeasonModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-swar-marigold/15 text-swar-marigold hover:bg-swar-marigold/25 text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus size={13} />
            <span>New Season</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {seasons.map((s) => (
            <div
              key={s.id}
              className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
                s.status === 'ACTIVE'
                  ? 'bg-swar-surface-2 border-swar-blue/40 ring-1 ring-swar-blue/20'
                  : 'bg-swar-surface border-swar-border'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-serif font-bold text-sm text-swar-text">{s.title || s.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-sans font-semibold ${
                    s.status === 'ACTIVE' ? 'bg-swar-blue text-white' : 'bg-swar-card text-swar-muted border border-swar-border'
                  }`}>
                    {s.status}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-swar-muted">
                  {new Date(s.startDate).toLocaleDateString()} — {new Date(s.endDate).toLocaleDateString()}
                </p>
              </div>

              {s.status !== 'ACTIVE' && (
                <button
                  type="button"
                  onClick={() => handleActivateSeason(s.id)}
                  className="w-full py-1.5 text-center text-xs font-semibold bg-swar-card border border-swar-border rounded-lg text-swar-text hover:border-swar-marigold/50 hover:text-swar-marigold transition-colors cursor-pointer"
                >
                  Set as Active Season
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Badges Catalog Section */}
      <div className="rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-swar-border">
          <div>
            <h4 className="font-serif font-bold text-base text-swar-text">Badges & Accolades</h4>
            <p className="text-xs text-swar-muted">Official crests awarded to winners and milestone performers</p>
          </div>
          <span className="text-xs font-mono text-swar-muted font-bold">
            {badges.length} badges in catalog
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {badges.map((b) => (
            <div
              key={b.id}
              className="p-4 rounded-xl bg-swar-surface border border-swar-border flex flex-col justify-between space-y-3 hover:border-swar-marigold/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-swar-card border border-swar-border flex items-center justify-center text-swar-marigold shrink-0">
                  <Trophy size={18} />
                </div>
                <div className="min-w-0">
                  <h5 className="font-serif font-bold text-xs text-swar-text truncate">{b.name}</h5>
                  <p className="text-[10px] text-swar-muted line-clamp-2 mt-0.5">{b.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-swar-border/60 text-[10px] font-mono">
                <span className="text-swar-marigold font-bold">+{b.points || 250} PTS</span>
                <button
                  type="button"
                  onClick={() => setAwardBadgeId(b.id)}
                  className="text-xs text-swar-text hover:text-swar-marigold font-semibold cursor-pointer"
                >
                  Award to Artist →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Points Adjustment Modal */}
      {showPointsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowPointsModal(false)} />
          <div className="relative z-10 w-full max-w-md bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <h3 className="font-serif font-bold text-lg text-swar-text">
              Adjust Artist Leaderboard Points
            </h3>
            <p className="text-xs text-swar-muted">
              Manually add or deduct points for a musician. A required audit reason must be recorded.
            </p>

            <form onSubmit={handleAdjustPoints} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Artist Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. neeraj"
                  value={targetUsername}
                  onChange={(e) => setTargetUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Points Delta (+/-)</label>
                <input
                  type="number"
                  required
                  value={pointsDelta}
                  onChange={(e) => setPointsDelta(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Required Reason *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. 1st Place Challenge Bonus or Penalty for vote manipulation..."
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPointsModal(false)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-swar-marigold text-black font-bold text-xs hover:bg-swar-marigold/90 cursor-pointer shadow-xs"
                >
                  Apply & Record Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mint Badge Modal */}
      {showBadgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowBadgeModal(false)} />
          <div className="relative z-10 w-full max-w-md bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <h3 className="font-serif font-bold text-lg text-swar-text">
              Mint Custom Accolade Badge
            </h3>

            <form onSubmit={handleCreateBadge} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Badge Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master of Sitar 2026"
                  value={newBadge.name}
                  onChange={(e) => setNewBadge({ ...newBadge, name: e.target.value })}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1">Tier</label>
                  <select
                    value={newBadge.tier}
                    onChange={(e) => setNewBadge({ ...newBadge, tier: e.target.value })}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                  >
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                    <option value="bronze">Bronze</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1">Points Value</label>
                  <input
                    type="number"
                    value={newBadge.points}
                    onChange={(e) => setNewBadge({ ...newBadge, points: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Awarded for exceptional sitar virtuosity in Stage challenges"
                  value={newBadge.description}
                  onChange={(e) => setNewBadge({ ...newBadge, description: e.target.value })}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBadgeModal(false)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 font-bold text-xs hover:bg-swar-accent-hover cursor-pointer shadow-xs"
                >
                  Mint Badge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Award Badge Modal */}
      {awardBadgeId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setAwardBadgeId(null)} />
          <div className="relative z-10 w-full max-w-sm bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <h3 className="font-serif font-bold text-base text-swar-text">Award Badge to Artist</h3>
            <form onSubmit={handleAwardBadge} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Artist Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. neeraj"
                  value={awardUsername}
                  onChange={(e) => setAwardUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAwardBadgeId(null)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-swar-marigold text-black font-bold text-xs hover:bg-swar-marigold/90 cursor-pointer shadow-xs"
                >
                  Award Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Season Modal */}
      {showSeasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowSeasonModal(false)} />
          <div className="relative z-10 w-full max-w-md bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <h3 className="font-serif font-bold text-lg text-swar-text">Create Competitive Season</h3>

            <form onSubmit={handleCreateSeason} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Season Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Season 2: Raga Revivals"
                  value={newSeasonTitle}
                  onChange={(e) => setNewSeasonTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={newSeasonStart}
                  onChange={(e) => setNewSeasonStart(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={newSeasonEnd}
                  onChange={(e) => setNewSeasonEnd(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSeasonModal(false)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 font-bold text-xs hover:bg-swar-accent-hover cursor-pointer shadow-xs"
                >
                  Create Season
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
