import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Clock, Send, AlertTriangle } from 'lucide-react';
import { PendingActionCard } from '../types';

interface SetuProposalCardProps {
  action: PendingActionCard;
  onConfirm: (actionId: string, idempotencyKey?: string) => Promise<void>;
  onCancel: (actionId: string) => Promise<void>;
}

export const SetuProposalCard: React.FC<SetuProposalCardProps> = ({ action, onConfirm, onCancel }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { proposal, status, id, idempotencyKey } = action;

  const handleConfirm = async () => {
    if (isSubmitting || status !== 'PENDING') return;
    setIsSubmitting(true);
    try {
      await onConfirm(id, idempotencyKey);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (isSubmitting || status !== 'PENDING') return;
    setIsSubmitting(true);
    try {
      await onCancel(id);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#292723] border border-[#B18A50]/40 rounded-xl p-4 text-[#F0EADF] my-2 animate-fade-in">
      {/* Header Banner */}
      <div className="flex items-center justify-between pb-3 border-b border-[#F0EADF]/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#713D48]/30 flex items-center justify-center text-[#B18A50]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-serif font-semibold text-sm text-[#F0EADF]">
              Collaboration Proposal Review
            </h4>
            <p className="text-[11px] text-[#8C8981]">
              Consequential Action Gate • Confirmation Required
            </p>
          </div>
        </div>

        {/* Status Pill */}
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border flex items-center gap-1 ${
          status === 'PENDING'
            ? 'bg-[#B18A50]/15 text-[#B18A50] border-[#B18A50]/35'
            : status === 'CONFIRMED'
            ? 'bg-[#5F8D6B]/15 text-[#8DC39B] border-[#5F8D6B]/35'
            : 'bg-[#171614] text-[#8C8981] border-[#F0EADF]/12'
        }`}>
          {status === 'PENDING' && <Clock className="w-3 h-3" />}
          {status === 'CONFIRMED' && <CheckCircle2 className="w-3 h-3" />}
          {status === 'CANCELLED' && <XCircle className="w-3 h-3" />}
          <span>{status}</span>
        </span>
      </div>

      {/* Safety Notice */}
      {status === 'PENDING' && (
        <div className="bg-[#171614] border border-[#B18A50]/30 rounded-xl p-2.5 my-3 text-[12px] text-[#F0EADF]/90 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B18A50] shrink-0 mt-0.5" />
          <div>
            <strong>Safety Check:</strong> This proposal has <em>not</em> been sent yet. Review the details below. Once confirmed, SWAR will dispatch the proposal to <strong>@{proposal.recipientUsername}</strong>.
          </div>
        </div>
      )}

      {/* Proposal Details Table */}
      <div className="space-y-2 text-xs my-3 bg-[#171614] p-3 rounded-xl border border-[#F0EADF]/10">
        <div className="grid grid-cols-3 gap-2">
          <span className="text-[#8C8981] font-medium">Recipient:</span>
          <span className="col-span-2 font-medium text-[#F0EADF]">
            {proposal.recipientFullName} <span className="text-[#8C8981] font-mono">(@{proposal.recipientUsername})</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <span className="text-[#8C8981] font-medium">Project Title:</span>
          <span className="col-span-2 font-serif font-bold text-[#B18A50] text-[13px]">
            {proposal.projectTitle}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <span className="text-[#8C8981] font-medium">Genre & Role:</span>
          <span className="col-span-2 text-[#F0EADF]">
            <span className="font-medium">{proposal.targetGenre}</span> • Seeking <span className="font-medium text-[#B18A50]">{proposal.roleRequested}</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <span className="text-[#8C8981] font-medium">Mode & Terms:</span>
          <span className="col-span-2 text-[#F0EADF]">
            {proposal.collaborationType} • <span className="font-semibold">{proposal.compensationType}</span>
            {proposal.budget && ` (${proposal.budget})`}
          </span>
        </div>

        {proposal.timeline && (
          <div className="grid grid-cols-3 gap-2">
            <span className="text-[#8C8981] font-medium">Timeline:</span>
            <span className="col-span-2 text-[#F0EADF]">{proposal.timeline}</span>
          </div>
        )}

        <div className="pt-2 border-t border-[#F0EADF]/10">
          <span className="text-[#8C8981] font-medium block mb-1">Concept & Vision:</span>
          <p className="text-[#F0EADF] italic bg-[#292723] p-2 rounded-lg border border-[#F0EADF]/10 text-[11px] leading-relaxed">
            "{proposal.projectConcept}"
          </p>
        </div>

        {proposal.expectedContribution && (
          <div className="pt-1">
            <span className="text-[#8C8981] font-medium block mb-0.5">Requested Deliverables:</span>
            <p className="text-[#F0EADF] text-[11px]">
              {proposal.expectedContribution}
            </p>
          </div>
        )}
      </div>

      {/* Action Footer */}
      {status === 'PENDING' ? (
        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            onClick={handleCancel}
            disabled={isSubmitting}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#8C8981] hover:text-[#F0EADF] hover:bg-[#171614] transition-colors cursor-pointer"
          >
            Cancel Draft
          </button>

          <button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 bg-[#F0EADF] hover:bg-[#E2DACB] text-[#171614] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Dispatching...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Confirm & Send Proposal</span>
              </>
            )}
          </button>
        </div>
      ) : status === 'CONFIRMED' ? (
        <div className="mt-2 p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>This proposal has been officially dispatched and recorded in your database.</span>
        </div>
      ) : (
        <div className="mt-2 p-2 bg-white/[0.04] rounded-xl border border-white/[0.08] text-xs text-swar-muted">
          This proposal draft was dismissed.
        </div>
      )}
    </div>
  );
};
