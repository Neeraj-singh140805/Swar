import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Briefcase, 
  Plus, 
  Send, 
  Calendar, 
  Clock, 
  DollarSign, 
  Tag, 
  Filter, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Flag, 
  UserCheck, 
  Sparkles,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Opportunity, OpportunityResponse } from '../../../../shared/types';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { soundFx } from '../../lib/soundFx';

export const OpportunitiesBoard: React.FC = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedInstrument, setSelectedInstrument] = useState<string>('All');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [respondingTo, setRespondingTo] = useState<Opportunity | null>(null);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newInstruments, setNewInstruments] = useState('');
  const [newGenres, setNewGenres] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Respond form state
  const [respMessage, setRespMessage] = useState('');
  const [respRole, setRespRole] = useState('Instrumentalist');
  const [respSampleUrl, setRespSampleUrl] = useState('');
  const [respFee, setRespFee] = useState('');
  const [isSendingResp, setIsSendingResp] = useState(false);
  const [respSuccess, setRespSuccess] = useState(false);

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const data = await api.getOpportunities({
        instrument: selectedInstrument !== 'All' ? selectedInstrument : undefined,
        genre: selectedGenre !== 'All' ? selectedGenre : undefined
      });
      setOpportunities(data);
    } catch (err: any) {
      console.error('Failed to load opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, [selectedInstrument, selectedGenre]);

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim() || !newDeadline) return;
    setIsSubmitting(true);
    try {
      const insts = newInstruments.split(',').map(s => s.trim()).filter(Boolean);
      const gnrs = newGenres.split(',').map(s => s.trim()).filter(Boolean);

      const created = await api.createOpportunity({
        title: newTitle.trim(),
        description: newDescription.trim(),
        instruments: insts.length ? insts : ['Any Instrument'],
        genres: gnrs.length ? gnrs : ['Fusion'],
        deadline: new Date(newDeadline).toISOString(),
        budget: newBudget.trim() || undefined
      });

      setOpportunities(prev => [created, ...prev]);
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewInstruments('');
      setNewGenres('');
      setNewDeadline('');
      setNewBudget('');
      confetti({ particleCount: 40, spread: 50 });
      soundFx.playChime();
    } catch (err: any) {
      alert(err.message || 'Failed to post opportunity');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingTo || !respMessage.trim() || !respRole.trim()) return;
    setIsSendingResp(true);
    try {
      await api.respondToOpportunity(respondingTo.id, {
        message: respMessage.trim(),
        role: respRole.trim(),
        sampleUrl: respSampleUrl.trim() || undefined,
        proposedFee: respFee.trim() || undefined
      });

      setRespSuccess(true);
      confetti({ particleCount: 50, spread: 60 });
      soundFx.playChime();
      setTimeout(() => {
        setRespondingTo(null);
        setRespSuccess(false);
        setRespMessage('');
        setRespSampleUrl('');
        setRespFee('');
        fetchOpportunities();
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to submit proposal');
    } finally {
      setIsSendingResp(false);
    }
  };

  const handleCloseOpportunity = async (id: string) => {
    if (!confirm('Are you sure you want to close this opportunity?')) return;
    try {
      await api.closeOpportunity(id);
      setOpportunities(prev => prev.map(o => o.id === id ? { ...o, status: 'CLOSED' } : o));
    } catch (err: any) {
      alert(err.message || 'Failed to close opportunity');
    }
  };

  const INSTRUMENT_FILTERS = ['All', 'Tabla', 'Sitar', 'Vocals', 'Flute', 'Guitar', 'Harmonium', 'Production'];
  const GENRE_FILTERS = ['All', 'Hindustani', 'Carnatic', 'Sufi', 'Indie', 'Classical Fusion', 'Folk'];

  return (
    <div className="space-y-6">
      {/* Top Banner and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-[var(--surface)] border border-[var(--border)]">
        <div>
          <h2 className="font-serif font-bold text-xl text-[var(--text)] flex items-center gap-2">
            <Briefcase size={22} className="text-[var(--accent)]" />
            <span>Opportunities & Gig Board</span>
          </h2>
          <p className="text-xs text-[var(--muted)] mt-1">
            Real collaboration calls, session work, and sync requests posted by verified musicians.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              alert('Please sign in to post an opportunity');
              return;
            }
            setIsCreateOpen(true);
          }}
          className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
        >
          <Plus size={16} />
          <span>Post an Opportunity</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-[var(--muted)] shrink-0 font-semibold text-[11px]">Instrument:</span>
          {INSTRUMENT_FILTERS.map(inst => (
            <button
              key={inst}
              type="button"
              onClick={() => setSelectedInstrument(inst)}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer shrink-0 font-medium ${
                selectedInstrument === inst
                  ? 'bg-[var(--accent)] text-slate-950 font-bold'
                  : 'bg-[var(--card)] hover:bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
              }`}
            >
              {inst}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-[var(--muted)] shrink-0 font-semibold text-[11px]">Genre:</span>
          {GENRE_FILTERS.map(gnr => (
            <button
              key={gnr}
              type="button"
              onClick={() => setSelectedGenre(gnr)}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer shrink-0 font-medium ${
                selectedGenre === gnr
                  ? 'bg-[var(--accent)] text-slate-950 font-bold'
                  : 'bg-[var(--card)] hover:bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
              }`}
            >
              {gnr}
            </button>
          ))}
        </div>
      </div>

      {/* Opportunities Grid / List */}
      {loading ? (
        <div className="py-20 text-center text-xs text-[var(--muted)] animate-pulse">
          Loading active opportunities...
        </div>
      ) : opportunities.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-[var(--surface)]/40 border border-dashed border-[var(--border)] p-8 space-y-3">
          <Briefcase size={36} className="mx-auto text-[var(--muted)] opacity-50" />
          <h4 className="font-serif font-bold text-base text-[var(--text)]">No Opportunities Found</h4>
          <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
            No active postings match your selected filters. Be the first to post a call for a vocal take, sitar alaap, or tabla track!
          </p>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-sm mt-2"
          >
            Post the First Opportunity
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map(op => {
            const isAuthor = user?.id === op.authorId;
            const isClosed = op.status === 'CLOSED';
            const isArchived = op.status === 'ARCHIVED';

            return (
              <div 
                key={op.id}
                className={`p-6 rounded-3xl bg-[var(--surface)] border transition-all space-y-4 flex flex-col justify-between ${
                  isClosed || isArchived ? 'border-[var(--border)] opacity-70' : 'border-[var(--border)] hover:border-[var(--accent)]/50 shadow-sm'
                }`}
              >
                <div className="space-y-3">
                  {/* Author & Status Chips */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-[var(--card)] border border-[var(--border)] shrink-0 flex items-center justify-center font-bold text-xs text-[var(--accent)]">
                        {op.authorAvatar ? (
                          <img src={op.authorAvatar} alt={op.authorName} className="w-full h-full object-cover" />
                        ) : (
                          op.authorName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[var(--text)] block truncate">{op.authorName}</span>
                        <span className="text-[10px] font-mono text-[var(--muted)] block">@{op.authorUsername}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {op.budget && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-mono font-bold">
                          {op.budget}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                        isClosed ? 'bg-rose-500/15 text-rose-400' : isArchived ? 'bg-slate-700 text-slate-300' : 'bg-emerald-500/15 text-emerald-400'
                      }`}>
                        {op.status}
                      </span>
                    </div>
                  </div>

                  {/* Title and Description */}
                  <div>
                    <h3 className="font-serif font-bold text-base text-[var(--text)] leading-snug">
                      {op.title}
                    </h3>
                    <p className="text-xs text-[var(--muted)] mt-1.5 line-clamp-3 leading-relaxed">
                      {op.description}
                    </p>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {op.instruments.map((inst, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)] text-[10px] font-mono text-[var(--text)]">
                        {inst}
                      </span>
                    ))}
                    {op.genres.map((gnr, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-mono font-bold">
                        {gnr}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer and Respond Button */}
                <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--muted)]">
                    <Clock size={12} />
                    <span>Due: {new Date(op.deadline).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isAuthor ? (
                      op.status === 'OPEN' && (
                        <button
                          type="button"
                          onClick={() => handleCloseOpportunity(op.id)}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--muted)] hover:text-rose-400 hover:border-rose-400/40 cursor-pointer"
                        >
                          Close Call
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={isClosed || isArchived}
                        onClick={() => {
                          if (!user) {
                            alert('Please sign in to respond to opportunities');
                            return;
                          }
                          setRespondingTo(op);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-[var(--accent)] text-slate-950 font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                      >
                        Respond
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: Post An Opportunity */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="font-serif font-bold text-lg text-[var(--text)]">Post an Opportunity</h3>
              <button 
                onClick={() => setIsCreateOpen(false)} 
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOpportunity} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Need authentic tabla bols for 60s indie film reel"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Description & Requirements</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe your vision, reference tracks, stems needed, and session deliverables..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Instruments (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Tabla, Sitar, Vocals"
                    value={newInstruments}
                    onChange={(e) => setNewInstruments(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Genres (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Classical Fusion, Indie"
                    value={newGenres}
                    onChange={(e) => setNewGenres(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Budget / Compensation (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹5,000 or 50% Master Split"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 rounded-xl bg-[var(--accent)] text-slate-950 font-bold text-xs hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md"
                >
                  {isSubmitting ? 'Posting...' : 'Publish Call'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Respond / Structured Proposal */}
      {respondingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="font-serif font-bold text-base text-[var(--text)]">Respond to Call</h3>
                <p className="text-xs text-[var(--muted)] truncate">{respondingTo.title}</p>
              </div>
              <button 
                onClick={() => setRespondingTo(null)} 
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {respSuccess ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-emerald-400" />
                <h4 className="font-serif font-bold text-sm text-[var(--text)]">Proposal Dispatched!</h4>
                <p className="text-xs text-[var(--muted)]">The creator has received your proposal in their inbox.</p>
              </div>
            ) : (
              <form onSubmit={handleSendResponse} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Your Pitch / Proposal Note</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your setup, your creative approach, and when you can deliver takes..."
                    value={respMessage}
                    onChange={(e) => setRespMessage(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Your Role / Instrument</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tabla / Percussion"
                      value={respRole}
                      onChange={(e) => setRespRole(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Proposed Terms / Fee</label>
                    <input
                      type="text"
                      placeholder="e.g. ₹3,500 or 50% split"
                      value={respFee}
                      onChange={(e) => setRespFee(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">Portfolio Sample Link (Optional)</label>
                  <input
                    type="url"
                    placeholder="https://soundcloud.com/... or Google Drive"
                    value={respSampleUrl}
                    onChange={(e) => setRespSampleUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--card)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setRespondingTo(null)}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingResp}
                    className="px-6 py-2 rounded-xl bg-[var(--accent)] text-slate-950 font-bold text-xs hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md"
                  >
                    {isSendingResp ? 'Submitting...' : 'Send Proposal'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
