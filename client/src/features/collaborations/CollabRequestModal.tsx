import React, { useState } from 'react';
import { 
  X, 
  Send, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Music, 
  Clock, 
  Globe, 
  DollarSign, 
  Calendar, 
  Paperclip, 
  FileText 
} from 'lucide-react';
import { MusicianProfile, CompensationType } from '../../../../shared/types';
import { api } from '../../lib/api';

interface CollabRequestModalProps {
  recipient: MusicianProfile;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CollabRequestModal: React.FC<CollabRequestModalProps> = ({
  recipient,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [projectTitle, setProjectTitle] = useState('');
  const [projectConcept, setProjectConcept] = useState('');
  const [targetGenre, setTargetGenre] = useState(recipient.genres[0] || 'Indie');
  const [roleRequested, setRoleRequested] = useState(recipient.primaryProfession);
  const [collaborationType, setCollaborationType] = useState<'REMOTE' | 'IN_STUDIO' | 'HYBRID'>('REMOTE');
  const [compensationType, setCompensationType] = useState<CompensationType>('ROYALTY_SPLIT');
  const [budget, setBudget] = useState('50/50 Master & Publishing Split');
  const [deadline, setDeadline] = useState('');
  const [expectedContribution, setExpectedContribution] = useState('');
  const [referenceLink, setReferenceLink] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [timeline, setTimeline] = useState('2-3 weeks for first draft');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!projectTitle.trim() || !projectConcept.trim() || !roleRequested.trim()) {
      setError('Please provide project title, concept description, and role requested.');
      return;
    }

    setLoading(true);
    try {
      const attachments = attachmentUrl.trim() 
        ? [{ name: attachmentName.trim() || 'Project Reference', url: attachmentUrl.trim() }]
        : [];

      await api.sendCollabRequest({
        recipientId: recipient.userId,
        projectTitle: projectTitle.trim(),
        projectConcept: projectConcept.trim(),
        targetGenre,
        roleRequested,
        collaborationType,
        compensationType,
        budget: budget.trim() || undefined,
        deadline: deadline.trim() || undefined,
        expectedContribution: expectedContribution.trim() || undefined,
        referenceLink: referenceLink.trim() || undefined,
        attachments,
        timeline: timeline.trim() || undefined
      });

      setIsSuccess(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
        setIsSuccess(false);
      }, 1800);
    } catch (err: any) {
      setError(err.message || 'Failed to send collaboration request. Please make sure you are logged in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-swar-card w-full max-w-2xl rounded-2xl border border-swar-border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-swar-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-swar-surface border-b border-swar-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src={recipient.avatarUrl} 
              alt={recipient.fullName} 
              className="w-12 h-12 rounded-full object-cover border-2 border-swar-accent shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-bold text-swar-text">{recipient.fullName}</h3>
                <span className="text-xs bg-swar-surface-2 text-swar-muted px-2 py-0.5 rounded-full font-sans font-medium">
                  @{recipient.username}
                </span>
              </div>
              <p className="text-xs text-swar-muted mt-0.5">
                Propose a structured collaboration &middot; {recipient.primaryProfession}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-swar-surface-2 hover:bg-swar-surface flex items-center justify-center text-swar-muted hover:text-swar-text transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isSuccess ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-16 h-16 bg-swar-blue/15 text-swar-blue rounded-full mx-auto flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>
              <h4 className="font-serif text-2xl font-bold text-swar-text">Proposal Delivered!</h4>
              <p className="text-sm text-swar-muted max-w-md mx-auto leading-relaxed">
                Your structured collaboration proposal has been sent to <span className="font-semibold text-swar-text">{recipient.fullName}</span>. An in-app notification was dispatched to their dashboard.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Project Title */}
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">
                  Project Title <span className="text-swar-accent">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Monsoon, Dusk in Varanasi, Autumn Rhythms"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-blue/40 focus:border-swar-blue"
                />
              </div>

              {/* Role Requested & Target Genre */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1">
                    Role Requested <span className="text-swar-accent">*</span>
                  </label>
                  <select
                    value={roleRequested}
                    onChange={(e) => setRoleRequested(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-blue/40 focus:border-swar-blue"
                  >
                    {recipient.professions.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                    <option value="Lead Vocalist">Lead Vocalist</option>
                    <option value="Lyricist & Songwriter">Lyricist & Songwriter</option>
                    <option value="Acoustic / Electric Guitarist">Acoustic / Electric Guitarist</option>
                    <option value="Music Producer & Beat Maker">Music Producer & Beat Maker</option>
                    <option value="Composer & Arranger">Composer & Arranger</option>
                    <option value="Mixing & Mastering Engineer">Mixing & Mastering Engineer</option>
                    <option value="Tabla / Percussionist">Tabla / Percussionist</option>
                    <option value="Violinist / Strings">Violinist / Strings</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1">
                    Target Genre <span className="text-swar-accent">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Indie Folk, Hindustani Fusion, Lo-Fi R&B"
                    value={targetGenre}
                    onChange={(e) => setTargetGenre(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-blue/40 focus:border-swar-blue"
                  />
                </div>
              </div>

              {/* Compensation & Budget Section */}
              <div className="p-3.5 bg-swar-surface-2 rounded-xl border border-swar-border space-y-3">
                <label className="block text-xs font-semibold text-swar-text flex items-center gap-1.5">
                  <DollarSign size={13} className="text-swar-accent" />
                  <span>Compensation & Budget Terms</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'ROYALTY_SPLIT', label: 'Royalty Split', desc: 'Equal Master / Publishing split' },
                    { id: 'PAID', label: 'Paid Session / Fee', desc: 'Direct compensation for work' },
                    { id: 'UNPAID_PASSION', label: 'Passion / Pro Bono', desc: 'Non-commercial collaboration' }
                  ].map((comp) => (
                    <button
                      type="button"
                      key={comp.id}
                      onClick={() => setCompensationType(comp.id as any)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        compensationType === comp.id
                          ? 'border-swar-accent bg-swar-card text-swar-text font-semibold shadow-xs'
                          : 'border-swar-border/70 bg-swar-surface/60 text-swar-muted hover:border-swar-blue'
                      }`}
                    >
                      <div className="text-xs font-bold text-swar-text">{comp.label}</div>
                      <div className="text-[10px] text-swar-muted leading-tight mt-0.5">{comp.desc}</div>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs text-swar-muted mb-1 font-sans">
                    Budget Details / Split Terms
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50/50 Master split, ₹10,000 session fee, or $200 per stem"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>
              </div>

              {/* Collaboration Mode */}
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1.5">
                  Collaboration Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'REMOTE', label: 'Remote / Online', desc: 'Stems & file exchange' },
                    { id: 'IN_STUDIO', label: 'In Studio', desc: `${recipient.city}, ${recipient.country}` },
                    { id: 'HYBRID', label: 'Hybrid', desc: 'Remote + jam session' }
                  ].map((mode) => (
                    <button
                      type="button"
                      key={mode.id}
                      onClick={() => setCollaborationType(mode.id as any)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        collaborationType === mode.id
                          ? 'border-swar-blue bg-swar-blue/10 text-swar-blue font-semibold shadow-xs'
                          : 'border-swar-border bg-swar-surface text-swar-muted hover:border-swar-blue'
                      }`}
                    >
                      <div className="text-xs font-bold text-swar-text">{mode.label}</div>
                      <div className="text-[11px] text-swar-muted truncate">{mode.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Project Concept */}
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">
                  Creative Vision & Pitch <span className="text-swar-accent">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder={`Hi ${recipient.fullName}, I love your work in ${recipient.genres.join(', ')}. I'm building a track that explores... and I would love your unique sound for...`}
                  value={projectConcept}
                  onChange={(e) => setProjectConcept(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-blue/40 focus:border-swar-blue"
                />
              </div>

              {/* Expected Contribution / Deliverables */}
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">
                  Expected Deliverables / Contribution
                </label>
                <input
                  type="text"
                  placeholder="e.g. 24-bit 48kHz dry lead vocal stems + harmonies, or complete lyrics sheet with meter annotations"
                  value={expectedContribution}
                  onChange={(e) => setExpectedContribution(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text focus:outline-none focus:ring-2 focus:ring-swar-blue/40 focus:border-swar-blue"
                />
              </div>

              {/* Deadline & Reference Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1 flex items-center gap-1">
                    <Calendar size={12} className="text-swar-blue" />
                    <span>Target Project Deadline</span>
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1">
                    Reference Demo / Track Link
                  </label>
                  <input
                    type="url"
                    placeholder="SoundCloud, Drive, Spotify link"
                    value={referenceLink}
                    onChange={(e) => setReferenceLink(e.target.value)}
                    className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>
              </div>

              {/* Attachments (Stems, PDF, Chord Chart) */}
              <div className="p-3 bg-swar-surface-2 rounded-xl border border-swar-border space-y-2">
                <label className="block text-xs font-semibold text-swar-text flex items-center gap-1.5">
                  <Paperclip size={12} className="text-swar-blue" />
                  <span>Stems / Guide Track Attachment (URL)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Attachment Name (e.g. Vocal Guide Track)"
                    value={attachmentName}
                    onChange={(e) => setAttachmentName(e.target.value)}
                    className="px-3 py-1.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                  <input
                    type="url"
                    placeholder="Attachment Link (Dropbox, Drive, Wetransfer)"
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    className="px-3 py-1.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-swar-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-swar-border text-sm font-semibold text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-sm font-bold hover:bg-swar-accent-hover transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>Submitting Proposal...</span>
                  ) : (
                    <>
                      <Send size={15} />
                      <span>Send Proposal</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
