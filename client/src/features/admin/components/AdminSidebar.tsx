import React from 'react';
import { 
  LayoutDashboard, 
  Trophy, 
  Award, 
  Music, 
  Users, 
  Flag, 
  Megaphone, 
  BarChart3, 
  Settings, 
  ShieldAlert, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  ExternalLink,
  LogOut,
  X
} from 'lucide-react';

export type AdminTab = 
  | 'overview' 
  | 'challenges' 
  | 'contests' 
  | 'entries' 
  | 'ai-content'
  | 'spotlight'
  | 'users' 
  | 'reports' 
  | 'leaderboard' 
  | 'announcements' 
  | 'analytics' 
  | 'settings' 
  | 'audit';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  openReportsCount?: number;
  pendingEntriesCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  openReportsCount = 0,
  pendingEntriesCount = 0
}) => {
  const groups = [
    {
      title: 'Core',
      items: [
        { id: 'overview' as AdminTab, label: 'Overview', icon: LayoutDashboard }
      ]
    },
    {
      title: 'Content',
      items: [
        { id: 'challenges' as AdminTab, label: 'Challenges', icon: Trophy },
        { id: 'contests' as AdminTab, label: 'Contests', icon: Award },
        { 
          id: 'entries' as AdminTab, 
          label: 'Entries & Voting', 
          icon: Music, 
          badge: pendingEntriesCount > 0 ? pendingEntriesCount : undefined 
        },
        { id: 'ai-content' as AdminTab, label: 'AI Daily Content', icon: Sparkles },
        { id: 'spotlight' as AdminTab, label: 'Spotlight & Track', icon: Sparkles }
      ]
    },
    {
      title: 'Community',
      items: [
        { id: 'users' as AdminTab, label: 'Users', icon: Users },
        { 
          id: 'reports' as AdminTab, 
          label: 'Moderation & Reports', 
          icon: Flag, 
          badge: openReportsCount > 0 ? openReportsCount : undefined,
          badgeColor: 'bg-rose-500 text-white'
        },
        { id: 'leaderboard' as AdminTab, label: 'Leaderboard & Badges', icon: Sparkles },
        { id: 'announcements' as AdminTab, label: 'Announcements', icon: Megaphone }
      ]
    },
    {
      title: 'Insights',
      items: [
        { id: 'analytics' as AdminTab, label: 'Analytics', icon: BarChart3 }
      ]
    },
    {
      title: 'System',
      items: [
        { id: 'settings' as AdminTab, label: 'Settings', icon: Settings },
        { id: 'audit' as AdminTab, label: 'Audit Log', icon: ShieldAlert }
      ]
    }
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-swar-card border-r border-swar-border transition-all duration-300">
      {/* Brand & Collapse Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-swar-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-swar-accent text-slate-950 flex items-center justify-center font-devanagari font-black text-xl shadow-xs shrink-0">
            स्वर
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-serif font-black text-base text-swar-text tracking-wide leading-none">
                SWAR
              </span>
              <span className="text-xs font-sans text-swar-accent font-semibold mt-0.5">
                Admin Console
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Button */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="hidden md:flex p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Items */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-xs font-sans text-swar-muted/70 font-semibold mb-1">
                {group.title}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-swar-surface-2 text-swar-text border-l-2 border-swar-accent font-semibold shadow-xs'
                      : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon size={18} className={isActive ? 'text-swar-accent' : 'opacity-80 shrink-0'} />
                  {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                  {!collapsed && item.badge !== undefined && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${item.badgeColor || 'bg-swar-marigold/20 text-swar-marigold'}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer / Back to site */}
      <div className="p-3 border-t border-swar-border">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors ${
            collapsed ? 'justify-center px-0' : ''
          }`}
          title="Open live site in new tab"
        >
          <ExternalLink size={16} className="shrink-0" />
          {!collapsed && <span className="truncate">View Public Site</span>}
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-300 sticky top-0 h-screen z-20 ${
          collapsed ? 'w-18' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[80vw] bg-swar-card shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
