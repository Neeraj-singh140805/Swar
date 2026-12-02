import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Trophy, 
  CheckCircle2, 
  Heart, 
  Sparkles, 
  Award, 
  HelpCircle,
  Users,
  ShieldCheck,
  Zap
} from 'lucide-react';

interface HowRankingWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowRankingWorksModal: React.FC<HowRankingWorksModalProps> = ({
  isOpen,
  onClose
}) => {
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

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-2xl bg-swar-card border border-swar-border rounded-3xl shadow-2xl p-6 sm:p-8 z-10 max-h-[90vh] overflow-y-auto text-swar-text"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-swar-border/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-swar-marigold/15 text-swar-marigold flex items-center justify-center">
                  <Trophy size={20} />
                </div>
                <div>
                  <h3 className="font-serif font-black text-xl sm:text-2xl text-swar-text">
                    How Ranking Works
                  </h3>
                  <p className="text-xs text-swar-muted font-sans">
                    Merit-based music evaluation, not social follower metrics.
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Core Philosophy Banner */}
            <div className="my-5 p-4 rounded-2xl bg-swar-surface border border-swar-border/80 flex items-start gap-3.5">
              <ShieldCheck size={20} className="text-swar-marigold flex-shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <strong className="font-bold text-swar-text block mb-0.5">
                  The SWAR Collective Standard
                </strong>
                <p className="text-swar-muted">
                  Unlike traditional social networks where vanity follower counts dictate visibility, SWAR rankings reflect real musical output: finished stems, accepted proposals, and peer evaluations from fellow verified artists.
                </p>
              </div>
            </div>

            {/* Point Sources Breakdown Grid */}
            <div className="space-y-4 my-6">
              <h4 className="text-xs font-mono uppercase tracking-wider text-swar-muted font-bold">
                Earning Stage Points
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Completed Collaborations */}
                <div className="p-4 rounded-2xl bg-swar-bg/60 border border-swar-border/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-swar-text flex items-center gap-1.5">
                      <Users size={15} className="text-emerald-500" />
                      Completed Collab
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      +100 pts
                    </span>
                  </div>
                  <p className="text-[11px] text-swar-muted leading-relaxed">
                    Awarded when both collaborators sign off on a finished multi-track stem or project in the SWAR Studio.
                  </p>
                </div>

                {/* 2. Challenge Placings */}
                <div className="p-4 rounded-2xl bg-swar-bg/60 border border-swar-border/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-swar-text flex items-center gap-1.5">
                      <Trophy size={15} className="text-swar-marigold" />
                      Challenge Placing
                    </span>
                    <span className="font-mono text-xs font-bold text-swar-marigold bg-swar-marigold/10 px-2 py-0.5 rounded-full">
                      100 – 300 pts
                    </span>
                  </div>
                  <p className="text-[11px] text-swar-muted leading-relaxed">
                    Top 3 podium winners in weekly sprints: 1st place earns 300 pts, 2nd earns 200 pts, 3rd earns 100 pts.
                  </p>
                </div>

                {/* 3. Weighted Peer Votes */}
                <div className="p-4 rounded-2xl bg-swar-bg/60 border border-swar-border/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-swar-text flex items-center gap-1.5">
                      <Heart size={15} className="text-rose-500" />
                      Peer Votes
                    </span>
                    <span className="font-mono text-xs font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full">
                      +5 pts / vote
                    </span>
                  </div>
                  <p className="text-[11px] text-swar-muted leading-relaxed">
                    Votes cast by verified musicians carry 3x weight to safeguard against spam and reward musical quality.
                  </p>
                </div>

                {/* 4. Accepted Proposals */}
                <div className="p-4 rounded-2xl bg-swar-bg/60 border border-swar-border/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-swar-text flex items-center gap-1.5">
                      <Zap size={15} className="text-amber-500" />
                      Accepted Proposal
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                      +25 pts
                    </span>
                  </div>
                  <p className="text-[11px] text-swar-muted leading-relaxed">
                    When another artist reviews your project pitch and accepts your formal proposal to start recording.
                  </p>
                </div>
              </div>
            </div>

            {/* Badges & Multipliers */}
            <div className="p-4 rounded-2xl bg-swar-bg/40 border border-swar-border/60 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-swar-marigold" />
                <h5 className="font-serif font-bold text-xs text-swar-text">
                  Achievement Badges & Tier Multipliers
                </h5>
              </div>
              <p className="text-[11px] text-swar-muted leading-relaxed">
                Earning Bronze (+25), Silver (+50), Gold (+100), or Diamond (+250) badges instantly boosts your cumulative profile score and grants priority matching in Setu AI search results.
              </p>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-swar-border/60 flex justify-end">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer shadow-sm active:scale-95"
              >
                Understood
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
