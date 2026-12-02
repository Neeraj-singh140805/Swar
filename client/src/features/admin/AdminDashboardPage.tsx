import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { 
  ShieldCheck, 
  AlertCircle, 
  Sparkles, 
  Trophy, 
  X, 
  CheckCircle2,
  HelpCircle
} from 'lucide-react';
import { api } from '../../lib/api';
import { stageService } from '../stage/stageService';
import { Challenge, Contest } from '../stage/types';

import { AdminSidebar, AdminTab } from './components/AdminSidebar';
import { AdminTopBar } from './components/AdminTopBar';
import { AdminCommandPalette } from './components/AdminCommandPalette';

import { OverviewView } from './views/OverviewView';
import { ChallengesView } from './views/ChallengesView';
import { EntriesView } from './views/EntriesView';
import { UsersView } from './views/UsersView';
import { ReportsView } from './views/ReportsView';
import { LeaderboardView } from './views/LeaderboardView';
import { AnnouncementsView } from './views/AnnouncementsView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';
import { AuditLogView } from './views/AuditLogView';
import { AIContentView } from './views/AIContentView';
import { SpotlightView } from './views/SpotlightView';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  // Auth & Session State
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminName, setAdminName] = useState<string>('Owner');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Quick Create Trigger States
  const [openCreateWizard, setOpenCreateWizard] = useState(false);

  // Data States
  const [loading, setLoading] = useState(true);
  const [overviewStats, setOverviewStats] = useState<any>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [reportsCount, setReportsCount] = useState(0);

  // Announce Winners Modal State
  const [selectedChallengeForWinners, setSelectedChallengeForWinners] = useState<Challenge | null>(null);
  const [winnerUsername, setWinnerUsername] = useState('');
  const [secondPlaceUsername, setSecondPlaceUsername] = useState('');
  const [thirdPlaceUsername, setThirdPlaceUsername] = useState('');
  const [winnerAnnouncementText, setWinnerAnnouncementText] = useState('');
  const [announcing, setAnnouncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 403 Countdown
  const [countdown, setCountdown] = useState(3);
  const idleTimerRef = useRef<any>(null);

  // 30-Minute Idle Session Timeout
  const resetIdleTimer = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(async () => {
      console.warn('[Admin] Idle session timeout. Terminating admin session.');
      await api.adminLogout();
      navigate('/login');
    }, 30 * 60 * 1000);
  };

  useEffect(() => {
    const handleActivity = () => resetIdleTimer();
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    resetIdleTimer();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
    };
  }, []);

  // Check Admin Session on mount
  useEffect(() => {
    let isMounted = true;
    api.getAdminSession()
      .then((session) => {
        if (!isMounted) return;
        if (session && session.role === 'OWNER') {
          setIsAdmin(true);
          setAdminName(session.adminName || 'Admin');
          loadData();
        } else {
          setIsAdmin(false);
        }
      })
      .catch(() => {
        if (isMounted) setIsAdmin(false);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // 403 Redirect Countdown
  useEffect(() => {
    if (isAdmin === false) {
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            navigate('/login');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isAdmin, navigate]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    let gPressed = false;
    let gTimeout: any = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K -> Command Palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      // Ignore standard key bindings inside input fields or textareas
      const target = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowHelpModal(true);
      } else if (e.key === '/') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setActiveTab('challenges');
        setOpenCreateWizard(true);
      } else if (e.key.toLowerCase() === 'g') {
        gPressed = true;
        clearTimeout(gTimeout);
        gTimeout = setTimeout(() => { gPressed = false; }, 1000);
      } else if (gPressed && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setActiveTab('overview');
        gPressed = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadData = async () => {
    try {
      const [stats, chRes, coRes, repRes] = await Promise.all([
        api.adminGetOverview().catch(() => null),
        stageService.getChallenges().catch(() => ({ challenges: [] })),
        stageService.getContests().catch(() => ({ contests: [] })),
        api.adminGetReports('OPEN').catch(() => [])
      ]);
      setOverviewStats(stats);
      setChallenges(chRes.challenges || []);
      setContests(coRes.contests || []);
      setReportsCount(Array.isArray(repRes) ? repRes.length : 0);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  };

  const handleAdminLogout = async () => {
    await api.adminLogout();
    navigate('/login');
  };

  const handleAnnounceWinnersSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChallengeForWinners || !winnerUsername.trim()) return;

    setAnnouncing(true);
    try {
      const winners = [
        { rank: 1, artistUsername: winnerUsername.trim(), pointsWon: selectedChallengeForWinners.reward?.points || 500 },
        ...(secondPlaceUsername.trim() ? [{ rank: 2, artistUsername: secondPlaceUsername.trim(), pointsWon: 300 }] : []),
        ...(thirdPlaceUsername.trim() ? [{ rank: 3, artistUsername: thirdPlaceUsername.trim(), pointsWon: 150 }] : [])
      ];

      await stageService.announceChallengeWinners(selectedChallengeForWinners.id, winners);

      // Auto-award points
      await api.adminAdjustPoints(winnerUsername.trim(), selectedChallengeForWinners.reward?.points || 500, `1st Place in ${selectedChallengeForWinners.title}`).catch(() => {});
      if (secondPlaceUsername.trim()) {
        await api.adminAdjustPoints(secondPlaceUsername.trim(), 300, `2nd Place in ${selectedChallengeForWinners.title}`).catch(() => {});
      }
      if (thirdPlaceUsername.trim()) {
        await api.adminAdjustPoints(thirdPlaceUsername.trim(), 150, `3rd Place in ${selectedChallengeForWinners.title}`).catch(() => {});
      }

      // Fire celebratory confetti!
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });

      setStatusMsg({
        type: 'success',
        text: `Winners for "${selectedChallengeForWinners.title}" announced! Points and badges awarded.`
      });
      setSelectedChallengeForWinners(null);
      setWinnerUsername('');
      setSecondPlaceUsername('');
      setThirdPlaceUsername('');
      setWinnerAnnouncementText('');
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to announce winners' });
    } finally {
      setAnnouncing(false);
    }
  };

  // 1. Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-swar-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-swar-accent text-slate-950 flex items-center justify-center font-devanagari font-black text-2xl shadow-md animate-pulse">
            स्वर
          </div>
          <span className="font-sans text-xs text-swar-accent font-semibold">
            Verifying Admin Session...
          </span>
        </div>
      </div>
    );
  }

  // 2. Unauthorized 403 State
  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-swar-bg text-swar-text flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-swar-card border border-rose-500/30 rounded-2xl p-6 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500">
            <AlertCircle size={28} />
          </div>
          <h2 className="font-serif text-2xl font-bold text-swar-text">Access Denied</h2>
          <p className="text-xs text-swar-muted leading-relaxed">
            Administrative terminal access strictly requires an authorized platform owner session.
            Redirecting to sign-in terminal in <span className="font-mono font-bold text-swar-accent">{countdown}s</span>...
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full py-2.5 bg-swar-accent text-slate-950 font-bold rounded-xl text-xs hover:bg-swar-accent-hover transition-colors cursor-pointer"
          >
            Go to Admin Sign In Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-swar-bg text-swar-text font-sans selection:bg-swar-marigold selection:text-black">
      {/* 1. Left Sidebar Navigation */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        openReportsCount={reportsCount}
      />

      {/* 2. Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header Bar */}
        <AdminTopBar
          activeTab={activeTab}
          adminName={adminName}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenNewChallenge={() => {
            setActiveTab('challenges');
            setOpenCreateWizard(true);
          }}
          onOpenNewContest={() => {
            setActiveTab('contests');
            setOpenCreateWizard(true);
          }}
          onOpenNewAnnouncement={() => setActiveTab('announcements')}
          onOpenNewBadge={() => setActiveTab('leaderboard')}
          onLogout={handleAdminLogout}
        />

        {/* Global Toast Alert */}
        {statusMsg && (
          <div className="px-6 pt-4">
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
          </div>
        )}

        {/* Dynamic Content Views */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              stats={overviewStats}
              onNavigate={setActiveTab}
              onNewChallenge={() => {
                setActiveTab('challenges');
                setOpenCreateWizard(true);
              }}
            />
          )}

          {(activeTab === 'challenges' || activeTab === 'contests') && (
            <ChallengesView
              challenges={challenges}
              contests={contests}
              onRefresh={loadData}
              onAnnounceWinners={setSelectedChallengeForWinners}
              openCreateWizard={openCreateWizard}
              onCloseCreateWizard={() => setOpenCreateWizard(false)}
            />
          )}

          {activeTab === 'entries' && (
            <EntriesView challenges={challenges} />
          )}

          {activeTab === 'ai-content' && (
            <AIContentView />
          )}

          {activeTab === 'spotlight' && (
            <SpotlightView />
          )}

          {activeTab === 'users' && (
            <UsersView />
          )}

          {activeTab === 'reports' && (
            <ReportsView />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardView />
          )}

          {activeTab === 'announcements' && (
            <AnnouncementsView />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView />
          )}

          {activeTab === 'settings' && (
            <SettingsView />
          )}

          {activeTab === 'audit' && (
            <AuditLogView />
          )}
        </main>
      </div>

      {/* 3. Global Command Palette Modal (Cmd+K) */}
      <AdminCommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onSelectTab={setActiveTab}
        onNewChallenge={() => {
          setActiveTab('challenges');
          setOpenCreateWizard(true);
        }}
        onNewContest={() => {
          setActiveTab('contests');
          setOpenCreateWizard(true);
        }}
        onNewAnnouncement={() => setActiveTab('announcements')}
        onNewBadge={() => setActiveTab('leaderboard')}
      />

      {/* 4. Announce Winners Modal */}
      {selectedChallengeForWinners && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs" 
            onClick={() => setSelectedChallengeForWinners(null)} 
          />
          <div className="relative z-10 w-full max-w-lg bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-swar-marigold/10 text-swar-marigold">
                <Trophy size={22} />
              </div>
              <div>
                <h3 className="font-serif font-bold text-lg">
                  Announce Challenge Winners
                </h3>
                <p className="text-xs text-swar-muted">
                  {selectedChallengeForWinners.title}
                </p>
              </div>
            </div>

            <form onSubmit={handleAnnounceWinnersSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">
                  🥇 1st Place Artist Username *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. neeraj"
                  value={winnerUsername}
                  onChange={(e) => setWinnerUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1">
                    🥈 2nd Place (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Username"
                    value={secondPlaceUsername}
                    onChange={(e) => setSecondPlaceUsername(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1">
                    🥉 3rd Place (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Username"
                    value={thirdPlaceUsername}
                    onChange={(e) => setThirdPlaceUsername(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1">
                  Public Announcement Note
                </label>
                <textarea
                  rows={2}
                  placeholder="Commend the outstanding production, arrangement, or technical virtuosity..."
                  value={winnerAnnouncementText}
                  onChange={(e) => setWinnerAnnouncementText(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
                />
              </div>

              <div className="p-3 bg-swar-surface border border-swar-border rounded-xl text-[11px] text-swar-muted space-y-1">
                <p className="font-semibold text-swar-text">Automatic Rewards:</p>
                <p>• 1st Place receives the <strong>{selectedChallengeForWinners.reward?.badge?.name || 'Champion Badge'}</strong> and +{selectedChallengeForWinners.reward?.points || 500} pts</p>
                <p>• In-app notifications automatically dispatched to winning musicians</p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedChallengeForWinners(null)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={announcing}
                  className="px-5 py-2 rounded-xl bg-swar-marigold text-black font-bold text-xs hover:bg-swar-marigold/90 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {announcing ? 'Distributing Accolades...' : 'Confirm & Award Winners'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Keyboard Shortcuts Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowHelpModal(false)} />
          <div className="relative z-10 w-full max-w-sm bg-swar-card border border-swar-border rounded-2xl p-6 shadow-2xl space-y-4 text-swar-text">
            <div className="flex items-center justify-between pb-2 border-b border-swar-border">
              <h3 className="font-serif font-bold text-base flex items-center gap-2">
                <HelpCircle size={18} className="text-swar-marigold" />
                <span>Keyboard Shortcuts</span>
              </h3>
              <button onClick={() => setShowHelpModal(false)} className="cursor-pointer text-swar-muted hover:text-swar-text">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-swar-border/40">
                <span className="text-swar-muted">Command Palette</span>
                <kbd className="px-2 py-0.5 rounded bg-swar-surface font-mono">⌘K / Ctrl+K</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-swar-border/40">
                <span className="text-swar-muted">Jump to Overview</span>
                <kbd className="px-2 py-0.5 rounded bg-swar-surface font-mono">G then O</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-swar-border/40">
                <span className="text-swar-muted">Create New Challenge</span>
                <kbd className="px-2 py-0.5 rounded bg-swar-surface font-mono">N</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-swar-border/40">
                <span className="text-swar-muted">Focus Search</span>
                <kbd className="px-2 py-0.5 rounded bg-swar-surface font-mono">/</kbd>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-swar-muted">Shortcuts Help</span>
                <kbd className="px-2 py-0.5 rounded bg-swar-surface font-mono">?</kbd>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
