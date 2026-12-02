import React, { useState, useEffect } from 'react';
import { 
  Flag, 
  Search, 
  Filter, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  UserX, 
  Trash2, 
  ChevronRight, 
  Clock,
  ExternalLink,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';
import { RightDrawer } from '../components/RightDrawer';

export const ReportsView: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'ALL'>('OPEN');
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetReports(statusFilter === 'ALL' ? undefined : statusFilter);
      setReports(data || []);
    } catch (err: any) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const handleAction = async (action: 'DISMISS' | 'WARN' | 'REMOVE_CONTENT' | 'SUSPEND') => {
    if (!selectedReport) return;
    try {
      await api.adminResolveReport(selectedReport.id, action, actionNotes.trim() || undefined);
      setStatusMsg({ type: 'success', text: `Report resolved via ${action}. Action logged to audit trail.` });
      setSelectedReport(null);
      setActionNotes('');
      loadReports();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50">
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

      {/* Filter Row */}
      <div className="flex items-center justify-between p-3 bg-swar-card border border-swar-border rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['OPEN', 'IN_REVIEW', 'RESOLVED', 'ALL'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                statusFilter === s
                  ? 'bg-swar-accent text-slate-950 font-bold'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono text-swar-muted">
          <strong>{reports.length}</strong> reports in queue
        </span>
      </div>

      {/* Reports Table */}
      <div className="bg-swar-card border border-swar-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-swar-text">
            <thead className="bg-swar-surface/60 border-b border-swar-border font-mono text-[11px] text-swar-muted uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Report Reason</th>
                <th className="px-4 py-3.5">Target</th>
                <th className="px-4 py-3.5">Reporter</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-swar-border/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    Loading reports queue...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    No moderation flags found in this queue.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="hover:bg-swar-surface/40 transition-colors">
                    <td className="px-5 py-4 min-w-[200px]">
                      <div className="flex items-center gap-2">
                        <Flag size={14} className="text-rose-500 shrink-0" />
                        <span className="font-semibold text-swar-text truncate">{r.reason}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="font-mono text-xs text-swar-marigold font-bold">
                        {r.targetType || 'USER'}: {r.targetName || r.targetId}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-swar-muted">
                      {r.reporterName || 'Anonymous Artist'}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        r.status === 'RESOLVED'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}>
                        {r.status || 'OPEN'}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap font-mono text-[11px] text-swar-muted">
                      {r.createdAt ? new Date(r.createdAt).toLocaleString() : 'Recent'}
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(r)}
                        className="px-3 py-1 rounded-lg bg-swar-surface border border-swar-border text-swar-text hover:border-swar-marigold/50 text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Inspect Case
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Case Drawer */}
      <RightDrawer
        isOpen={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        title="Moderation Case File"
        description={`Case ID: ${selectedReport?.id}`}
        width="max-w-xl"
      >
        {selectedReport && (
          <div className="space-y-6 text-xs text-swar-text">
            {/* Case Summary Card */}
            <div className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-3">
              <div>
                <span className="text-[11px] font-mono uppercase text-swar-muted">Report Reason</span>
                <p className="font-semibold text-sm text-swar-text mt-0.5">{selectedReport.reason}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-swar-border/60">
                <div>
                  <span className="text-[11px] font-mono text-swar-muted">Target Type</span>
                  <p className="font-semibold">{selectedReport.targetType || 'User Account'}</p>
                </div>
                <div>
                  <span className="text-[11px] font-mono text-swar-muted">Target ID / Name</span>
                  <p className="font-semibold">{selectedReport.targetName || selectedReport.targetId}</p>
                </div>
              </div>
            </div>

            {/* Evidence / Description */}
            <div className="space-y-2">
              <span className="font-semibold text-swar-text">Reporter Evidence / Notes</span>
              <p className="p-3 rounded-xl bg-swar-surface/60 border border-swar-border text-swar-muted leading-relaxed">
                {selectedReport.description || 'No additional narrative provided by the reporting artist.'}
              </p>
            </div>

            {/* Action Form */}
            <div className="space-y-3 pt-4 border-t border-swar-border">
              <span className="font-serif font-bold text-sm text-swar-text">Admin Resolution Decision</span>
              <textarea
                rows={3}
                placeholder="Reason or internal investigation log..."
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleAction('DISMISS')}
                  className="px-3 py-2 rounded-xl border border-swar-border text-swar-text hover:bg-swar-surface font-medium cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('WARN')}
                  className="px-3 py-2 rounded-xl bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border border-amber-500/30 font-bold cursor-pointer"
                >
                  Warn User
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('REMOVE_CONTENT')}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 border border-rose-500/30 font-bold cursor-pointer"
                >
                  Remove Item
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('SUSPEND')}
                  className="px-3 py-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 font-bold cursor-pointer shadow-xs"
                >
                  Suspend User
                </button>
              </div>
            </div>
          </div>
        )}
      </RightDrawer>
    </div>
  );
};
