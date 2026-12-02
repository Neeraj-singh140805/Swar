import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sliders, 
  Inbox, 
  Send, 
  FolderGit2, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Music, 
  UploadCloud, 
  Sparkles, 
  Play, 
  Pause, 
  FileCheck, 
  ExternalLink, 
  MessageSquare, 
  ArrowRight,
  Filter,
  Layers,
  X,
  Compass,
  RefreshCw,
  HeartHandshake,
  User as UserIcon,
  Mic
} from 'lucide-react';
import { StudioTimeline } from './StudioTimeline';
import { api, tokenStorage } from '../../lib/api';
import { CollaborationRequest, CollabMatch } from '../../../../shared/types';
import { stageService } from '../stage/stageService';
import { Entry } from '../stage/types';
import { ProposalModal } from '../../components/modals/ProposalModal';
import { FindYourSoundModal } from '../../components/modals/FindYourSoundModal';
import { CollabRoomModal } from './CollabRoomModal';
import { RecordATakeModal } from '../../components/audio/RecordATakeModal';
import { FeedbackSwapPage } from '../engagement/FeedbackSwapPage';
import confetti from 'canvas-confetti';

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

type StudioTab = 'timeline' | 'matches' | 'received' | 'sent' | 'projects' | 'feedback';
type StatusFilter = 'ALL' | 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';

