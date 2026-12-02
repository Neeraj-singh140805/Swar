import React, { useState, useEffect } from 'react';
import { 
  Music, 
  Play, 
  Pause, 
  CheckCircle2, 
  Flag, 
  XCircle, 
  Trophy, 
  AlertTriangle, 
  Search, 
  Filter, 
  Clock, 
  Heart,
  Volume2,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';
import { RightDrawer } from '../components/RightDrawer';

interface EntriesViewProps {
  challenges: any[];
}

export const EntriesView: React.FC<EntriesViewProps> = ({ challenges }) => {
  const [entries, setEntries] = useState<any[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Audio Playback
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  // Moderation modal / drawer
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null);
  const [disqualifyReason, setDisqualifyReason] = useState('');
  const [actionStatus, setActionStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const challengeId = selectedChallengeId === 'ALL' ? undefined : selectedChallengeId;
      const data = await api.adminGetEntries(challengeId);
      setEntries(data || []);
    } catch (err: any) {
      console.error('Failed to load entries:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [selectedChallengeId]);

  // Handle Play/Pause
  const togglePlay = (id: string, audioUrl: string) => {
    if (playingId === id) {
      audioElement?.pause();
      setPlayingId(null);
    } else {
      if (audioElement) audioElement.pause();
      const audio = new Audio(audioUrl);
      audio.play().catch(() => console.warn('Audio playback failed'));
      audio.onended = () => setPlayingId(null);
      setAudioElement(audio);
      setPlayingId(id);
    }
  };

  const handleModerate = async (id: string, status: 'APPROVED' | 'FLAGGED' | 'DISQUALIFIED') => {
    try {
      await api.adminModerateEntry(id, status, status === 'DISQUALIFIED' ? disqualifyReason : undefined);
      setActionStatus({ type: 'success', text: `Entry successfully marked as ${status}.` });
      setSelectedEntry(null);
      setDisqualifyReason('');
      loadEntries();
    } catch (err: any) {
      setActionStatus({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  const filteredEntries = entries.filter((e) => {
    if (statusFilter !== 'ALL' && e.moderationStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (e.title && e.title.toLowerCase().includes(q)) ||
        (e.artistName && e.artistName.toLowerCase().includes(q)) ||
        (e.artistUsername && e.artistUsername.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in-50">
      {actionStatus && (
        <div className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs font-semibold ${
          actionStatus.type === 'success' 
            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' 
            : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
        }`}>
          <span>{actionStatus.text}</span>
          <button onClick={() => setActionStatus(null)} className="cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filter Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-swar-card border border-swar-border rounded-2xl">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-swar-muted" />
            <input
              type="text"
              placeholder="Search submissions by title or artist..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
            />
          </div>

          <select
            value={selectedChallengeId}
            onChange={(e) => setSelectedChallengeId(e.target.value)}
            className="px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-medium focus:outline-none focus:border-swar-marigold cursor-pointer"
          >
            <option value="ALL">All Challenges</option>
            {challenges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['ALL', 'APPROVED', 'PENDING', 'FLAGGED', 'DISQUALIFIED'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer shrink-0 ${
                statusFilter === s
                  ? 'bg-swar-accent text-slate-950 font-bold'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Entries Table */}
      <div className="bg-swar-card border border-swar-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-swar-text">
            <thead className="bg-swar-surface/60 border-b border-swar-border font-mono text-[11px] text-swar-muted uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Submission & Waveform</th>
                <th className="px-4 py-3.5">Artist</th>
                <th className="px-4 py-3.5">Challenge</th>
                <th className="px-4 py-3.5">Votes & Velocity</th>
                <th className="px-4 py-3.5">Moderation</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-swar-border/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    Loading submissions...
                  </td>
                </tr>
              ) : filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    No submissions found.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const isPlaying = playingId === entry.id;
                  const isAnomaly = entry.anomalyScore && entry.anomalyScore > 0.7;
                  return (
                    <tr key={entry.id} className="hover:bg-swar-surface/40 transition-colors">
                      <td className="px-5 py-4 min-w-[260px]">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => togglePlay(entry.id, entry.audioUrl || '/demo-track.mp3')}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isPlaying ? 'bg-swar-accent text-slate-950 shadow-xs' : 'bg-swar-surface text-swar-text hover:bg-swar-blue hover:text-white'
                            }`}
                          >
                            {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-swar-text truncate">{entry.title}</p>
                            {/* Stylized CSS Waveform */}
                            <div className="flex items-center gap-0.5 mt-1.5 h-3">
                              {(entry.waveform || [20, 50, 80, 40, 90, 60, 30, 75, 45, 60, 85, 30, 65, 40]).map((h: number, i: number) => (
                                <span
                                  key={i}
                                  className={`w-1 rounded-full transition-all ${
                                    isPlaying ? 'bg-swar-marigold animate-pulse' : 'bg-swar-border'
                                  }`}
                                  style={{ height: `${Math.max(15, h)}%` }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-medium">{entry.artistName}</span>
                        <span className="text-[11px] font-mono text-swar-muted block">@{entry.artistUsername}</span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-xs font-semibold text-swar-text">{entry.challengeTitle || 'Challenge'}</span>
                        <span className="text-[11px] text-swar-muted block">
                          {entry.submittedAt ? new Date(entry.submittedAt).toLocaleDateString() : ''}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold flex items-center gap-1 text-rose-500">
                            <Heart size={12} className="fill-rose-500" />
                            {entry.votesCount || 0}
                          </span>
                          {isAnomaly && (
                            <span 
                              className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-0.5"
                              title="Abnormal vote velocity detected (multiple votes from single IP)"
                            >
                              <AlertTriangle size={9} />
                              ANOMALY
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                          entry.moderationStatus === 'APPROVED' 
                            ? 'bg-emerald-500/15 text-emerald-500' 
                            : entry.moderationStatus === 'FLAGGED'
                            ? 'bg-amber-500/15 text-amber-500'
                            : entry.moderationStatus === 'DISQUALIFIED'
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-swar-marigold/15 text-swar-marigold'
                        }`}>
                          {entry.moderationStatus || 'PENDING'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleModerate(entry.id, 'APPROVED')}
                            className="p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                            title="Approve entry"
                          >
                            <CheckCircle2 size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleModerate(entry.id, 'FLAGGED')}
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                            title="Flag for investigation"
                          >
                            <Flag size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedEntry(entry)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Disqualify"
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disqualify Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setSelectedEntry(null)} />
          <div className="relative z-10 w-full max-w-md bg-swar-card border border-rose-500/40 rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <h3 className="font-serif font-bold text-lg text-rose-500">
              Disqualify Submission
            </h3>
            <p className="text-xs text-swar-muted">
              Disqualifying <strong>"{selectedEntry.title}"</strong> by <strong>{selectedEntry.artistName}</strong> will remove it from leaderboard rankings. Please specify the justification:
            </p>

            <textarea
              rows={3}
              value={disqualifyReason}
              onChange={(e) => setDisqualifyReason(e.target.value)}
              placeholder="e.g. Ineligible stems used, copyright violation, or automated vote manipulation..."
              className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-rose-500 resize-none"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleModerate(selectedEntry.id, 'DISQUALIFIED')}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer shadow-xs"
              >
                Confirm Disqualification
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
