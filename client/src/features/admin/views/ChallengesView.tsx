import React, { useState } from 'react';
import { 
  Trophy, 
  Award, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Copy, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Eye, 
  Upload, 
  Gift, 
  Sparkles, 
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Send,
  MoreVertical,
  X
} from 'lucide-react';
import { Challenge, Contest, ChallengeStatus } from '../../stage/types';
import { stageService } from '../../stage/stageService';
import { RightDrawer } from '../components/RightDrawer';

interface ChallengesViewProps {
  challenges: Challenge[];
  contests: Contest[];
  onRefresh: () => void;
  onAnnounceWinners: (challenge: Challenge) => void;
  openCreateWizard?: boolean;
  onCloseCreateWizard?: () => void;
}

export const ChallengesView: React.FC<ChallengesViewProps> = ({
  challenges,
  contests,
  onRefresh,
  onAnnounceWinners,
  openCreateWizard = false,
  onCloseCreateWizard
}) => {
  const [activeTab, setActiveTab] = useState<'challenges' | 'contests'>('challenges');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Drawer / Wizard state
  const [isDrawerOpen, setIsDrawerOpen] = useState(openCreateWizard);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [editingItem, setEditingItem] = useState<any>({
    genre: 'Classical Fusion',
    instrument: 'Vocals',
    status: 'DRAFT',
    startAt: new Date().toISOString(),
    endAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    tags: ['Fusion'],
    rules: ['Original tracks only', 'Must incorporate the provided stems']
  });

  // Action status feedback
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation state
  const [deleteItem, setDeleteItem] = useState<{ id: string; title: string; type: 'challenge' | 'contest' } | null>(null);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');

  // Synchronize external open trigger
  React.useEffect(() => {
    if (openCreateWizard) {
      setIsDrawerOpen(true);
      setWizardStep(1);
    }
  }, [openCreateWizard]);

  const items: any[] = activeTab === 'challenges' ? challenges : contests;

  const filteredItems = items.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.title?.toLowerCase().includes(q) ||
        (item.genre && item.genre.toLowerCase().includes(q)) ||
        (item.tagline && item.tagline.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'LIVE':
      case 'OPEN':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">● LIVE</span>;
      case 'UPCOMING':
      case 'SCHEDULED':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-blue-500/15 text-blue-500 border border-blue-500/30">UPCOMING</span>;
      case 'JUDGING':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">JUDGING</span>;
      case 'CLOSED':
      case 'PAST':
      case 'RESULTS':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-swar-muted/20 text-swar-muted border border-swar-border">CLOSED</span>;
      case 'DRAFT':
      default:
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-swar-marigold/15 text-swar-marigold border border-swar-marigold/30">DRAFT</span>;
    }
  };

  // --- Handlers ---
  const handleOpenCreate = () => {
    setEditingItem({
      genre: 'Classical Fusion',
      instrument: 'Vocals',
      status: 'DRAFT',
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      tags: ['Fusion'],
      rules: ['Original tracks only', 'Must incorporate the provided stems']
    });
    setWizardStep(1);
    setIsDrawerOpen(true);
  };

  const handleEdit = (item: any) => {
    setEditingItem({ ...item });
    setWizardStep(1);
    setIsDrawerOpen(true);
  };

  const handleDuplicate = (item: any) => {
    setEditingItem({
      ...item,
      id: undefined,
      title: `${item.title} (Copy)`,
      status: 'DRAFT'
    });
    setWizardStep(1);
    setIsDrawerOpen(true);
  };

  const handlePublish = async (id: string) => {
    try {
      if (activeTab === 'challenges') {
        await stageService.publishChallenge(id);
      } else {
        await stageService.updateContest(id, { status: 'OPEN' });
      }
      setStatusMsg({ type: 'success', text: 'Item published successfully and is now active for users!' });
      onRefresh();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to publish' });
    }
  };

  const handleCloseEarly = async (id: string) => {
    try {
      if (activeTab === 'challenges') {
        await stageService.updateChallenge(id, { status: 'PAST', endAt: new Date().toISOString() });
      } else {
        await stageService.updateContest(id, { status: 'RESULTS' });
      }
      setStatusMsg({ type: 'success', text: 'Challenge marked as closed.' });
      onRefresh();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to close' });
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteItem) return;
    try {
      if (deleteItem.type === 'challenge') {
        await stageService.deleteChallenge(deleteItem.id);
      } else {
        await stageService.deleteContest(deleteItem.id);
      }
      setStatusMsg({ type: 'success', text: `${deleteItem.title} deleted permanently.` });
      setDeleteItem(null);
      setDeleteConfirmationInput('');
      onRefresh();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to delete' });
    }
  };

  const handleSaveWizard = async () => {
    if (!editingItem.title || !editingItem.genre) {
      setStatusMsg({ type: 'error', text: 'Title and genre are required.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        ...editingItem,
        startAt: editingItem.startAt || new Date().toISOString(),
        endAt: editingItem.endAt || new Date(Date.now() + 7 * 86400000).toISOString(),
        startDate: editingItem.startAt || new Date().toISOString(),
        endDate: editingItem.endAt || new Date(Date.now() + 7 * 86400000).toISOString()
      };

      if (activeTab === 'challenges') {
        if (editingItem.id) {
          await stageService.updateChallenge(editingItem.id, payload);
          setStatusMsg({ type: 'success', text: 'Challenge updated successfully.' });
        } else {
          await stageService.createChallenge(payload);
          setStatusMsg({ type: 'success', text: 'Challenge created as draft. Click Publish when ready!' });
        }
      } else {
        if (editingItem.id) {
          await stageService.updateContest(editingItem.id, payload);
          setStatusMsg({ type: 'success', text: 'Contest updated successfully.' });
        } else {
          await stageService.createContest(payload);
          setStatusMsg({ type: 'success', text: 'Contest created successfully.' });
        }
      }

      setIsDrawerOpen(false);
      if (onCloseCreateWizard) onCloseCreateWizard();
      onRefresh();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50">
      {/* Toast Alert */}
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

      {/* Header and Mode Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center p-1 bg-swar-surface border border-swar-border rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('challenges')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'challenges'
                ? 'bg-swar-card text-swar-text shadow-xs border border-swar-border'
                : 'text-swar-muted hover:text-swar-text'
            }`}
          >
            <Trophy size={14} className={activeTab === 'challenges' ? 'text-swar-marigold' : ''} />
            <span>Challenges ({challenges.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contests')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'contests'
                ? 'bg-swar-card text-swar-text shadow-xs border border-swar-border'
                : 'text-swar-muted hover:text-swar-text'
            }`}
          >
            <Award size={14} className={activeTab === 'contests' ? 'text-amber-500' : ''} />
            <span>Contests ({contests.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-swar-marigold text-black rounded-xl text-xs font-bold hover:bg-swar-marigold/90 transition-all shadow-xs cursor-pointer"
        >
          <Plus size={16} />
          <span>New {activeTab === 'challenges' ? 'Challenge' : 'Contest'}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-swar-card border border-swar-border rounded-2xl">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-swar-muted" />
          <input
            type="text"
            placeholder={`Filter ${activeTab} by title, genre, or tags...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['ALL', 'LIVE', 'SCHEDULED', 'DRAFT', 'CLOSED'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-sans font-medium transition-colors cursor-pointer shrink-0 ${
                statusFilter === s
                  ? 'bg-swar-accent text-slate-950 font-bold shadow-xs'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Challenges Table */}
      <div className="bg-swar-card border border-swar-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-swar-text">
            <thead className="bg-swar-surface/60 border-b border-swar-border font-mono text-[11px] text-swar-muted uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Title & Info</th>
                <th className="px-4 py-3.5">Genre / Instrument</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Schedule (UTC)</th>
                <th className="px-4 py-3.5">Participation</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-swar-border/60">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    No {activeTab} match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const deadline = item.endAt || item.endDate;
                  const isClosed = item.status === 'CLOSED';
                  return (
                    <tr key={item.id} className="hover:bg-swar-surface/40 transition-colors">
                      <td className="px-5 py-4 min-w-[220px]">
                        <div className="flex items-center gap-3">
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              className="w-10 h-10 rounded-xl object-cover border border-swar-border shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-swar-surface flex items-center justify-center text-swar-marigold border border-swar-border shrink-0">
                              <Trophy size={18} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-swar-text truncate">{item.title}</p>
                            <p className="text-[11px] text-swar-muted truncate">{item.tagline || 'Official Challenge'}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-medium">{item.genre}</span>
                        <span className="text-[11px] text-swar-muted block">{item.instrument}</span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        {getStatusBadge(item.status)}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap font-mono text-[11px] text-swar-muted">
                        <div>End: {deadline ? new Date(deadline).toLocaleDateString() : 'No date'}</div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span><strong>{item.entriesCount || 0}</strong> entries</span>
                          <span className="text-swar-muted"><strong>{item.votesCount || 0}</strong> votes</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handlePublish(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Publish Live for users"
                            >
                              Publish
                            </button>
                          )}

                          {item.status === 'LIVE' && (
                            <button
                              type="button"
                              onClick={() => handleCloseEarly(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Close challenge early"
                            >
                              Close
                            </button>
                          )}

                          {isClosed && (
                            <button
                              type="button"
                              onClick={() => onAnnounceWinners(item as Challenge)}
                              className="px-2.5 py-1 rounded-lg bg-swar-marigold/15 text-swar-marigold hover:bg-swar-marigold/25 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                              title="Announce official winners"
                            >
                              <Sparkles size={11} />
                              <span>Winners</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            className="p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface cursor-pointer"
                            title="Duplicate as template"
                          >
                            <Copy size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteItem({ id: item.id, title: item.title, type: activeTab === 'challenges' ? 'challenge' : 'contest' })}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 size={15} />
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

      {/* Creation & Edit Multi-Step Drawer Wizard */}
      <RightDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          if (onCloseCreateWizard) onCloseCreateWizard();
        }}
        title={editingItem.id ? `Edit ${editingItem.title}` : `Create New ${activeTab === 'challenges' ? 'Challenge' : 'Contest'}`}
        description="Configure rules, audio stems, schedule, and rewards"
        width="max-w-2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              disabled={wizardStep === 1}
              onClick={() => setWizardStep(prev => Math.max(1, prev - 1))}
              className="px-4 py-2 rounded-xl border border-swar-border text-xs font-medium text-swar-text hover:bg-swar-surface disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>
            <div className="flex items-center gap-2">
              {wizardStep < 5 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep(prev => Math.min(5, prev + 1))}
                  className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover cursor-pointer"
                >
                  Continue →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSaveWizard}
                  className="px-5 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold hover:bg-swar-marigold/90 cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : editingItem.id ? 'Save Changes' : 'Create Draft'}
                </button>
              )}
            </div>
          </div>
        }
      >
        {/* Step Indicator Tabs */}
        <div className="flex items-center justify-between pb-4 border-b border-swar-border text-xs">
          {[
            { num: 1, label: 'Basics' },
            { num: 2, label: 'Rules' },
            { num: 3, label: 'Assets' },
            { num: 4, label: 'Schedule' },
            { num: 5, label: 'Rewards' }
          ].map(s => (
            <button
              key={s.num}
              type="button"
              onClick={() => setWizardStep(s.num)}
              className={`flex items-center gap-1.5 cursor-pointer ${
                wizardStep === s.num ? 'text-swar-marigold font-bold' : 'text-swar-muted hover:text-swar-text'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono ${
                wizardStep === s.num ? 'bg-swar-marigold text-black font-bold' : 'bg-swar-surface text-swar-muted'
              }`}>
                {s.num}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Wizard Step 1: Basics */}
        {wizardStep === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">
                Challenge Title *
              </label>
              <input
                type="text"
                required
                value={editingItem.title || ''}
                onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                placeholder="e.g. Raag & Resonance: Fusion 2026"
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">
                Tagline / Subheading
              </label>
              <input
                type="text"
                value={editingItem.tagline || ''}
                onChange={(e) => setEditingItem({ ...editingItem, tagline: e.target.value })}
                placeholder="e.g. Blend classical sitar with ambient modular synth"
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Genre *</label>
                <input
                  type="text"
                  required
                  value={editingItem.genre || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, genre: e.target.value })}
                  placeholder="Classical Fusion"
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Instrument</label>
                <input
                  type="text"
                  value={editingItem.instrument || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, instrument: e.target.value })}
                  placeholder="Vocals / Multi-instrumental"
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">Cover Image URL</label>
              <input
                type="url"
                value={editingItem.coverUrl || ''}
                onChange={(e) => setEditingItem({ ...editingItem, coverUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>
          </div>
        )}

        {/* Wizard Step 2: Rules & Brief */}
        {wizardStep === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">Creative Brief</label>
              <textarea
                rows={4}
                value={editingItem.brief || ''}
                onChange={(e) => setEditingItem({ ...editingItem, brief: e.target.value })}
                placeholder="Detail the creative context, mood, scales, and expected submission format..."
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">
                Eligibility & Rules (one per line)
              </label>
              <textarea
                rows={4}
                value={Array.isArray(editingItem.rules) ? editingItem.rules.join('\n') : ''}
                onChange={(e) => setEditingItem({ ...editingItem, rules: e.target.value.split('\n').filter(Boolean) })}
                placeholder="Must be original compositions&#10;Track length: 2 to 5 minutes&#10;MP3 or WAV up to 50MB"
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
              />
            </div>
          </div>
        )}

        {/* Wizard Step 3: Assets & Stem Packs */}
        {wizardStep === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">Stem Pack Download URL</label>
              <input
                type="url"
                value={editingItem.stemPackUrl || ''}
                onChange={(e) => setEditingItem({ ...editingItem, stemPackUrl: e.target.value })}
                placeholder="https://cdn.swar.music/stems/fusion_pack.zip"
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Stem Pack Name</label>
                <input
                  type="text"
                  value={editingItem.stemPackName || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, stemPackName: e.target.value })}
                  placeholder="Raag_Bhairavi_Stems.zip"
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Stem Count</label>
                <input
                  type="number"
                  value={editingItem.stemCount || 4}
                  onChange={(e) => setEditingItem({ ...editingItem, stemCount: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
            </div>
          </div>
        )}

        {/* Wizard Step 4: Schedule */}
        {wizardStep === 4 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">Start Date & Time (UTC)</label>
              <input
                type="datetime-local"
                value={editingItem.startAt ? new Date(editingItem.startAt).toISOString().slice(0, 16) : ''}
                onChange={(e) => setEditingItem({ ...editingItem, startAt: new Date(e.target.value).toISOString() })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-swar-muted mb-1.5">Submission Deadline (UTC)</label>
              <input
                type="datetime-local"
                value={editingItem.endAt ? new Date(editingItem.endAt).toISOString().slice(0, 16) : ''}
                onChange={(e) => setEditingItem({ ...editingItem, endAt: new Date(e.target.value).toISOString() })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div className="p-3 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-muted">
              💡 <strong>UTC Rule:</strong> Dates are stored in standardized UTC and automatically converted to the participant's local timezone when rendered.
            </div>
          </div>
        )}

        {/* Wizard Step 5: Rewards & Live Preview */}
        {wizardStep === 5 && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Leaderboard Points Award</label>
                <input
                  type="number"
                  value={editingItem.reward?.points || 500}
                  onChange={(e) => setEditingItem({
                    ...editingItem,
                    reward: { ...editingItem.reward, points: parseInt(e.target.value, 10) || 500 }
                  })}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">Prize / Spotlight Text</label>
                <input
                  type="text"
                  value={editingItem.reward?.spotlight || 'Hero spotlight on SWAR homepage'}
                  onChange={(e) => setEditingItem({
                    ...editingItem,
                    reward: { ...editingItem.reward, spotlight: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>
            </div>

            {/* Live User Card Preview */}
            <div className="pt-4 border-t border-swar-border">
              <p className="text-xs font-mono uppercase tracking-wider text-swar-muted mb-2 font-bold">
                Musician Card Live Preview
              </p>
              <div className="p-4 bg-swar-surface border border-swar-border rounded-2xl max-w-sm shadow-xs">
                <div className="h-32 rounded-xl bg-swar-card overflow-hidden relative mb-3 border border-swar-border">
                  {editingItem.coverUrl ? (
                    <img src={editingItem.coverUrl} alt="Cover preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-swar-accent bg-swar-surface-2">
                      <Trophy size={28} />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-black/60 text-swar-marigold backdrop-blur-xs">
                    {editingItem.genre || 'Fusion'}
                  </span>
                </div>
                <h4 className="font-serif font-bold text-sm text-swar-text truncate">{editingItem.title || 'Untitled Challenge'}</h4>
                <p className="text-[11px] text-swar-muted truncate mb-2">{editingItem.tagline || 'Challenge brief description'}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-swar-marigold font-bold pt-2 border-t border-swar-border">
                  <span>+{editingItem.reward?.points || 500} PTS</span>
                  <span className="text-swar-muted">DRAFT</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </RightDrawer>

      {/* Delete Confirmation Modal */}
      {deleteItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeleteItem(null)} />
          <div className="relative z-10 w-full max-w-md bg-swar-card border border-rose-500/40 rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2 rounded-xl bg-rose-500/10">
                <Trash2 size={20} />
              </div>
              <h3 className="font-serif font-bold text-lg">Confirm Permanent Deletion</h3>
            </div>

            <p className="text-xs text-swar-muted leading-relaxed">
              This will permanently delete <strong>"{deleteItem.title}"</strong> and all submitted entries.
              To confirm, please type <span className="font-mono text-rose-400 font-bold">DELETE</span> below:
            </p>

            <input
              type="text"
              placeholder="Type DELETE to confirm"
              value={deleteConfirmationInput}
              onChange={(e) => setDeleteConfirmationInput(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-swar-surface border border-rose-500/30 rounded-xl text-xs text-swar-text font-mono focus:outline-none focus:border-rose-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteItem(null)}
                className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmationInput !== 'DELETE'}
                onClick={handleDeleteConfirmed}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-40 cursor-pointer shadow-xs"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
