import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, Upload, Music, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Challenge } from '../types';
import { stageService } from '../stageService';

interface SubmitEntryModalProps {
  challenge: Challenge;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SubmitEntryModal: React.FC<SubmitEntryModalProps> = ({
  challenge,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [title, setTitle] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [duration, setDuration] = useState('02:45');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a track title for your submission.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await stageService.submitEntry(challenge.id, {
        title: title.trim(),
        audioUrl: audioUrl.trim() || 'https://actions.google.com/sounds/v1/ambient/rain_heavy.ogg',
        duration: duration || '03:10',
        description: description.trim()
      });

      // Fire celebratory confetti!
      confetti({
        particleCount: 50,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#F2A33A', '#FFA451', '#183B2B', '#E68924']
      });

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit entry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg bg-swar-card border border-swar-border rounded-3xl shadow-2xl p-6 sm:p-8 z-10 max-h-[90vh] overflow-y-auto text-swar-text"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-swar-border/60">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-swar-marigold font-bold">
                  {challenge.genre} • {challenge.instrument}
                </span>
                <h3 className="font-serif font-black text-xl sm:text-2xl text-swar-text mt-0.5">
                  Submit to {challenge.title}
                </h3>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="my-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 my-5">
              <div>
                <label className="block text-xs font-semibold mb-1 text-swar-text">
                  Track / Stem Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dusk Raga Alaap in C# with Sarangi"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-swar-bg border border-swar-border focus:border-swar-marigold focus:outline-none text-xs text-swar-text"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-swar-text">
                    Audio URL or Stem Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://... (or leave blank for demo sound)"
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-swar-bg border border-swar-border focus:border-swar-marigold focus:outline-none text-xs text-swar-text"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-swar-text">
                    Duration
                  </label>
                  <input
                    type="text"
                    placeholder="02:45"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-swar-bg border border-swar-border focus:border-swar-marigold focus:outline-none text-xs text-swar-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-swar-text">
                  Musical Notes & Context (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe your instrumentation, raga tuning, or stem stems used..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-swar-bg border border-swar-border focus:border-swar-marigold focus:outline-none text-xs text-swar-text resize-none"
                />
              </div>

              {/* Reward info */}
              <div className="p-3.5 rounded-2xl bg-swar-surface border border-swar-border/60 text-xs flex items-center justify-between">
                <span className="text-swar-muted">
                  First place award:
                </span>
                <span className="font-mono font-bold text-swar-marigold">
                  +{challenge.reward.points} pts & Spotlight
                </span>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-full border border-swar-border text-xs font-semibold hover:bg-swar-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-2 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={14} />
                      <span>Submit Entry</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
