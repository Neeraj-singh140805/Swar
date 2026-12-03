import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  User as UserIcon, 
  LogOut, 
  ChevronDown, 
  Sparkles,
  Menu,
  X,
  Bell,
  Check,
  ArrowRight,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Music2,
  Play,
  Pause,
  Trophy,
  BarChart3,
  Flame,
  Layers,
  Settings as SettingsIcon,
  Award,
  ShieldCheck,
  Radio as RadioIcon,
  MessageSquare
} from 'lucide-react';
import { api, tokenStorage } from '../../lib/api';
import { User, MusicianProfile, Notification } from '../../../../shared/types';
import { useAudioEngine } from '../../context/AudioContext';
import { useRadio } from '../../features/radio/RadioContext';
import { useTheme } from '../../context/ThemeContext';
import { useSavedArtists } from '../../context/SavedArtistsContext';
import { useAuth } from '../../context/AuthContext';
import { LevelProgressRing, computeLevel } from '../engagement/LevelProgressRing';
import { soundFx } from '../../lib/soundFx';
import { swarIntroAudio } from '../../lib/introAudio';
import { FindYourSaModal } from '../audio/FindYourSaModal';
import { ListeningPartyModal } from '../../features/listening/ListeningPartyModal';

function getInitials(name?: string, username?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (username && username.trim()) {
    return username.trim().slice(0, 2).toUpperCase();
  }
  return 'U';
}

