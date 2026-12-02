import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Music, 
  Heart, 
  Download, 
  Calendar,
  Layers,
  PieChart
} from 'lucide-react';
import { api } from '../../../lib/api';

export const AnalyticsView: React.FC = () => {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetAnalytics(range);
      setData(res);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [range]);

  const metrics = [
    { label: 'Total Signups', value: data?.signupsCount || 0, icon: Users, color: 'text-blue-500' },
    { label: 'Submissions Velocity', value: data?.entriesCount || 0, icon: Music, color: 'text-swar-brass' },
    { label: 'Votes Cast', value: data?.votesCount || 0, icon: Heart, color: 'text-rose-500' },
    { label: 'Active Musician Retention', value: data?.retentionRate || '84.2%', icon: TrendingUp, color: 'text-emerald-500' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in-50">
      {/* Header and Filter Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-swar-text">
            Analytics & Ecosystem Metrics
          </h3>
          <p className="text-xs text-swar-muted">
            Track user acquisition, competition velocity, and genre adoption
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-swar-surface border border-swar-border rounded-xl text-xs font-mono">
            {['7d', '30d', '90d', 'all'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-swar-card text-swar-marigold shadow-xs border border-swar-border'
                    : 'text-swar-muted hover:text-swar-text'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => api.adminExportCsv('users')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-swar-card border border-swar-border text-xs font-medium text-swar-text hover:border-swar-marigold/50 transition-colors cursor-pointer"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export Metrics</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-swar-card border border-swar-border shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-swar-muted">{m.label}</span>
                <Icon size={16} className={m.color} />
              </div>
              <span className="font-serif text-2xl font-bold text-swar-text">{m.value}</span>
            </div>
          );
        })}
      </div>

      {/* Velocity and Distribution Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Genre Breakdown */}
        <div className="p-6 rounded-2xl bg-swar-card border border-swar-border shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-swar-border">
            <h4 className="font-serif font-bold text-sm text-swar-text flex items-center gap-2">
              <Layers size={16} className="text-swar-marigold" />
              <span>Genre Distribution</span>
            </h4>
            <span className="text-[11px] font-mono text-swar-muted">By Musician Profiles</span>
          </div>

          <div className="space-y-3">
            {[
              { genre: 'Classical & Semi-Classical', pct: 42, count: '42%' },
              { genre: 'Indie & Contemporary', pct: 28, count: '28%' },
              { genre: 'Carnatic / Southern Traditions', pct: 18, count: '18%' },
              { genre: 'Electronic & Fusion', pct: 12, count: '12%' }
            ].map((g, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium">
                  <span className="text-swar-text">{g.genre}</span>
                  <span className="font-mono text-swar-marigold font-bold">{g.count}</span>
                </div>
                <div className="h-2 rounded-full bg-swar-surface overflow-hidden">
                  <div
                    className="h-full bg-swar-marigold rounded-full"
                    style={{ width: `${g.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Challenge Engagement Rates */}
        <div className="p-6 rounded-2xl bg-swar-card border border-swar-border shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-swar-border">
            <h4 className="font-serif font-bold text-sm text-swar-text flex items-center gap-2">
              <BarChart3 size={16} className="text-emerald-500" />
              <span>Challenge Participation Rates</span>
            </h4>
            <span className="text-[11px] font-mono text-swar-muted">Active Season</span>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Submissions per Challenge (Avg)', val: '14.2 tracks' },
              { label: 'Community Votes per Submission (Avg)', val: '28.6 votes' },
              { label: 'Collaboration Rate post-challenge', val: '64.8%' },
              { label: 'Artist Return Rate (Season 1 → 2)', val: '88.1%' }
            ].map((stat, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-swar-surface border border-swar-border flex justify-between items-center text-xs"
              >
                <span className="text-swar-muted font-medium">{stat.label}</span>
                <span className="font-mono font-bold text-swar-text">{stat.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
