import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  X, 
  Send, 
  Sparkles, 
  Sliders, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  FileText
} from 'lucide-react';
import { MusicianProfile, CompensationType } from '../../../../shared/types';
import { api, tokenStorage } from '../../lib/api';

interface ProposalModalProps {
  recipient: MusicianProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialTitle?: string;
  initialConcept?: string;
  initialGenre?: string;
  initialRole?: string;
}

export const ProposalModal: React.FC<ProposalModalProps> = ({
  recipient,
  isOpen,
  onClose,
  onSuccess,
  initialTitle,
  initialConcept,
  initialGenre,
  initialRole
}) => {
  const [projectTitle, setProjectTitle] = useState('');
  const [projectConcept, setProjectConcept] = useState('');
  const [targetGenre, setTargetGenre] = useState('');
  const [roleRequested, setRoleRequested] = useState('');
  const [royaltySplit, setRoyaltySplit] = useState<number>(50); // 50/50 default
  const [timeline, setTimeline] = useState('2-3 weeks for first stem draft');
  const [collaborationType, setCollaborationType] = useState<'REMOTE' | 'IN_STUDIO' | 'HYBRID'>('REMOTE');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (recipient) {
      setTargetGenre(initialGenre || recipient.genres[0] || 'Indie Fusion');
      setRoleRequested(initialRole || recipient.primaryProfession);
      setRoyaltySplit(50);
      setProjectTitle(initialTitle || '');
      setProjectConcept(initialConcept || '');
      setError(null);
      setIsSuccess(false);
    }
  }, [recipient, initialTitle, initialConcept, initialGenre, initialRole]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !recipient) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!tokenStorage.get()) {
      setError('Please log in or sign up to send collaboration proposals.');
      return;
    }

    if (!projectTitle.trim() || !projectConcept.trim()) {
      setError('Please provide a project title and creative pitch.');
      return;
    }

    setLoading(true);
    try {
      const budgetDescription = `${royaltySplit}/${100 - royaltySplit} Master & Publishing Split`;

      await api.sendCollabRequest({
        recipientId: recipient.userId,
        projectTitle: projectTitle.trim(),
        projectConcept: projectConcept.trim(),
        targetGenre,
        roleRequested,
        collaborationType,
        compensationType: 'ROYALTY_SPLIT',
        budget: budgetDescription,
        timeline
      });

      // Trigger celebration confetti burst on submission
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F2A33A', '#C25F12', '#183B2B', '#10B981'],
        ticks: 200,
        scalar: 1.1
      });

      setIsSuccess(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
        setIsSuccess(false);
      }, 1600);
    } catch (err: any) {
      setError(err.message || 'Could not send proposal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 12 }}
        transition={{ type: 'spring', damping: 26, stiffness: 360 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-swar-card w-full max-w-xl rounded-2xl border border-swar-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[var(--swar-surface-2)] text-[var(--swar-text)] flex items-center justify-between border-b border-[var(--swar-border)]">
          <div className="flex items-center gap-3">
            <img
              src={recipient.avatarUrl}
              alt={recipient.fullName}
              className="w-11 h-11 rounded-full object-cover border-2 border-[var(--swar-border)] shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 id="proposal-modal-title" className="font-serif text-lg font-bold text-[var(--swar-text)]">
                  {recipient.fullName}
                </h3>
                <span className="text-[11px] font-sans px-2 py-0.5 rounded-full bg-[var(--swar-surface)] border border-[var(--swar-border)] text-[var(--swar-text)]">
                  @{recipient.username}
                </span>
              </div>
              <p className="text-xs text-[var(--swar-muted)] font-sans">
                Structured Collaboration Proposal &middot; {recipient.primaryProfession}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isSuccess ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-16 h-16 bg-[var(--swar-blue)]/10 text-[var(--swar-blue)] rounded-full mx-auto flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>
              <h4 className="font-serif text-2xl font-bold text-swar-text">
                Proposal Delivered!
              </h4>
              <p className="text-xs sm:text-sm text-swar-muted max-w-sm mx-auto leading-relaxed">
                Your structured proposal was sent to <strong className="text-swar-text">{recipient.fullName}</strong>. They will receive an in-app notification to review terms.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Project Title */}
              <div>
                <label className="block text-xs font-semibold text-swar-text uppercase tracking-wider mb-1 font-mono">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Raga, Varanasi Monsoon, Silk & Wood"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-marigold/40 focus:border-swar-marigold"
                />
              </div>

              {/* Role & Genre */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-swar-text uppercase tracking-wider mb-1 font-mono">
                    Role Requested
                  </label>
                  <select
                    value={roleRequested}
                    onChange={(e) => setRoleRequested(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                  >
                    {recipient.professions.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                    <option value="Lead Vocalist">Lead Vocalist</option>
                    <option value="Violin & Strings">Violin & Strings</option>
                    <option value="Tabla & Percussion">Tabla & Percussion</option>
                    <option value="Music Producer">Music Producer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-swar-text uppercase tracking-wider mb-1 font-mono">
                    Target Genre
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Indian Classical Fusion"
                    value={targetGenre}
                    onChange={(e) => setTargetGenre(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                  />
                </div>
              </div>

              {/* 50/50 Royalty Split Slider */}
              <div className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider font-mono text-swar-text flex items-center gap-1.5">
                    <Sliders size={13} className="text-swar-marigold" />
                    <span>Royalty Split Terms</span>
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-swar-marigold">
                    <span>{royaltySplit}%</span>
                    <span className="text-swar-muted">/</span>
                    <span>{100 - royaltySplit}%</span>
                  </div>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min="10"
                  max="90"
                  step="5"
                  value={royaltySplit}
                  onChange={(e) => setRoyaltySplit(Number(e.target.value))}
                  className="w-full accent-swar-marigold cursor-pointer"
                />

                <div className="flex items-center justify-between text-[11px] font-mono text-swar-muted">
                  <span>You: <strong className="text-swar-text">{royaltySplit}%</strong></span>
                  <span>{recipient.fullName.split(' ')[0]}: <strong className="text-swar-text">{100 - royaltySplit}%</strong></span>
                </div>

                {/* Quick Split Presets */}
                <div className="flex items-center gap-2 pt-1">
                  {[
                    { label: '50/50 Equal', split: 50 },
                    { label: '60/40 Split', split: 60 },
                    { label: '70/30 Custom', split: 70 }
                  ].map((p) => (
                    <button
                      type="button"
                      key={p.split}
                      onClick={() => setRoyaltySplit(p.split)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono transition-colors ${
                        royaltySplit === p.split
                          ? 'bg-swar-marigold text-white font-bold'
                          : 'bg-swar-card border border-swar-border text-swar-muted hover:text-swar-text'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Creative Vision / Pitch */}
              <div>
                <label className="block text-xs font-semibold text-swar-text uppercase tracking-wider mb-1 font-mono">
                  Creative Vision & Brief *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Outline the tempo, mood, intended arrangement, and what you would like them to record..."
                  value={projectConcept}
                  onChange={(e) => setProjectConcept(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-marigold/40 focus:border-swar-marigold resize-none"
                />
              </div>

              {/* Timeline */}
              <div>
                <label className="block text-xs font-semibold text-swar-text uppercase tracking-wider mb-1 font-mono">
                  Delivery Timeline
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text">
                  <Clock size={13} className="text-swar-marigold flex-shrink-0" />
                  <input
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full bg-transparent focus:outline-none text-xs"
                    placeholder="e.g. 2-3 weeks for first draft"
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[var(--swar-accent)] text-[#05070D] font-semibold text-xs tracking-wide shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send size={13} />
                  <span>{loading ? 'Delivering Proposal...' : 'Deliver Structured Proposal'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