const UserAvatar: React.FC<{ user: User; sizeClass?: string; textClass?: string }> = ({
  user,
  sizeClass = 'w-7 h-7',
  textClass = 'text-[11px]'
}) => {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(user.fullName, user.username);
  const ringSize = sizeClass.includes('w-7') ? 34 : sizeClass.includes('w-8') ? 38 : 42;

  const innerAvatar = user.avatarUrl && !imgError ? (
    <img
      src={user.avatarUrl}
      alt={user.fullName || user.username}
      onError={() => setImgError(true)}
      className={`${sizeClass} rounded-full object-cover shrink-0`}
    />
  ) : (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br from-emerald-600 to-teal-800 text-white font-mono font-bold flex items-center justify-center shrink-0 tracking-wider shadow-inner ${textClass}`}
      title={user.fullName || user.username}
    >
      {initials}
    </div>
  );

  return (
    <LevelProgressRing xp={user.xp || 0} size={ringSize} strokeWidth={2}>
      {innerAvatar}
    </LevelProgressRing>
  );
};

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === '/';

  // Global Engine Hooks
  const { droneOn, toggleDrone, isStemPlaying, activeTrackId, stopStem } = useAudioEngine();
  const { isPlaying: isRadioPlaying, currentTrack: radioCurrentTrack, togglePlay: toggleRadioPlay } = useRadio();
  const { isDark, toggleTheme } = useTheme();
  const { savedCount } = useSavedArtists();
  const { user, profile, loading: authLoading, logout } = useAuth();

  const [hasAdminSession, setHasAdminSession] = useState(false);

  useEffect(() => {
    let isMounted = true;
    api.getAdminSession().then((session) => {
      if (isMounted) setHasAdminSession(!!session);
    }).catch(() => {
      if (isMounted) setHasAdminSession(false);
    });
    return () => { isMounted = false; };
  }, [location.pathname]);

  const isAdmin = hasAdminSession || tokenStorage.hasAdminToken();
  const [hasPendingDaily, setHasPendingDaily] = useState(true);
  const [introPlaying, setIntroPlaying] = useState(() => swarIntroAudio.getState().isPlaying);

  useEffect(() => {
    return swarIntroAudio.subscribe((s) => setIntroPlaying(s.isPlaying));
  }, []);

  useEffect(() => {
    let isMounted = true;
    api.dailyGetToday().then((res) => {
      if (isMounted && res) {
        if (res.hasAttemptedToday && res.hasSubmittedTodayChallenge) {
          setHasPendingDaily(false);
        } else {
          setHasPendingDaily(true);
        }
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, [user?.id, location.pathname]);
  
  // Dropdown states
  const [stageDropdownOpen, setStageDropdownOpen] = useState(false);
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isFindSaOpen, setIsFindSaOpen] = useState(false);
  const [isListeningPartyOpen, setIsListeningPartyOpen] = useState(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(soundFx.enabled);

  // Refs for outside click handling
  const stageMenuRef = useRef<HTMLDivElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  // Close all popups on Escape key or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStageDropdownOpen(false);
        setToolsDropdownOpen(false);
        setNotificationsOpen(false);
        setMenuOpen(false);
        setMobileNavOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (stageMenuRef.current && !stageMenuRef.current.contains(target)) {
        setStageDropdownOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(target)) {
        setToolsDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close popups on route change
  useEffect(() => {
    setStageDropdownOpen(false);
    setToolsDropdownOpen(false);
    setNotificationsOpen(false);
    setMenuOpen(false);
    setMobileNavOpen(false);
  }, [location.pathname]);

  const fetchNotifications = async () => {
    if (!tokenStorage.get()) return;
    try {
      const data = await api.getNotifications();
      setNotifications(data?.notifications || []);
    } catch {
      // silent background fail
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    } else {
      setNotifications([]);
    }
  }, [user, location.pathname]);

  const handleLogout = async () => {
    logout();
    if (hasAdminSession) {
      await api.adminLogout().catch(() => {});
      setHasAdminSession(false);
    }
    setNotifications([]);
    navigate('/');
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.read) {
      try {
        await api.markNotificationRead(notif.id);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
      } catch {}
    }
    setNotificationsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch {}
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  // Nav Item click handler (glides to horizontal slide on landing page, or navigates route)
  const handleNavClick = (e: React.MouseEvent, targetSlideIndex: number, routePath: string) => {
    if (isLanding) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('swar-glide-to-slide', { detail: { index: targetSlideIndex } }));
    } else {
      navigate(routePath);
    }
  };

  // Determine active nav key for sliding underline
  const getActiveNav = () => {
    const p = location.pathname;
    if (p.startsWith('/explore')) return 'discover';
    if (p.startsWith('/stage') || p.startsWith('/relay')) return 'stage';
    if (p.startsWith('/studio') || p.startsWith('/dashboard/collaborations') || p.startsWith('/collaborations') || p.startsWith('/feedback-swap')) return 'studio';
    if (p.startsWith('/daily')) return 'daily';
    if (p.startsWith('/radio') || p.startsWith('/riyaz')) return 'tools';
    return null;
  };

  const activeNav = getActiveNav();

  return (
    <header className="sticky top-0 z-40 bg-[var(--swar-header-bg)] backdrop-blur-md border-b border-[var(--swar-header-border)] transition-colors duration-300">
      <div className="w-full px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-4">
        
        {/* Brand Mark with Devanagari स्वर & Desktop Nav */}
        <div className="flex items-center gap-7">
          <Link 
            to="/" 
            className="flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-swar-brass rounded-xl"
          >
            <div className="w-10 h-10 rounded-xl bg-swar-surface border border-swar-brass/50 text-swar-text flex items-center justify-center group-hover:border-swar-brass transition-colors duration-200">
              <span className="font-devanagari font-black text-2xl tracking-tighter text-swar-brass">स्वर</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl font-bold tracking-tight text-swar-text group-hover:text-swar-brass transition-colors">
                  SWAR
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-swar-burgundy/20 text-swar-text border border-swar-burgundy/40">
                  STUDIO
                </span>
              </div>
              <p className="text-[10px] text-swar-muted hidden sm:block tracking-wide font-sans">
                Where Independent Artists Become a Collective
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links (>= 900px) */}
          <nav className="hidden min-[900px]:flex items-center gap-1 text-xs font-semibold text-swar-text/80">
            {/* 1. Discover */}
            <div className="relative py-2 px-3">
              <a
                href="#discover"
                onClick={(e) => handleNavClick(e, 2, '/explore')}
                className={`transition-colors hover:text-swar-marigold py-1 block ${
                  activeNav === 'discover' ? 'text-swar-text font-bold' : ''
                }`}
              >
                Discover
              </a>
              {activeNav === 'discover' && (
                <motion.div
                  layoutId="navbar-active-underline"
                  className="absolute bottom-0 left-3 right-3 h-[2px] bg-swar-marigold rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </div>

            {/* 2. The Stage Dropdown */}
            <div className="relative py-2 px-1" ref={stageMenuRef}>
              <button
                onClick={() => {
                  setStageDropdownOpen(prev => !prev);
                  setToolsDropdownOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setStageDropdownOpen(prev => !prev);
                    setToolsDropdownOpen(false);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors hover:text-swar-marigold cursor-pointer ${
                  activeNav === 'stage' ? 'text-swar-text font-bold' : ''
                }`}
                aria-expanded={stageDropdownOpen}
                aria-haspopup="true"
              >
                <span>Stage</span>
                <ChevronDown 
                  size={13} 
                  className={`transition-transform duration-200 ${stageDropdownOpen ? 'rotate-180 text-swar-marigold' : 'text-swar-muted'}`} 
                />
              </button>
              {activeNav === 'stage' && (
                <motion.div
                  layoutId="navbar-active-underline"
                  className="absolute bottom-0 left-4 right-4 h-[2px] bg-swar-marigold rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}

              {/* The Stage Dropdown Menu */}
              <AnimatePresence>
                {stageDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 mt-2 w-72 rounded-2xl shadow-2xl p-2 z-50 border bg-swar-card border-swar-border text-swar-text"
                  >
                    <div className="px-3 py-2 border-b border-swar-border/50 flex items-center justify-between">
                      <span className="text-[11px] font-sans text-swar-muted font-semibold">The Stage</span>
                      <Link 
                        to="/stage" 
                        onClick={() => setStageDropdownOpen(false)}
                        className="text-[11px] text-swar-marigold font-semibold hover:underline flex items-center gap-0.5"
                      >
                        Overview <ArrowRight size={10} />
                      </Link>
                    </div>

                    <div className="p-1 space-y-1">
                      {/* Challenges */}
                      <Link
                        to="/stage/challenges"
                        onClick={() => setStageDropdownOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-swar-marigold/15 text-swar-marigold flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                          <Trophy size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors">
                            Challenges
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Prompt sprints with peer voting
                          </p>
                        </div>
                      </Link>

                      {/* Leaderboard */}
                      <Link
                        to="/stage/leaderboard"
                        onClick={() => setStageDropdownOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                          <BarChart3 size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors">
                            Leaderboard
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Seasonal rankings and community milestones
                          </p>
                        </div>
                      </Link>

                      {/* Relay Tracks */}
                      <Link
                        to="/stage/relay"
                        onClick={() => setStageDropdownOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-swar-burgundy/20 text-swar-brass flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Layers size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors">
                            Relay tracks
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Collaborative multi-layer chain recordings
                          </p>
                        </div>
                      </Link>

                      {/* Listening Party */}
                      <button
                        type="button"
                        onClick={() => {
                          setStageDropdownOpen(false);
                          setIsListeningPartyOpen(true);
                        }}
                        className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group text-left cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                          <RadioIcon size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors flex items-center gap-1.5">
                            <span>Listening party</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Live sync collective release playback & reactions
                          </p>
                        </div>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Studio */}
            <div className="relative py-2 px-3">
              <a
                href="#studio"
                onClick={(e) => handleNavClick(e, 4, '/studio')}
                className={`transition-colors hover:text-swar-marigold py-1 block ${
                  activeNav === 'studio' ? 'text-swar-text font-bold' : ''
                }`}
              >
                Studio
              </a>
              {activeNav === 'studio' && (
                <motion.div
                  layoutId="navbar-active-underline"
                  className="absolute bottom-0 left-3 right-3 h-[2px] bg-swar-marigold rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </div>

            {/* 4. Daily */}
            <div className="relative py-2 px-3">
              <Link
                to="/daily"
                className={`flex items-center gap-1.5 transition-colors hover:text-swar-marigold py-1 ${
                  activeNav === 'daily' ? 'text-swar-text font-bold' : ''
                }`}
              >
                <span>Daily</span>
                {hasPendingDaily && (
                  <span className="w-1.5 h-1.5 rounded-full bg-swar-marigold animate-pulse shadow-xs" title="Today's challenge ready" />
                )}
              </Link>
              {activeNav === 'daily' && (
                <motion.div
                  layoutId="navbar-active-underline"
                  className="absolute bottom-0 left-3 right-3 h-[2px] bg-swar-marigold rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </div>

            {/* 5. Tools Dropdown */}
            <div className="relative py-2 px-1" ref={toolsMenuRef}>
              <button
                onClick={() => {
                  setToolsDropdownOpen(prev => !prev);
                  setStageDropdownOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setToolsDropdownOpen(prev => !prev);
                    setStageDropdownOpen(false);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors hover:text-swar-marigold cursor-pointer ${
                  activeNav === 'tools' ? 'text-swar-text font-bold' : ''
                }`}
                aria-expanded={toolsDropdownOpen}
                aria-haspopup="true"
              >
                <span>Tools</span>
                <ChevronDown 
                  size={13} 
                  className={`transition-transform duration-200 ${toolsDropdownOpen ? 'rotate-180 text-swar-marigold' : 'text-swar-muted'}`} 
                />
              </button>
              {activeNav === 'tools' && (
                <motion.div
                  layoutId="navbar-active-underline"
                  className="absolute bottom-0 left-4 right-4 h-[2px] bg-swar-marigold rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}

              {/* Tools Dropdown Menu */}
              <AnimatePresence>
                {toolsDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 mt-2 w-72 rounded-2xl shadow-2xl p-2 z-50 border bg-swar-card border-swar-border text-swar-text"
                  >
                    <div className="px-3 py-2 border-b border-swar-border/50">
                      <span className="text-[11px] font-sans text-swar-muted font-semibold">Musician Tools</span>
                    </div>

                    <div className="p-1 space-y-1">
                      {/* Collective Radio */}
                      <Link
                        to="/radio"
                        onClick={() => setToolsDropdownOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-[var(--accent)] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                          <RadioIcon size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors">
                            Radio
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Continuous stream of collective member tracks
                          </p>
                        </div>
                      </Link>

                      {/* Riyaz Room */}
                      <Link
                        to="/riyaz"
                        onClick={() => setToolsDropdownOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-swar-surface transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-[var(--blue)] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                          <Music2 size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-swar-text group-hover:text-swar-marigold transition-colors">
                            Riyaz room
                          </p>
                          <p className="text-[11px] text-swar-muted leading-tight font-normal">
                            Tanpura drone, Indian taals and sur tuning
                          </p>
                        </div>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>

        {/* SWAR Live Room & Collective Radio Mini-Player (appears while audio is active) */}
        <AnimatePresence>
          {(isStemPlaying || droneOn || isRadioPlaying) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -4 }}
              transition={{ duration: 0.2 }}
              className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-swar-card border border-swar-border shadow-xs text-xs font-sans cursor-pointer hover:border-[var(--accent)] transition-all"
              onClick={() => {
                if (isRadioPlaying) navigate('/radio');
              }}
              title={isRadioPlaying ? 'Open Collective Radio' : undefined}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (isStemPlaying) stopStem();
                  else toggleRadioPlay();
                }}
                aria-label="Toggle audio playback"
                className="w-6 h-6 rounded-full bg-swar-marigold text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                {isRadioPlaying || isStemPlaying ? (
                  <Pause size={11} fill="currentColor" />
                ) : (
                  <Play size={11} fill="currentColor" />
                )}
              </button>

              <div className="flex items-center gap-2 max-w-[170px] truncate">
                <span className="font-semibold text-swar-text truncate text-[11px]">
                  {isRadioPlaying && radioCurrentTrack
                    ? radioCurrentTrack.title
                    : activeTrackId || 'Collective Radio'}
                </span>
                <div className="flex items-end gap-0.5 h-3 flex-shrink-0">
                  <span className="w-0.5 h-2 bg-swar-marigold animate-pulse" />
                  <span className="w-0.5 h-3 bg-swar-marigold animate-pulse delay-75" />
                  <span className="w-0.5 h-1.5 bg-swar-marigold animate-pulse delay-150" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Controls & Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Sound Icon Toggle (Pauses opening theme if playing, else toggles Collective Radio) */}
          <button
            data-swar-sound-toggle="true"
            onClick={() => {
              if (introPlaying) {
                swarIntroAudio.stop();
                return;
              }
              if (isStemPlaying) stopStem();
              toggleRadioPlay();
            }}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
              isRadioPlaying || isStemPlaying || introPlaying
                ? 'bg-swar-brass text-[#171614] border-swar-brass'
                : 'bg-swar-card border-swar-border text-swar-text hover:border-swar-brass'
            }`}
            title={introPlaying ? 'Pause opening SWAR music' : (isRadioPlaying || isStemPlaying ? 'Pause radio playback' : 'Play collective radio')}
            aria-label={introPlaying ? 'Pause opening SWAR music' : (isRadioPlaying || isStemPlaying ? 'Pause radio playback' : 'Play collective radio')}
          >
            {isRadioPlaying || isStemPlaying || introPlaying ? (
              <Volume2 size={16} className="animate-pulse" />
            ) : (
              <VolumeX size={16} className="opacity-70" />
            )}
          </button>

          {/* Theme Icon Toggle (Icon-only, tooltip says "Switch to dark/light") */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full border border-swar-border bg-swar-card text-swar-text hover:border-swar-marigold flex items-center justify-center transition-all cursor-pointer shadow-2xs"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun size={16} className="text-amber-400" />
            ) : (
              <Moon size={16} className="text-swar-blue" />
            )}
          </button>

          {/* Saved Icon with count badge */}
          <button
            onClick={(e) => handleNavClick(e, 3, '/explore?favourites=true')}
            className="relative w-9 h-9 rounded-full border border-swar-border bg-swar-card text-swar-text hover:border-rose-400 flex items-center justify-center transition-all cursor-pointer"
            title="Curated saved artists"
            aria-label={`Saved artists: ${savedCount}`}
          >
            <Heart size={16} className={savedCount > 0 ? 'text-rose-500 fill-rose-500' : 'text-swar-muted'} />
            {savedCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-swar-accent text-slate-950 text-[9px] font-bold font-sans flex items-center justify-center shadow-xs">
                {savedCount > 9 ? '9+' : savedCount}
              </span>
            )}
          </button>

          {/* Signed-in specific controls: Notifications bell + Avatar menu */}
          {user ? (
            <>
              {/* Notifications Dropdown */}
              <div className="relative" ref={notificationsRef}>
                <button
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setMenuOpen(false);
                  }}
                  className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                    notificationsOpen
                      ? 'bg-swar-surface-2 text-swar-text border-swar-blue'
                      : 'bg-swar-card border-swar-border text-swar-text hover:border-swar-accent'
                  }`}
                  title="Notifications"
                  aria-label="View notifications"
                >
                  <Bell size={16} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-swar-marigold text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl p-4 z-50 border bg-swar-card border-swar-border text-swar-text"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-swar-border/50">
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-sm">Notifications</span>
                          {unreadCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-swar-marigold/15 text-swar-marigold font-mono text-[10px] font-bold">
                              {unreadCount} unread
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-[11px] font-semibold text-swar-marigold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Check size={12} />
                            <span>Mark all read</span>
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-swar-border/40 my-2">
                        {notifications.length === 0 ? (
                          <div className="py-8 text-center text-xs text-swar-muted space-y-1">
                            <Bell size={24} className="mx-auto text-swar-muted/40 mb-2" />
                            <p className="font-semibold">No notifications yet</p>
                            <p className="text-[11px]">When artists follow you or send proposals, alerts appear here.</p>
                          </div>
                        ) : (
                          notifications.map(notif => (
                            <div
                              key={notif.id}
                              onClick={() => handleNotificationClick(notif)}
                              className={`p-3 rounded-xl cursor-pointer transition-colors flex items-start gap-3 my-1 ${
                                notif.read ? 'opacity-70 hover:opacity-100' : 'bg-swar-marigold/5 font-medium'
                              }`}
                            >
                              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 bg-swar-marigold/15 text-swar-marigold">
                                <Sparkles size={13} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between text-xs mb-0.5">
                                  <span className="font-bold truncate">{notif.title}</span>
                                  <span className="text-[10px] font-mono text-swar-muted ml-2 flex-shrink-0">
                                    {new Date(notif.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                  </span>
                                </div>
                                <p className="text-xs text-swar-muted leading-relaxed line-clamp-2">
                                  {notif.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="pt-2 border-t border-swar-border/50 text-center">
                        <Link
                          to="/dashboard/collaborations"
                          onClick={() => setNotificationsOpen(false)}
                          className="text-xs font-bold text-swar-marigold hover:underline inline-flex items-center gap-1"
                        >
                          <span>View All Proposals</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Avatar menu (My profile, Dashboard, My entries, Saved, Settings, Sign out) */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => {
                    setMenuOpen(!menuOpen);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-1.5 p-1 pr-2 rounded-full border border-swar-border bg-swar-card text-swar-text shadow-xs hover:border-swar-marigold transition-all cursor-pointer"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <UserAvatar user={user} sizeClass="w-7 h-7" />
                  <ChevronDown size={13} className={`text-swar-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-2 w-60 rounded-2xl shadow-xl p-2 z-50 border bg-swar-card border-swar-border text-swar-text"
                    >
                      <div className="p-3 border-b border-swar-border/50 mb-1">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <p className="font-serif font-bold text-sm text-swar-text truncate">{user.fullName}</p>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 font-mono shrink-0">
                            {computeLevel(user.xp).title}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-swar-muted flex items-center justify-between">
                          <span>@{user.username}</span>
                          <span className="text-amber-400 font-semibold">{user.xp || 0} XP</span>
                        </p>
                      </div>

                      <div className="space-y-0.5">
                        <Link
                          to={`/explore/${user.username}`}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                        >
                          <UserIcon size={14} className="text-swar-muted" />
                          <span>My profile</span>
                        </Link>

                        <Link
                          to="/studio"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                        >
                          <Music2 size={14} className="text-swar-muted" />
                          <span>Dashboard</span>
                        </Link>

                        <Link
                          to="/studio?tab=projects"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                        >
                          <Trophy size={14} className="text-swar-marigold" />
                          <span>My entries</span>
                        </Link>

                        <Link
                          to="/explore?favourites=true"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                        >
                          <Heart size={14} className="text-rose-500" />
                          <span>Saved ({savedCount})</span>
                        </Link>

                        <Link
                          to={`/explore/${user.username}#settings`}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                        >
                          <SettingsIcon size={14} className="text-swar-muted" />
                          <span>Settings</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setIsFindSaOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface text-amber-400 transition-colors text-left cursor-pointer"
                        >
                          <span className="font-serif font-black text-sm">सा</span>
                          <span>Find your Sa</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const newEnabled = soundFx.toggle();
                            setSoundEffectsEnabled(newEnabled);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface text-swar-text transition-colors text-left cursor-pointer"
                        >
                          <span className="flex items-center gap-2 text-swar-muted">
                            <Volume2 size={13} />
                            <span>Interface sounds</span>
                          </span>
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${soundEffectsEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-400'}`}>
                            {soundEffectsEnabled ? 'ON' : 'OFF'}
                          </span>
                        </button>

                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-swar-marigold/10 text-swar-marigold hover:bg-swar-marigold/20 transition-colors"
                          >
                            <ShieldCheck size={14} />
                            <span>Admin dashboard</span>
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-swar-border/50 my-1.5" />

                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut size={14} />
                        <span>Sign out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : authLoading ? (
            /* Loading skeleton while session is verifying */
            <div className="w-8 h-8 rounded-full bg-swar-card border border-swar-border animate-pulse shrink-0" />
          ) : isAdmin ? (
            /* Admin only session (not normal user) */
            <div className="flex items-center gap-2">
              <Link
                to="/admin"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-xs"
              >
                <ShieldCheck size={13} />
                <span>Admin dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            /* Signed-out right CTA: Sign in and Join */
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 text-xs font-semibold text-swar-text hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 rounded-full bg-[#F0EADF] hover:bg-[#E2DACB] text-[#171614] text-xs font-bold transition-colors active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <span>Join SWAR</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {/* Hamburger toggle button (visible below 900px) */}
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="min-[900px]:hidden p-2 rounded-xl text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
            aria-label="Toggle navigation drawer"
          >
            {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Below 900px Drawer (Full-height slide-over drawer with grouped links and controls) */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 min-[900px]:hidden"
            />

            {/* Slide-over Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 right-0 w-full max-w-sm bg-swar-bg border-l border-swar-border shadow-2xl z-50 p-6 flex flex-col justify-between overflow-y-auto min-[900px]:hidden text-swar-text"
            >
              <div className="space-y-6">
                {/* Drawer Header */}
                <div className="flex items-center justify-between pb-4 border-b border-swar-border">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-swar-accent text-slate-950 flex items-center justify-center font-devanagari font-black text-lg">
                      स्वर
                    </div>
                    <span className="font-serif font-black text-xl tracking-wider">SWAR</span>
                  </div>
                  <button
                    onClick={() => setMobileNavOpen(false)}
                    className="p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface"
                    aria-label="Close drawer"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Group 1: Core Navigation */}
                <div className="space-y-1">
                  <span className="text-[10px] font-sans text-swar-muted font-semibold px-3">
                    Navigation
                  </span>
                  <a
                    href="#discover"
                    onClick={(e) => { setMobileNavOpen(false); handleNavClick(e, 2, '/explore'); }}
                    className="block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-swar-surface transition-colors"
                  >
                    Discover
                  </a>
                  <a
                    href="#studio"
                    onClick={(e) => { setMobileNavOpen(false); handleNavClick(e, 4, '/studio'); }}
                    className="block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-swar-surface transition-colors"
                  >
                    Studio
                  </a>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileNavOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-swar-marigold hover:bg-swar-surface transition-colors"
                    >
                      Admin controls
                    </Link>
                  )}
                </div>

                {/* Group 2: The Stage Navigation */}
                <div className="space-y-1 pt-3 border-t border-swar-border/60">
                  <span className="text-[10px] font-sans text-swar-muted font-semibold px-3">
                    The Stage
                  </span>
                  <Link
                    to="/stage/challenges"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <Trophy size={16} className="text-swar-marigold" />
                    <div>
                      <p className="font-semibold text-xs">Challenges</p>
                      <p className="text-[10px] text-swar-muted font-normal">Prompt sprints with peer voting</p>
                    </div>
                  </Link>
                  <Link
                    to="/stage/leaderboard"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <BarChart3 size={16} className="text-emerald-500" />
                    <div>
                      <p className="font-semibold text-xs">Leaderboard</p>
                      <p className="text-[10px] text-swar-muted font-normal">Seasonal rankings and milestones</p>
                    </div>
                  </Link>
                  <Link
                    to="/stage/relay"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <Layers size={16} className="text-swar-brass" />
                    <div>
                      <p className="font-semibold text-xs">Relay tracks</p>
                      <p className="text-[10px] text-swar-muted font-normal">Multi-layer chain recordings</p>
                    </div>
                  </Link>
                </div>

                {/* Group 3: Practice & Tools */}
                <div className="space-y-1 pt-3 border-t border-swar-border/60">
                  <span className="text-[10px] font-sans text-swar-muted font-semibold px-3">
                    Daily Practice & Tools
                  </span>
                  <Link
                    to="/daily"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <Sparkles size={16} className="text-swar-marigold" />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-xs">Daily</p>
                        <p className="text-[10px] text-swar-muted font-normal">Quizzes and micro-challenges</p>
                      </div>
                      {hasPendingDaily && (
                        <span className="w-2 h-2 rounded-full bg-swar-marigold animate-pulse" />
                      )}
                    </div>
                  </Link>
                  <Link
                    to="/radio"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <RadioIcon size={16} className="text-amber-500" />
                    <div>
                      <p className="font-semibold text-xs">Radio</p>
                      <p className="text-[10px] text-swar-muted font-normal">Continuous stream of member tracks</p>
                    </div>
                  </Link>
                  <Link
                    to="/riyaz"
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-swar-surface transition-colors"
                  >
                    <Music2 size={16} className="text-[var(--blue)]" />
                    <div>
                      <p className="font-semibold text-xs">Riyaz room</p>
                      <p className="text-[10px] text-swar-muted font-normal">Tanpura drone and taal cycle</p>
                    </div>
                  </Link>
                </div>

                {/* Mobile Mini-Player if audio is active */}
                {(isStemPlaying || droneOn || isRadioPlaying) && (
                  <div
                    onClick={() => {
                      if (isRadioPlaying) {
                        setMobileNavOpen(false);
                        navigate('/radio');
                      }
                    }}
                    className="flex items-center justify-between p-3 rounded-xl bg-swar-card border border-swar-border cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isStemPlaying) stopStem();
                          else toggleRadioPlay();
                        }}
                        className="w-7 h-7 rounded-full bg-swar-marigold text-white flex items-center justify-center"
                      >
                        {isRadioPlaying || isStemPlaying ? (
                          <Pause size={12} fill="currentColor" />
                        ) : (
                          <Play size={12} fill="currentColor" />
                        )}
                      </button>
                      <div className="text-xs">
                        <p className="font-semibold text-swar-text truncate max-w-[170px]">
                          {isRadioPlaying && radioCurrentTrack
                            ? radioCurrentTrack.title
                            : activeTrackId || 'Lag Ja Gale (Raga Pahadi)'}
                        </p>
                        <p className="text-[10px] text-swar-muted">
                          {isRadioPlaying ? 'SWAR Radio' : 'Lata Mangeshkar • Raga Pahadi'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-end gap-0.5 h-3">
                      <span className="w-0.5 h-2 bg-swar-marigold animate-pulse" />
                      <span className="w-0.5 h-3 bg-swar-marigold animate-pulse delay-75" />
                      <span className="w-0.5 h-1.5 bg-swar-marigold animate-pulse delay-150" />
                    </div>
                  </div>
                )}
              </div>

              {/* Group 3: User Controls at the Bottom */}
              <div className="space-y-3 pt-4 border-t border-swar-border">
                {/* Sound & Theme Controls */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={toggleDrone}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      droneOn || isStemPlaying
                        ? 'bg-swar-marigold text-white border-swar-marigold'
                        : 'bg-swar-card border-swar-border text-swar-text'
                    }`}
                  >
                    {droneOn || isStemPlaying ? <Volume2 size={14} className="animate-pulse" /> : <VolumeX size={14} />}
                    <span>{droneOn ? 'Mute room' : 'Hear room'}</span>
                  </button>

                  <button
                    onClick={toggleTheme}
                    className="py-2 px-3 rounded-xl border border-swar-border bg-swar-card text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {isDark ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-swar-blue" />}
                    <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
                  </button>
                </div>

                {authLoading ? (
                  <div className="h-12 rounded-xl bg-swar-card border border-swar-border animate-pulse" />
                ) : user ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-swar-card border border-swar-border">
                      <UserAvatar user={user} sizeClass="w-9 h-9" textClass="text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{user.fullName}</p>
                        <p className="text-[10px] font-mono text-swar-muted truncate">@{user.username}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        to={`/explore/${user.username}`}
                        onClick={() => setMobileNavOpen(false)}
                        className="py-2 px-3 rounded-xl border border-swar-border bg-swar-card text-center text-xs font-semibold"
                      >
                        My Profile
                      </Link>
                      <Link
                        to="/studio"
                        onClick={() => setMobileNavOpen(false)}
                        className="py-2 px-3 rounded-xl border border-swar-border bg-swar-card text-center text-xs font-semibold"
                      >
                        Dashboard
                      </Link>
                      <Link
                        to="/studio?tab=projects"
                        onClick={() => setMobileNavOpen(false)}
                        className="py-2 px-3 rounded-xl border border-swar-border bg-swar-card text-center text-xs font-semibold text-swar-marigold"
                      >
                        My Entries
                      </Link>
                      <Link
                        to="/explore?favourites=true"
                        onClick={() => setMobileNavOpen(false)}
                        className="py-2 px-3 rounded-xl border border-swar-border bg-swar-card text-center text-xs font-semibold text-rose-500"
                      >
                        Saved ({savedCount})
                      </Link>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileNavOpen(false)}
                        className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-swar-marigold/10 border border-swar-marigold/30 text-swar-marigold text-xs font-semibold"
                      >
                        <ShieldCheck size={14} />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}

                    <button
                      onClick={() => {
                        setMobileNavOpen(false);
                        handleLogout();
                      }}
                      className="w-full mt-2 py-2.5 rounded-xl text-center text-xs font-semibold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : isAdmin ? (
                  <div className="space-y-2">
                    <Link
                      to="/admin"
                      onClick={() => setMobileNavOpen(false)}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold shadow-xs hover:bg-swar-accent-hover"
                    >
                      <ShieldCheck size={14} />
                      <span>Admin Dashboard</span>
                    </Link>
                    <button
                      onClick={() => {
                        setMobileNavOpen(false);
                        handleLogout();
                      }}
                      className="w-full py-2.5 rounded-xl text-center text-xs font-semibold text-rose-500 bg-rose-500/10"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileNavOpen(false)}
                      className="flex-1 py-2.5 rounded-xl text-center text-xs font-semibold border border-swar-border bg-swar-card text-swar-text"
                    >
                      Sign In
                    </Link>
                    <a
                      href="#join"
                      onClick={(e) => {
                        setMobileNavOpen(false);
                        handleNavClick(e, 6, '/signup');
                      }}
                      className="flex-1 py-2.5 rounded-xl text-center text-xs font-bold bg-swar-accent text-slate-950 hover:bg-swar-accent-hover"
                    >
                      Join
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Find Your Sa Modal */}
      <FindYourSaModal
        isOpen={isFindSaOpen}
        onClose={() => setIsFindSaOpen(false)}
      />

      {/* Listening Party Modal */}
      <ListeningPartyModal
        isOpen={isListeningPartyOpen}
        onClose={() => setIsListeningPartyOpen(false)}
      />
    </header>
  );
};