export const StudioPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = tokenStorage.getUser();

  // Tab state
  const tabParam = searchParams.get('tab');
  const initialTab: StudioTab = 
    tabParam === 'matches' || tabParam === 'matcher' ? 'matches' :
    tabParam === 'received' || tabParam === 'invitations' ? 'received' :
    tabParam === 'sent' || tabParam === 'proposals' ? 'sent' :
    tabParam === 'projects' || tabParam === 'entries' ? 'projects' :
    tabParam === 'feedback' || tabParam === 'feedback-swap' ? 'feedback' : 'timeline';

  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Weekly Collab Matcher state
  const [matches, setMatches] = useState<CollabMatch[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [proposalMatch, setProposalMatch] = useState<CollabMatch | null>(null);
  const [isProposalOpen, setIsProposalOpen] = useState(false);
  const [isSoundModalOpen, setIsSoundModalOpen] = useState(() => searchParams.get('onboarding') === 'true');

  // Collab Room workspace modal state
  const [selectedCollabRoomId, setSelectedCollabRoomId] = useState<string | null>(null);
  const [isCollabRoomOpen, setIsCollabRoomOpen] = useState(false);
  const [isRecordTakeOpen, setIsRecordTakeOpen] = useState(false);

  // Collaboration requests state
  const [requests, setRequests] = useState<{ sent: CollaborationRequest[]; received: CollaborationRequest[] }>({
    sent: [],
    received: []
  });
  const [myEntries, setMyEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Response dialog state
  const [respondingTo, setRespondingTo] = useState<{ id: string; status: 'ACCEPTED' | 'DECLINED' } | null>(null);
  const [responseNote, setResponseNote] = useState('');

  // Synchronize URL tab parameter
  const switchTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const fetchCollabData = async () => {
    if (!tokenStorage.get()) return;
    setLoading(true);
    try {
      const res = await api.getCollaborationRequests();
      if (res) {
        setRequests(res as any);
      }
      const entries = await stageService.getMyEntries();
      setMyEntries(entries || []);
      const matchesData = await api.getCollabMatches().catch(() => []);
      setMatches(matchesData);
    } catch (err) {
      console.error('Failed to load collaboration studio data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCollabData();
    }
  }, [user]);

  const handleFindMatchesNow = async () => {
    if (!user) return;
    setLoadingMatches(true);
    try {
      const res = await api.refreshCollabMatches();
      setMatches(res);
      confetti({ particleCount: 65, spread: 60, origin: { y: 0.6 } });
      setStatusMessage({
        type: 'success',
        text: `Refreshed ${res.length} weekly creator pairings!`
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to refresh matches.' });
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleStartCollab = (match: CollabMatch) => {
    setProposalMatch(match);
    setIsProposalOpen(true);
  };

  const handleRespond = async () => {
    if (!respondingTo) return;
    setActionLoading(respondingTo.id);
    try {
      const res = await api.respondToCollaboration(respondingTo.id, respondingTo.status, responseNote);
      if (res) {
        if (respondingTo.status === 'ACCEPTED') {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
        }
        setStatusMessage({
          type: 'success',
          text: `Proposal ${respondingTo.status.toLowerCase()} successfully.`
        });
        setRespondingTo(null);
        setResponseNote('');
        fetchCollabData();
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Network error occurred.' });
    } finally {
      setActionLoading(null);
    }
  };

  const filterList = (list: CollaborationRequest[]) => {
    if (statusFilter === 'ALL') return list;
    return list.filter((r) => r.status === statusFilter);
  };

  const pendingReceivedCount = requests.received.filter((r) => r.status === 'PENDING').length;
  const acceptedProjects = [
    ...requests.received.filter((r) => r.status === 'ACCEPTED'),
    ...requests.sent.filter((r) => r.status === 'ACCEPTED')
  ];

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-swar-border">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-surface border border-swar-border text-swar-brass text-xs font-sans font-semibold mb-3">
              <Sliders size={13} />
              <span>Creator Workspace</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-swar-text tracking-tight">
              Collaboration Studio
            </h1>
            <p className="text-xs sm:text-sm text-swar-muted font-sans mt-2 max-w-xl">
              Multi-track audio timeline, stems exchange, project invitations, and active co-creation spaces.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsRecordTakeOpen(true)}
              className="px-4 py-2.5 rounded-full bg-swar-burgundy/20 hover:bg-swar-burgundy/35 text-swar-text border border-swar-burgundy/50 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Mic size={14} className="text-swar-brass" />
              <span>Record a Take</span>
            </button>

            {!user && (
              <div className="p-4 rounded-xl bg-swar-card border border-swar-border flex items-center gap-3">
                <span className="text-xs text-swar-muted">Collaborating with artists?</span>
                <Link
                  to="/login"
                  className="btn-primary px-4 py-2 rounded-full text-xs font-bold"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Status Notification Toast */}
        {statusMessage && (
          <div className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
          }`}>
            <span>{statusMessage.text}</span>
            <button onClick={() => setStatusMessage(null)} className="p-1 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Studio Navigation Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-swar-border pb-4">
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-swar-surface border border-swar-border overflow-x-auto">
            <button
              onClick={() => switchTab('timeline')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'timeline'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <Sliders size={14} />
              <span>Timeline (DAW)</span>
            </button>

            <button
              onClick={() => switchTab('matches')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer relative ${
                activeTab === 'matches'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <Sparkles size={14} className={activeTab === 'matches' ? '' : 'text-swar-brass'} />
              <span>Weekly Matches</span>
              {matches.length > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  activeTab === 'matches' ? 'bg-[#171614]/15' : 'bg-swar-brass/15 text-swar-brass border border-swar-brass/30'
                }`}>
                  {matches.length}
                </span>
              )}
            </button>

            <button
              onClick={() => switchTab('received')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer relative ${
                activeTab === 'received'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <Inbox size={14} />
              <span>Invitations received</span>
              {pendingReceivedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-swar-burgundy text-[#F0EADF]">
                  {pendingReceivedCount}
                </span>
              )}
            </button>

            <button
              onClick={() => switchTab('sent')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'sent'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <Send size={14} />
              <span>Proposals sent</span>
              {requests.sent.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono text-swar-muted bg-swar-surface-2">
                  {requests.sent.length}
                </span>
              )}
            </button>

            <button
              onClick={() => switchTab('projects')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'projects'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <FolderGit2 size={14} />
              <span>My projects</span>
              {(acceptedProjects.length > 0 || myEntries.length > 0) && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono text-swar-muted bg-swar-surface-2">
                  {acceptedProjects.length + myEntries.length}
                </span>
              )}
            </button>

            <button
              onClick={() => switchTab('feedback')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'feedback'
                  ? 'btn-primary font-bold'
                  : 'text-swar-muted hover:text-swar-text hover:bg-swar-surface-2'
              }`}
            >
              <MessageSquare size={14} />
              <span>Feedback swap</span>
            </button>
          </div>

          {/* Status filter for proposals tabs */}
          {(activeTab === 'received' || activeTab === 'sent') && (
            <div className="flex items-center gap-2">
              <Filter size={13} className="text-swar-muted" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-brass cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="DECLINED">Declined</option>
                <option value="EXPIRED">Expired</option>
              </select>
            </div>
          )}
        </div>

        {/* TAB CONTENT */}

        {/* TAB 1: TIMELINE (DAW) */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-swar-card border border-swar-border p-4 sm:p-6 shadow-studio-md">
              <StudioTimeline />
            </div>
          </div>
        )}

        {/* TAB 2: WEEKLY COLLAB MATCHES */}
        {activeTab === 'matches' && (
          <div className="space-y-6">
            {/* Matcher Header Bar */}
            <div className="rounded-2xl bg-swar-card border border-swar-border p-5 sm:p-6 shadow-studio-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-swar-brass/10 border border-swar-brass/25 text-swar-brass text-xs font-sans font-semibold">
                  <Sparkles size={13} />
                  <span>Weekly Collab Matcher</span>
                </div>
                <h2 className="font-serif font-bold text-xl sm:text-2xl text-swar-text">
                  Curated Creator Pairings
                </h2>
                <p className="text-xs text-swar-muted font-sans max-w-xl">
                  Matched by complementary musical roles, shared ragas and genres, and current project vision.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSoundModalOpen(true)}
                  className="px-4 py-2 rounded-xl border border-swar-border hover:border-swar-brass/50 text-xs font-semibold text-swar-text transition-all flex items-center gap-1.5 cursor-pointer bg-swar-surface"
                >
                  <Compass size={14} className="text-swar-brass" />
                  <span>Edit Sound Profile</span>
                </button>

                <button
                  type="button"
                  onClick={handleFindMatchesNow}
                  disabled={loadingMatches}
                  className="btn-primary px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} className={loadingMatches ? 'animate-spin' : ''} />
                  <span>{loadingMatches ? 'Analyzing Synergy...' : 'Find Matches Now'}</span>
                </button>
              </div>
            </div>

            {/* Content Display */}
            {!user ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-4 max-w-md mx-auto shadow-studio-md">
                <Sparkles size={40} className="mx-auto text-swar-brass opacity-80" />
                <h3 className="font-serif text-xl font-bold text-swar-text">Sign in to unlock weekly pairings</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  SWAR's Weekly Collab Matcher pairs you with verified musicians who need your exact skills and share your musical wavelength.
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <Link to="/login" className="btn-primary px-5 py-2.5 rounded-full text-xs font-bold">
                    Sign In
                  </Link>
                  <Link to="/signup" className="px-5 py-2.5 rounded-full border border-swar-border text-xs font-semibold hover:border-swar-brass/50">
                    Join SWAR
                  </Link>
                </div>
              </div>
            ) : matches.length === 0 ? (
              <div className="py-16 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-4 max-w-md mx-auto shadow-studio-md">
                <Compass size={36} className="mx-auto text-swar-brass" />
                <h3 className="font-serif text-lg font-bold text-swar-text">Set your sound profile</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Tell us your disciplines, favourite genres, and what you're seeking right now to generate your weekly collaborative recommendations.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setIsSoundModalOpen(true)}
                    className="btn-primary px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                  >
                    Find Your Sound (3 Steps)
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {matches.map((match) => (
                  <div
                    key={match.id}
                    className="rounded-2xl bg-swar-card border border-swar-border p-5 space-y-4 shadow-studio-sm hover:border-swar-brass/50 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3.5">
                      {/* Top Row: Match Score Chip & City */}
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-swar-brass/15 border border-swar-brass/30 text-swar-brass text-xs font-mono font-bold">
                          <Sparkles size={12} />
                          <span>{match.matchScore}% Synergy</span>
                        </div>

                        {match.profile.city && (
                          <span className="text-[11px] font-mono text-swar-muted">
                            {match.profile.city}
                          </span>
                        )}
                      </div>

                      {/* Artist Avatar & Identity */}
                      <div className="flex items-center gap-3">
                        {match.profile.avatarUrl ? (
                          <img
                            src={match.profile.avatarUrl}
                            alt={match.profile.fullName}
                            className="w-12 h-12 rounded-xl object-cover border border-swar-border shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-swar-surface-2 border border-swar-border flex items-center justify-center font-serif font-bold text-base text-swar-brass shrink-0">
                            {getInitials(match.profile.fullName, match.profile.username)}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/explore/${match.profile.username}`}
                            className="font-serif font-bold text-sm text-swar-text hover:text-swar-brass truncate block transition-colors"
                          >
                            {match.profile.fullName}
                          </Link>
                          <p className="text-xs font-sans text-swar-brass truncate">
                            {match.profile.primaryProfession}
                          </p>
                          <p className="text-[10px] font-mono text-swar-muted truncate">
                            @{match.profile.username}
                          </p>
                        </div>
                      </div>

                      {/* Looking For Highlight */}
                      {match.profile.lookingFor && (
                        <div className="p-2.5 rounded-xl bg-swar-surface border border-swar-border text-xs">
                          <span className="text-[10px] font-mono text-swar-muted block uppercase tracking-wider font-semibold">
                            Seeking right now:
                          </span>
                          <p className="text-swar-text/90 italic font-sans mt-0.5 text-[11px]">
                            "{match.profile.lookingFor}"
                          </p>
                        </div>
                      )}

                      {/* Match Reasons */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted font-bold block">
                          Why you match:
                        </span>
                        <div className="space-y-1">
                          {match.matchReasons.map((reason, rIdx) => (
                            <div key={rIdx} className="flex items-start gap-1.5 text-xs text-swar-text/90">
                              <CheckCircle2 size={13} className="text-swar-brass shrink-0 mt-0.5" />
                              <span className="leading-snug text-[11px] font-sans">{reason}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Shared Genres */}
                      {match.sharedGenres.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {match.sharedGenres.map((g) => (
                            <span key={g} className="px-2 py-0.5 rounded-md bg-swar-burgundy/15 border border-swar-burgundy/35 text-swar-text text-[10px] font-semibold">
                              {g}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="pt-3 border-t border-swar-border flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartCollab(match)}
                        className="btn-primary flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Send size={13} />
                        <span>Start Collab</span>
                      </button>

                      <Link
                        to={`/explore/${match.profile.username}`}
                        className="px-3 py-2.5 rounded-xl border border-swar-border hover:border-swar-brass/50 text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors"
                        title="View profile and stems"
                      >
                        <UserIcon size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: INVITATIONS RECEIVED */}
        {activeTab === 'received' && (
          <div>
            {!user ? (
              <div className="py-20 text-center rounded-3xl bg-swar-card border border-swar-border p-8 space-y-4 max-w-md mx-auto">
                <Inbox size={40} className="mx-auto text-swar-marigold opacity-80" />
                <h3 className="font-serif text-xl font-bold">Sign in to view invitations</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Join SWAR to receive structured co-writing proposals, audition stems, and start projects with musicians across India.
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <Link to="/login" className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover">
                    Sign In
                  </Link>
                  <Link to="/signup" className="px-5 py-2.5 rounded-full border border-swar-border text-xs font-semibold hover:bg-swar-surface">
                    Join SWAR
                  </Link>
                </div>
              </div>
            ) : filterList(requests.received).length === 0 ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-3 max-w-md mx-auto">
                <Inbox size={36} className="mx-auto text-swar-muted opacity-50" />
                <h3 className="font-serif text-lg font-bold text-swar-text">No received invitations</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  When other musicians want to collaborate on a track with your skills, their structured proposals will appear here.
                </p>
                <div className="pt-2">
                  <Link to="/explore" className="btn-primary inline-block px-5 py-2 rounded-full text-xs font-bold">
                    Discover Musicians to Connect
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterList(requests.received).map((req) => (
                  <div key={req.id} className="rounded-2xl bg-swar-card border border-swar-border p-5 space-y-4 shadow-studio-sm hover:border-swar-brass/50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={(req as any).senderAvatar || req.sender?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(req.senderName || req.sender?.fullName || 'Musician')}`}
                          alt={req.senderName || req.sender?.fullName || 'Musician'}
                          className="w-10 h-10 rounded-full object-cover border border-swar-border"
                        />
                        <div>
                          <p className="font-serif font-bold text-sm text-swar-text">{req.senderName || req.sender?.fullName || 'Musician'}</p>
                          <p className="text-[11px] font-mono text-swar-muted">Role: {req.roleRequested}</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        req.status === 'PENDING' ? 'bg-swar-brass/15 text-swar-brass border border-swar-brass/30' :
                        req.status === 'ACCEPTED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                        'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}>
                        {req.status}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs font-sans">
                      <h4 className="font-bold text-swar-text">{req.projectTitle}</h4>
                      <p className="text-swar-muted leading-relaxed line-clamp-3">{req.projectConcept}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-swar-border text-[11px] font-mono text-swar-muted">
                      <span>Genre: {req.targetGenre}</span>
                      <span>•</span>
                      <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="flex items-center gap-2 pt-2">
                        <button
                          onClick={() => setRespondingTo({ id: req.id, status: 'ACCEPTED' })}
                          className="btn-primary flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => setRespondingTo({ id: req.id, status: 'DECLINED' })}
                          className="flex-1 py-2 rounded-xl border border-swar-border text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {req.status === 'ACCEPTED' && (
                      <div className="pt-2">
                        <button
                          onClick={() => {
                            setSelectedCollabRoomId(req.id);
                            setIsCollabRoomOpen(true);
                          }}
                          className="btn-primary w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          <span>Enter Collab Room</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROPOSALS SENT */}
        {activeTab === 'sent' && (
          <div>
            {!user ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-4 max-w-md mx-auto shadow-studio-md">
                <Send size={40} className="mx-auto text-swar-brass opacity-80" />
                <h3 className="font-serif text-xl font-bold text-swar-text">Sign in to track sent proposals</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Send structured collaboration proposals with audio stems and clear splits from any artist profile.
                </p>
                <div className="pt-2">
                  <Link to="/login" className="btn-primary inline-block px-5 py-2.5 rounded-full text-xs font-bold">
                    Sign In
                  </Link>
                </div>
              </div>
            ) : filterList(requests.sent).length === 0 ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-3 max-w-md mx-auto shadow-studio-md">
                <Send size={36} className="mx-auto text-swar-muted opacity-50" />
                <h3 className="font-serif text-lg font-bold text-swar-text">No proposals sent yet</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Explore artists on SWAR, find a singer, producer, or lyricist, and propose a collaboration instead of sending cold DMs.
                </p>
                <div className="pt-2">
                  <Link to="/explore" className="btn-primary inline-block px-5 py-2 rounded-full text-xs font-bold">
                    Browse Musician Profiles
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterList(requests.sent).map((req) => (
                  <div key={req.id} className="rounded-2xl bg-swar-card border border-swar-border p-5 space-y-4 shadow-studio-sm hover:border-swar-brass/50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif font-bold text-sm text-swar-text">{req.projectTitle}</p>
                        <p className="text-[11px] font-mono text-swar-muted">Sent to: {req.recipientName || req.recipient?.fullName || 'Artist'}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        req.status === 'PENDING' ? 'bg-swar-brass/15 text-swar-brass border border-swar-brass/30' :
                        req.status === 'ACCEPTED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                        'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}>
                        {req.status}
                      </span>
                    </div>

                    <p className="text-xs text-swar-muted leading-relaxed line-clamp-3">{req.projectConcept}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-swar-border text-[11px] font-mono text-swar-muted">
                      <span>Requested: {req.roleRequested}</span>
                      <span>•</span>
                      <span>Genre: {req.targetGenre}</span>
                    </div>

                    {req.status === 'ACCEPTED' && (
                      <div className="pt-2">
                        <button
                          onClick={() => {
                            setSelectedCollabRoomId(req.id);
                            setIsCollabRoomOpen(true);
                          }}
                          className="btn-primary w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          <span>Enter Collab Room</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MY PROJECTS */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            {!user ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-4 max-w-md mx-auto shadow-studio-md">
                <FolderGit2 size={40} className="mx-auto text-swar-brass opacity-80" />
                <h3 className="font-serif text-xl font-bold text-swar-text">Sign in to view projects</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Your accepted collaborations, stem bundles, and stage challenge submissions will be organized here.
                </p>
                <div className="pt-2">
                  <Link to="/login" className="btn-primary inline-block px-5 py-2.5 rounded-full text-xs font-bold">
                    Sign In
                  </Link>
                </div>
              </div>
            ) : acceptedProjects.length === 0 && myEntries.length === 0 ? (
              <div className="py-20 text-center rounded-2xl bg-swar-card border border-swar-border p-8 space-y-3 max-w-md mx-auto shadow-studio-md">
                <FolderGit2 size={36} className="mx-auto text-swar-muted opacity-50" />
                <h3 className="font-serif text-lg font-bold text-swar-text">No active projects yet</h3>
                <p className="text-xs text-swar-muted font-sans leading-relaxed">
                  Once a collaboration proposal is accepted or you enter a sound challenge on The Stage, your active master projects will appear here.
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button onClick={() => switchTab('timeline')} className="btn-primary px-5 py-2 rounded-full text-xs font-bold cursor-pointer">
                    Open Timeline (DAW)
                  </button>
                  <Link to="/stage/challenges" className="px-5 py-2 rounded-full border border-swar-border text-xs font-semibold hover:border-swar-brass/50">
                    Join a Challenge
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Accepted Collaborations */}
                {acceptedProjects.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-bold text-swar-text">Active Mutual Collaborations</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {acceptedProjects.map((p) => (
                        <div key={p.id} className="p-5 rounded-2xl bg-swar-card border border-swar-border space-y-3 shadow-studio-sm hover:border-swar-brass/50 transition-colors">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-swar-text">{p.projectTitle}</h4>
                            <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              In Production
                            </span>
                          </div>
                          <p className="text-xs text-swar-muted line-clamp-2">{p.projectConcept}</p>
                          <div className="pt-3 border-t border-swar-border flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                            <span className="text-[11px] font-mono text-swar-muted">Role: {p.roleRequested}</span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedCollabRoomId(p.id);
                                  setIsCollabRoomOpen(true);
                                }}
                                className="btn-primary px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                <span>Enter Collab Room</span>
                              </button>
                              <button
                                onClick={() => switchTab('timeline')}
                                className="text-xs text-swar-muted hover:text-swar-text hover:underline flex items-center gap-1 cursor-pointer px-1 py-1"
                              >
                                <span>DAW</span>
                                <ArrowRight size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Challenge Submissions */}
                {myEntries.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-bold text-swar-text">Stage Challenge Entries</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {myEntries.map((e) => (
                        <div key={e.id} className="p-5 rounded-2xl bg-swar-card border border-swar-border space-y-3 shadow-studio-sm hover:border-swar-brass/50 transition-colors">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-swar-text">{e.title}</h4>
                            <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold bg-swar-brass/15 border border-swar-brass/30 text-swar-brass">
                              {e.votesCount} votes
                            </span>
                          </div>
                          <p className="text-xs text-swar-muted">{e.description}</p>
                          <div className="pt-2 border-t border-swar-border flex items-center justify-between text-xs">
                            <span className="text-[11px] font-mono text-swar-muted">{e.challengeTitle}</span>
                            <Link
                              to={`/stage/challenges/${e.challengeId}`}
                              className="text-xs text-swar-brass hover:underline flex items-center gap-1"
                            >
                              <span>View Challenge</span>
                              <ArrowRight size={12} />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: FEEDBACK SWAP */}
        {activeTab === 'feedback' && (
          <div className="pt-2">
            <FeedbackSwapPage isEmbedded />
          </div>
        )}

      </div>

      {/* RESPONSE NOTE MODAL */}
      {respondingTo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-swar-card border border-swar-border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-studio-lg">
            <h3 className="font-serif text-lg font-bold text-swar-text">
              {respondingTo.status === 'ACCEPTED' ? 'Accept Collaboration' : 'Decline Proposal'}
            </h3>
            <p className="text-xs text-swar-muted font-sans leading-relaxed">
              {respondingTo.status === 'ACCEPTED'
                ? 'Add an optional welcome note to kickstart the project with your creative direction.'
                : 'Share polite feedback so the musician knows why this project is not a fit right now.'}
            </p>

            <textarea
              rows={3}
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
              placeholder="Leave a message..."
              className="w-full p-3 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-text focus:outline-none focus:border-swar-brass"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setRespondingTo(null)}
                className="px-4 py-2 rounded-full border border-swar-border text-xs text-swar-text hover:bg-swar-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRespond}
                disabled={actionLoading !== null}
                className={`px-5 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                  respondingTo.status === 'ACCEPTED' ? 'btn-primary' : 'bg-swar-burgundy text-[#F0EADF] hover:opacity-90'
                }`}
              >
                {actionLoading ? 'Updating...' : `Confirm ${respondingTo.status === 'ACCEPTED' ? 'Accept' : 'Decline'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-filled Proposal Modal for Matched Pairings */}
      {proposalMatch && (
        <ProposalModal
          recipient={proposalMatch.profile}
          isOpen={isProposalOpen}
          onClose={() => {
            setIsProposalOpen(false);
            setProposalMatch(null);
          }}
          onSuccess={() => {
            fetchCollabData();
            setStatusMessage({
              type: 'success',
              text: `Proposal sent to ${proposalMatch.profile.fullName}!`
            });
          }}
          initialTitle={proposalMatch.suggestedProposal.projectTitle}
          initialConcept={proposalMatch.suggestedProposal.projectConcept}
          initialGenre={proposalMatch.suggestedProposal.targetGenre}
          initialRole={proposalMatch.suggestedProposal.roleRequested}
        />
      )}

      {/* Find Your Sound 3-Step Onboarding Modal */}
      <FindYourSoundModal
        isOpen={isSoundModalOpen}
        onClose={() => setIsSoundModalOpen(false)}
        onSuccess={() => {
          fetchCollabData();
          handleFindMatchesNow();
        }}
      />

      {/* Shared Collab Room Workspace Modal */}
      <CollabRoomModal
        requestId={selectedCollabRoomId}
        isOpen={isCollabRoomOpen}
        onClose={() => {
          setIsCollabRoomOpen(false);
          setSelectedCollabRoomId(null);
        }}
        onProjectUpdated={() => fetchCollabData()}
      />

      {/* Record a Take Modal */}
      <RecordATakeModal
        isOpen={isRecordTakeOpen}
        onClose={() => setIsRecordTakeOpen(false)}
        targetContext="studio"
        targetProjectId={selectedCollabRoomId || undefined}
      />
    </div>
  );
};
