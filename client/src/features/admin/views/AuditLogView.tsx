import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Search, 
  Filter, 
  Download, 
  Clock, 
  Terminal, 
  User, 
  AlertCircle
} from 'lucide-react';
import { api } from '../../../lib/api';

export const AuditLogView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetAuditLog({
        query: searchQuery || undefined,
        action: actionFilter === 'ALL' ? undefined : actionFilter,
        limit: 100
      });
      setLogs(data || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAuditLogs();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, actionFilter]);

  return (
    <div className="space-y-6 animate-in fade-in-50">
      {/* Header and Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-swar-text flex items-center gap-2">
            <ShieldAlert size={20} className="text-swar-marigold" />
            <span>Server Audit Trail (Append-Only)</span>
          </h3>
          <p className="text-xs text-swar-muted">
            Immutable, tamper-resistant record of every administrative action, user suspension, and point adjustment
          </p>
        </div>

        <button
          type="button"
          onClick={() => api.adminExportCsv('audit')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-swar-card border border-swar-border text-xs font-semibold text-swar-text hover:border-swar-marigold/50 transition-colors cursor-pointer"
        >
          <Download size={14} />
          <span>Export Compliance CSV</span>
        </button>
      </div>

      {/* Filter and Search Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-swar-card border border-swar-border rounded-2xl">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-swar-muted" />
          <input
            type="text"
            placeholder="Search audit trail by actor, target, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['ALL', 'CHALLENGE', 'USER', 'MODERATION', 'POINTS', 'SETTINGS', 'AUTH'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActionFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer shrink-0 ${
                actionFilter === cat
                  ? 'bg-swar-accent text-slate-950 font-bold'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-swar-card border border-swar-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-swar-text font-mono">
            <thead className="bg-swar-surface/60 border-b border-swar-border text-[11px] text-swar-muted uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Timestamp (UTC)</th>
                <th className="px-4 py-3.5">Admin Actor</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Target</th>
                <th className="px-5 py-3.5">Details & Audit Payload</th>
                <th className="px-4 py-3.5 text-right">Origin IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-swar-border/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    Loading audit stream...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-swar-surface/40 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-swar-muted text-[11px]">
                      {new Date(log.timestamp).toISOString().replace('T', ' ').slice(0, 19)}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-bold text-swar-text">{log.actor}</span>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-swar-surface border border-swar-border text-swar-marigold">
                        {log.action}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap font-medium text-swar-text">
                      {log.target || '—'}
                    </td>

                    <td className="px-5 py-3.5 text-swar-muted max-w-xs truncate font-sans text-xs">
                      {log.details || '—'}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap text-swar-muted text-[11px]">
                      {log.ip || '127.0.0.1'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
