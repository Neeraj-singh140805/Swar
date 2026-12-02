import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  LayoutDashboard, 
  Trophy, 
  Award, 
  Music, 
  Users, 
  Flag, 
  Sparkles, 
  Megaphone, 
  BarChart3, 
  Settings, 
  ShieldAlert, 
  Plus, 
  Download, 
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { AdminTab } from './AdminSidebar';
import { api } from '../../../lib/api';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: AdminTab) => void;
  onNewChallenge: () => void;
  onNewContest: () => void;
  onNewAnnouncement: () => void;
  onNewBadge: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'Navigation' | 'Actions' | 'Exports';
  icon: any;
  action: () => void;
}

export const AdminCommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onNewChallenge,
  onNewContest,
  onNewAnnouncement,
  onNewBadge
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: CommandItem[] = [
    // Navigation
    {
      id: 'nav-overview',
      title: 'Go to Overview',
      subtitle: 'KPIs, needs attention queue, and velocity',
      category: 'Navigation',
      icon: LayoutDashboard,
      action: () => onSelectTab('overview')
    },
    {
      id: 'nav-challenges',
      title: 'Go to Challenges',
      subtitle: 'Create, schedule, and publish official challenges',
      category: 'Navigation',
      icon: Trophy,
      action: () => onSelectTab('challenges')
    },
    {
      id: 'nav-contests',
      title: 'Go to Contests',
      subtitle: 'Official competitions, sponsors, and prizes',
      category: 'Navigation',
      icon: Award,
      action: () => onSelectTab('contests')
    },
    {
      id: 'nav-entries',
      title: 'Go to Entries & Voting',
      subtitle: 'Audio waveforms, vote timeline, anomaly detection',
      category: 'Navigation',
      icon: Music,
      action: () => onSelectTab('entries')
    },
    {
      id: 'nav-ai-content',
      title: 'Go to AI Daily Content',
      subtitle: 'Review queue, daily quizzes, micro-challenges, and LLM logs',
      category: 'Navigation',
      icon: Sparkles,
      action: () => onSelectTab('ai-content')
    },
    {
      id: 'nav-users',
      title: 'Go to User Directory',
      subtitle: 'Profiles, verification badges, spam suspensions',
      category: 'Navigation',
      icon: Users,
      action: () => onSelectTab('users')
    },
    {
      id: 'nav-reports',
      title: 'Go to Moderation Queue',
      subtitle: 'Open flags, copyright issues, disciplinary actions',
      category: 'Navigation',
      icon: Flag,
      action: () => onSelectTab('reports')
    },
    {
      id: 'nav-leaderboard',
      title: 'Go to Leaderboard & Badges',
      subtitle: 'Season manager, manual points, badge designer',
      category: 'Navigation',
      icon: Sparkles,
      action: () => onSelectTab('leaderboard')
    },
    {
      id: 'nav-announcements',
      title: 'Go to Announcements',
      subtitle: 'Compose broadcasts and target musician cohorts',
      category: 'Navigation',
      icon: Megaphone,
      action: () => onSelectTab('announcements')
    },
    {
      id: 'nav-analytics',
      title: 'Go to Analytics',
      subtitle: 'Signups, retention, and genre distribution',
      category: 'Navigation',
      icon: BarChart3,
      action: () => onSelectTab('analytics')
    },
    {
      id: 'nav-settings',
      title: 'Go to Settings',
      subtitle: 'Platform rules, voting constraints, maintenance mode',
      category: 'Navigation',
      icon: Settings,
      action: () => onSelectTab('settings')
    },
    {
      id: 'nav-audit',
      title: 'Go to Audit Log',
      subtitle: 'Immutable record of every admin operation',
      category: 'Navigation',
      icon: ShieldAlert,
      action: () => onSelectTab('audit')
    },

    // Quick Actions
    {
      id: 'act-new-challenge',
      title: 'Create New Challenge',
      subtitle: 'Launch multi-step wizard',
      category: 'Actions',
      icon: Plus,
      action: onNewChallenge
    },
    {
      id: 'act-new-contest',
      title: 'Create New Contest',
      subtitle: 'Set sponsor and prize purse',
      category: 'Actions',
      icon: Award,
      action: onNewContest
    },
    {
      id: 'act-new-announcement',
      title: 'Send Broadcast Announcement',
      subtitle: 'Deliver in-app notification to artists',
      category: 'Actions',
      icon: Megaphone,
      action: onNewAnnouncement
    },
    {
      id: 'act-new-badge',
      title: 'Mint Custom Badge',
      subtitle: 'Define criteria and point values',
      category: 'Actions',
      icon: Sparkles,
      action: onNewBadge
    },

    // Exports
    {
      id: 'exp-users',
      title: 'Export Users to CSV',
      subtitle: 'Download full user roster with metrics',
      category: 'Exports',
      icon: Download,
      action: () => api.adminExportCsv('users')
    },
    {
      id: 'exp-audit',
      title: 'Export Audit Log to CSV',
      subtitle: 'Download complete compliance ledger',
      category: 'Exports',
      icon: Download,
      action: () => api.adminExportCsv('audit')
    }
  ];

  // Filter commands by query
  const filtered = commands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return cmd.title.toLowerCase().includes(q) || (cmd.subtitle && cmd.subtitle.toLowerCase().includes(q));
  });

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(filtered.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(filtered.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
        onClick={onClose} 
      />

      {/* Palette Modal */}
      <div className="relative w-full max-w-xl bg-swar-card border border-swar-border rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col text-swar-text animate-in fade-in-50 zoom-in-95">
        {/* Search Input Bar */}
        <div className="px-4 py-3.5 border-b border-swar-border flex items-center gap-3 bg-swar-surface/40">
          <Search size={18} className="text-swar-marigold shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search commands, sections, or actions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent border-none text-sm text-swar-text placeholder:text-swar-muted/60 focus:outline-none"
          />
          <kbd className="px-2 py-0.5 rounded bg-swar-card border border-swar-border text-[10px] font-mono text-swar-muted">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-swar-muted">
              No matching commands or pages found.
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    cmd.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-swar-surface text-swar-text' : 'text-swar-muted hover:text-swar-text'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-swar-marigold/10 text-swar-marigold' : 'bg-swar-surface text-swar-muted'}`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-semibold truncate ${isSelected ? 'text-swar-text' : ''}`}>
                      {cmd.title}
                    </p>
                    {cmd.subtitle && (
                      <p className="text-[11px] text-swar-muted truncate">
                        {cmd.subtitle}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted px-2 py-0.5 rounded bg-swar-card border border-swar-border/60">
                    {cmd.category}
                  </span>
                  {isSelected && <ArrowRight size={14} className="text-swar-marigold shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Palette Footer */}
        <div className="px-4 py-2.5 border-t border-swar-border bg-swar-surface/60 flex items-center justify-between text-[11px] text-swar-muted">
          <div className="flex items-center gap-4">
            <span>Use <kbd className="px-1.5 py-0.5 rounded bg-swar-card border border-swar-border text-[9px] font-mono">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-swar-card border border-swar-border text-[9px] font-mono">↓</kbd> to navigate</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-swar-card border border-swar-border text-[9px] font-mono">ENTER</kbd> to select</span>
          </div>
          <span className="font-mono text-[10px] text-swar-marigold font-semibold">SWAR Command Engine</span>
        </div>
      </div>
    </div>
  );
};
