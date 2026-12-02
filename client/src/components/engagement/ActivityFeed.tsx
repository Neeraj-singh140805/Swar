import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity, 
  Sparkles, 
  Layers, 
  CheckCircle2, 
  MessageSquare, 
  TrendingUp, 
  Trophy, 
  Music,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CommunityActivity } from '../../../../shared/types';
import { api } from '../../lib/api';

export const ActivityFeed: React.FC<{ limit?: number; showHeader?: boolean; className?: string }> = ({
  limit = 10,
  showHeader = true,
  className = ''
}) => {
  const [activities, setActivities] = useState<CommunityActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.engagementGetActivities(limit).then((res) => {
      if (isMounted) {
        setActivities(res);
        setLoading(false);
      }
    }).catch(() => {
      if (isMounted) setLoading(false);
    });
    return () => { isMounted = false; };
  }, [limit]);

  const formatRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    } catch {
      return 'Recently';
    }
  };

  const getActionIcon = (type: CommunityActivity['actionType']) => {
    switch (type) {
      case 'LEVEL_UP':
        return <TrendingUp className="w-3.5 h-3.5 text-amber-400" />;
      case 'RELAY_LAYER':
      case 'RELAY_RELEASED':
        return <Layers className="w-3.5 h-3.5 text-swar-brass" />;
      case 'COLLAB_SIGNED':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'FEEDBACK_GIVEN':
        return <MessageSquare className="w-3.5 h-3.5 text-[var(--ice)]" />;
      case 'DAILY_QUIZ':
      case 'DAILY_CHALLENGE':
        return <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-[var(--blue)]" />;
    }
  };

  return (
    <div className={`bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 shadow-sm ${className}`}>
      {showHeader && (
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="font-serif text-base font-medium text-[var(--text)]">Live Activity Feed</h3>
          </div>
          <span className="text-[11px] font-mono text-[var(--muted)] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Network
          </span>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-xs text-[var(--muted)] animate-pulse">
          Loading community pulses...
        </div>
      ) : activities.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--muted)]">
          No activities recorded yet today. Be the first to start a loop, take a quiz, or review a track!
        </div>
      ) : (
        <div className="space-y-3.5">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start gap-3 group">
              <div className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                {getActionIcon(act.actionType)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/explore/${act.userUsername}`}
                    className="text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)] truncate transition-colors"
                  >
                    {act.userName}
                  </Link>
                  <span className="text-[10px] font-mono text-[var(--muted)] shrink-0">
                    {formatRelativeTime(act.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-[var(--text)] font-medium mt-0.5 leading-snug">
                  {act.title}
                </p>
                <p className="text-[11px] text-[var(--muted)] line-clamp-1">
                  {act.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default ActivityFeed;