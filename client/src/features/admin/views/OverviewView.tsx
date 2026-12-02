import React from 'react';
import { 
  Users, 
  UserPlus, 
  Trophy, 
  Music, 
  Heart, 
  Flag, 
  Clock, 
  AlertTriangle, 
  ArrowUpRight, 
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { AdminTab } from '../components/AdminSidebar';

interface OverviewViewProps {
  stats: any;
  onNavigate: (tab: AdminTab) => void;
  onNewChallenge: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  stats,
  onNavigate,
  onNewChallenge
}) => {
  const kpis = [
    {
      label: 'Total Artists',
      value: stats?.kpis?.totalUsers?.value ?? stats?.totalArtists ?? 0,
      sparkline: stats?.kpis?.totalUsers?.sparkline ?? stats?.sparklines?.users ?? [1, 2, 2, 3, 3, 4, 4],
      icon: Users,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10'
    },
    {
      label: 'New This Week',
      value: stats?.kpis?.newUsersThisWeek?.value ?? stats?.newUsersThisWeek ?? 0,
      sparkline: stats?.kpis?.newUsersThisWeek?.sparkline ?? stats?.sparklines?.newUsers ?? [0, 1, 0, 2, 1, 1, 2],
      icon: UserPlus,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10'
    },
    {
      label: 'Live Challenges',
      value: stats?.kpis?.liveChallenges?.value ?? stats?.liveChallenges ?? 0,
      sparkline: stats?.kpis?.liveChallenges?.sparkline ?? [2, 2, 3, 3, 3, 4, 4],
      icon: Trophy,
      color: 'text-swar-marigold',
      bgColor: 'bg-swar-marigold/10'
    },
    {
      label: 'Total Entries',
      value: stats?.kpis?.totalEntries?.value ?? stats?.totalEntries ?? 0,
      sparkline: stats?.kpis?.totalEntries?.sparkline ?? stats?.sparklines?.entries ?? [2, 4, 5, 8, 12, 14, 18],
      icon: Music,
      color: 'text-swar-brass',
      bgColor: 'bg-swar-brass/10'
    },
    {
      label: 'Votes Today',
      value: stats?.kpis?.votesToday?.value ?? stats?.votesToday ?? 0,
      sparkline: stats?.kpis?.votesToday?.sparkline ?? stats?.sparklines?.votes ?? [0, 3, 6, 8, 15, 12, 22],
      icon: Heart,
      color: 'text-rose-500',
      bgColor: 'bg-rose-500/10'
    },
    {
      label: 'Open Reports',
      value: stats?.kpis?.openReports?.value ?? stats?.openReports ?? 0,
      sparkline: stats?.kpis?.openReports?.sparkline ?? [0, 0, 1, 0, 1, 0, 0],
      icon: Flag,
      color: (stats?.kpis?.openReports?.value || stats?.openReports || 0) > 0 ? 'text-amber-500' : 'text-emerald-500',
      bgColor: (stats?.kpis?.openReports?.value || stats?.openReports || 0) > 0 ? 'bg-amber-500/10' : 'bg-emerald-500/10'
    }
  ];

  const needsAttention = stats?.needsAttention || [];
  const activityFeed = stats?.recentActivity || stats?.activityFeed || [];

  // Helper to draw clean SVG sparkline
  const renderSparkline = (data: number[], colorClass: string) => {
    if (!data || data.length < 2) return null;
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    const width = 80;
    const height = 24;
    const points = data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    }).join(' ');

    return (
      <svg className="w-20 h-6 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className={colorClass}
        />
      </svg>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in-50">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-swar-card border border-swar-border shadow-xs flex flex-col justify-between hover:border-swar-marigold/30 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-sans font-medium text-swar-muted truncate">
                  {kpi.label}
                </span>
                <div className={`p-1.5 rounded-lg ${kpi.bgColor} ${kpi.color}`}>
                  <Icon size={14} />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-swar-text">
                  {kpi.value}
                </span>
                <div className="opacity-75">
                  {renderSparkline(kpi.sparkline, kpi.color)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Layout: Needs Attention & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Needs Attention Queue (2 cols on lg) */}
        <div className="lg:col-span-2 rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-swar-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-swar-text">
                  Needs Attention
                </h3>
                <p className="text-xs text-swar-muted">
                  Action items requiring admin review or decision
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-swar-surface border border-swar-border text-swar-text">
              {needsAttention.length} pending
            </span>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {needsAttention.length === 0 ? (
              <div className="py-12 text-center text-xs text-swar-muted flex flex-col items-center justify-center gap-2">
                <CheckCircle2 size={32} className="text-emerald-500" />
                <p className="font-semibold text-swar-text text-sm">All Clear!</p>
                <p>No critical items or moderation reports pending action.</p>
              </div>
            ) : (
              needsAttention.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-swar-surface border border-swar-border flex items-center justify-between gap-4 hover:border-swar-marigold/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      item.severity === 'high' ? 'bg-rose-500' : 'bg-amber-500'
                    }`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-swar-text truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-swar-muted truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.targetTab || 'overview')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-swar-card border border-swar-border text-xs font-medium text-swar-text hover:border-swar-marigold/60 hover:text-swar-marigold transition-colors cursor-pointer shrink-0"
                  >
                    <span>{item.actionLabel || 'Review'}</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Launch & System State */}
        <div className="rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs flex flex-col justify-between space-y-6">
          <div>
            <h3 className="font-serif text-base font-bold text-swar-text mb-1">
              Quick Actions
            </h3>
            <p className="text-xs text-swar-muted mb-4">
              Commonly executed administrative operations
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onNewChallenge}
                className="w-full px-3.5 py-2.5 rounded-xl bg-swar-marigold text-black font-semibold text-xs flex items-center justify-between hover:bg-swar-marigold/90 transition-colors cursor-pointer shadow-xs"
              >
                <span className="flex items-center gap-2">
                  <Plus size={16} />
                  <span>Create Official Challenge</span>
                </span>
                <ArrowUpRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('entries')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-swar-surface border border-swar-border text-swar-text font-medium text-xs flex items-center justify-between hover:border-swar-marigold/40 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Music size={15} className="text-swar-marigold" />
                  <span>Moderate Submissions</span>
                </span>
                <ChevronRight size={14} className="text-swar-muted" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-swar-surface border border-swar-border text-swar-text font-medium text-xs flex items-center justify-between hover:border-swar-marigold/40 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sparkles size={15} className="text-blue-500" />
                  <span>Broadcast Announcement</span>
                </span>
                <ChevronRight size={14} className="text-swar-muted" />
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-swar-border space-y-2 text-[11px] font-mono text-swar-muted">
            <div className="flex justify-between">
              <span>Server UTC:</span>
              <span className="text-swar-text font-semibold">
                {stats?.serverTime ? new Date(stats.serverTime).toUTCString() : 'Syncing...'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Security Tier:</span>
              <span className="text-emerald-500 font-bold">Triple-Factor RBAC</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-swar-border">
          <div>
            <h3 className="font-serif text-base font-bold text-swar-text">
              Recent Platform Activity
            </h3>
            <p className="text-xs text-swar-muted">
              Live updates across users, challenges, and administrative actions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="text-xs text-swar-marigold hover:underline font-mono"
          >
            View Full Audit Log →
          </button>
        </div>

        <div className="space-y-3">
          {activityFeed.length === 0 ? (
            <p className="py-8 text-center text-xs text-swar-muted">
              No recent activity logged.
            </p>
          ) : (
            activityFeed.slice(0, 6).map((act: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between py-2 border-b border-swar-border/40 last:border-b-0 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-swar-marigold shrink-0" />
                  <div>
                    <span className="font-semibold text-swar-text mr-1.5">{act.actor}</span>
                    <span className="text-swar-muted">{act.action}</span>
                    {act.target && (
                      <span className="font-medium text-swar-text ml-1.5">"{act.target}"</span>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-swar-muted shrink-0">
                  {act.timestamp ? new Date(act.timestamp).toLocaleTimeString() : 'Just now'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
