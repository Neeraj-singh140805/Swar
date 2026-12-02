import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Search, 
  Plus, 
  Sun, 
  Moon, 
  ShieldCheck, 
  LogOut, 
  ExternalLink,
  ChevronDown,
  Trophy,
  Award,
  Megaphone,
  Sparkles
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { AdminTab } from './AdminSidebar';

interface AdminTopBarProps {
  activeTab: AdminTab;
  adminName: string;
  onOpenMobileSidebar: () => void;
  onOpenCommandPalette: () => void;
  onOpenNewChallenge: () => void;
  onOpenNewContest: () => void;
  onOpenNewAnnouncement: () => void;
  onOpenNewBadge: () => void;
  onLogout: () => void;
}

const TAB_TITLES: Record<AdminTab, { title: string; category: string }> = {
  overview: { title: 'Dashboard Overview', category: 'Core' },
  challenges: { title: 'Challenges Management', category: 'Content' },
  contests: { title: 'Contests & Competitions', category: 'Content' },
  entries: { title: 'Entries & Community Voting', category: 'Content' },
  'ai-content': { title: 'AI Daily Content Engine', category: 'Content' },
  spotlight: { title: 'Spotlight & Track of the Week', category: 'Content' },
  users: { title: 'Musicians & Artist Directory', category: 'Community' },
  reports: { title: 'Moderation & Reports Queue', category: 'Community' },
  leaderboard: { title: 'Leaderboard, Seasons & Badges', category: 'Community' },
  announcements: { title: 'Broadcasts & Announcements', category: 'Community' },
  analytics: { title: 'Platform Analytics & Growth', category: 'Insights' },
  settings: { title: 'System & Policy Configuration', category: 'System' },
  audit: { title: 'Append-Only Server Audit Log', category: 'System' }
};

export const AdminTopBar: React.FC<AdminTopBarProps> = ({
  activeTab,
  adminName,
  onOpenMobileSidebar,
  onOpenCommandPalette,
  onOpenNewChallenge,
  onOpenNewContest,
  onOpenNewAnnouncement,
  onOpenNewBadge,
  onLogout
}) => {
  const { theme, toggleTheme } = useTheme();
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setShowNewMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const meta = TAB_TITLES[activeTab] || { title: 'Admin', category: 'SWAR' };

  return (
    <header className="h-16 border-b border-swar-border bg-swar-card/90 backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 transition-colors">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface cursor-pointer"
        >
          <Menu size={20} />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-[11px] font-mono text-swar-muted">
            <span>Admin</span>
            <span>/</span>
            <span className="text-swar-marigold font-medium">{meta.category}</span>
          </div>
          <h1 className="font-serif font-bold text-base md:text-lg text-swar-text truncate leading-tight">
            {meta.title}
          </h1>
        </div>
      </div>

      {/* Middle: Command Palette Trigger */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-4">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-muted hover:text-swar-text hover:border-swar-marigold/50 transition-all cursor-pointer shadow-2xs"
        >
          <span className="flex items-center gap-2">
            <Search size={14} className="opacity-70" />
            <span>Search admin or jump to...</span>
          </span>
          <kbd className="px-2 py-0.5 rounded bg-swar-card border border-swar-border text-[10px] font-mono text-swar-muted">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Actions, Theme, Admin Profile */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Mobile Search Icon */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="lg:hidden p-2 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface cursor-pointer"
          title="Command Palette (Cmd+K)"
        >
          <Search size={18} />
        </button>

        {/* "+ New" Dropdown */}
        <div className="relative" ref={newMenuRef}>
          <button
            type="button"
            onClick={() => setShowNewMenu(!showNewMenu)}
            className="flex items-center gap-1.5 px-3 py-2 bg-swar-marigold text-black rounded-xl text-xs font-bold hover:bg-swar-marigold/90 transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">New</span>
            <ChevronDown size={14} className="opacity-70" />
          </button>

          {showNewMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-swar-card border border-swar-border rounded-2xl shadow-xl py-2 z-50 text-xs animate-in fade-in-50 zoom-in-95">
              <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-swar-muted font-bold">
                Quick Create
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenNewChallenge();
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
              >
                <Trophy size={14} className="text-swar-marigold" />
                <span>New Challenge</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenNewContest();
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
              >
                <Award size={14} className="text-amber-500" />
                <span>New Contest</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenNewAnnouncement();
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
              >
                <Megaphone size={14} className="text-blue-500" />
                <span>New Announcement</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenNewBadge();
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
              >
                <Sparkles size={14} className="text-emerald-500" />
                <span>New Badge</span>
              </button>
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Admin Profile Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1.5 md:px-2.5 md:py-1.5 rounded-xl border border-swar-border hover:border-swar-marigold/50 hover:bg-swar-surface transition-all cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-swar-accent text-slate-950 flex items-center justify-center font-bold text-xs">
              {adminName.slice(0, 2).toUpperCase() || 'AD'}
            </div>
            <div className="hidden md:flex flex-col text-left leading-tight">
              <span className="text-xs font-semibold text-swar-text truncate max-w-[100px]">
                {adminName}
              </span>
              <span className="text-[10px] font-sans text-swar-accent font-semibold flex items-center gap-0.5">
                <ShieldCheck size={10} />
                Owner
              </span>
            </div>
            <ChevronDown size={12} className="text-swar-muted hidden md:inline" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-swar-card border border-swar-border rounded-2xl shadow-xl py-2 z-50 text-xs animate-in fade-in-50 zoom-in-95">
              <div className="px-4 py-2 border-b border-swar-border">
                <p className="font-semibold text-swar-text truncate">{adminName}</p>
                <p className="text-[10px] font-mono text-swar-muted">Platform Administrator</p>
              </div>

              <div className="py-1">
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full px-4 py-2 text-left flex items-center gap-2 text-swar-text hover:bg-swar-surface transition-colors"
                >
                  <ExternalLink size={14} className="text-swar-muted" />
                  <span>Back to Public Site</span>
                </a>
              </div>

              <div className="pt-1 border-t border-swar-border">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    onLogout();
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-2 text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer font-medium"
                >
                  <LogOut size={14} />
                  <span>Sign Out of Admin</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
