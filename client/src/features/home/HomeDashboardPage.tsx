import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Flame, 
  Clock, 
  ArrowRight, 
  Play, 
  Pause, 
  Plus, 
  Mic, 
  Briefcase, 
  Layers, 
  Sliders, 
  Music2, 
  CheckCircle2, 
  UserCheck, 
  Heart, 
  Inbox, 
  Send,
  ExternalLink,
  Info
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, tokenStorage } from '../../lib/api';
import { stageService } from '../stage/stageService';
import { Challenge } from '../stage/types';
import { CollaborationRequest, MusicianProfile } from '../../../../shared/types';
import { calculateCompatibility } from '../../lib/compatibility';
import { CollabRoomModal } from '../studio/CollabRoomModal';
import { RecordATakeModal } from '../../components/audio/RecordATakeModal';

export const HomeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [liveChallenge, setLiveChallenge] = useState<Challenge | null>(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 28, seconds: 45 });
  const [activeProject, setActiveProject] = useState<CollaborationRequest | null>(null);
  const [invitationsCount, setInvitationsCount] = useState(0);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [proposalsCount, setProposalsCount] = useState(0);
  const [suggestedArtists, setSuggestedArtists] = useState<{ artist: MusicianProfile; match: ReturnType<typeof calculateCompatibility> }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollabId, setSelectedCollabId] = useState<string | null>(null);

  // Daily streak count (calculated from user activity / default 1)
  const streakDays = (user as any)?.streakDays || 3;

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      setLoading(true);
      try {
        // 1. Fetch live challenge for countdown
        const chalRes = await stageService.getChallenges({ status: 'LIVE' as any }).catch(() => ({ challenges: [] }));
        if (chalRes && chalRes.challenges && chalRes.challenges.length > 0) {
          setLiveChallenge(chalRes.challenges[0]);
        }

        // 2. Fetch user's active collaboration projects & proposals
        const collabRes = await api.getCollabRequests().catch(() => ({ sent: [], received: [] }));
        const received = collabRes.received || [];
        const sent = collabRes.sent || [];
        
        setInvitationsCount(received.filter((r) => r.status === 'PENDING').length);
        setProposalsCount(sent.filter((r) => r.status === 'PENDING').length);

        // Find most recent active accepted project to continue
        const active = [...received, ...sent].find((r) => r.status === 'ACCEPTED') || null;
        if (isMounted) setActiveProject(active);

        // 3. Fetch musicians and calculate real compatibility
        const musiciansRes = await api.getMusicians().catch(() => ({ profiles: [] }));
        const currentUserId = user?.id;
        const otherMusicians = (musiciansRes.profiles || []).filter(
          (m: MusicianProfile) => m.userId !== currentUserId && m.id !== profile?.id
        );

        const scored = otherMusicians.map((m: MusicianProfile) => ({
          artist: m,
          match: calculateCompatibility(profile || null, m)
        })).sort((a: any, b: any) => b.match.score - a.match.score).slice(0, 3);

        if (isMounted) setSuggestedArtists(scored);
      } catch (err) {
        console.warn('Dashboard data fetch warning:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDashboardData();
    return () => { isMounted = false; };
  }, [user, profile]);

  // Challenge countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 24, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative z-10 min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 selection:bg-[var(--accent)] selection:text-black transition-colors duration-300">
      
      {/* Top Welcome Bar */}
      <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-10 pb-8 px-5 sm:px-8 lg:px-10">
        <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 text-left">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                <Sparkles size={13} />
                Welcome Back, {user?.fullName?.split(' ')[0] || user?.username || 'Artist'}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--text)]">
              Your Sound Studio
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--muted)] max-w-xl">
              Collaborate on stems, exchange constructive feedback, and release master tracks to the collective.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => navigate('/studio?tab=projects')}
              className="btn-primary px-4 py-2.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>Start a Project</span>
            </button>
            <button
              onClick={() => setIsRecordModalOpen(true)}
              className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Mic size={14} className="text-[var(--accent)]" />
              <span>Record a Take</span>
            </button>
            <button
              onClick={() => navigate('/explore?tab=opportunities')}
              className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Briefcase size={14} className="text-[var(--blue)]" />
              <span>Post Opportunity</span>
            </button>
          </div>
        </div>
      </div>

      <div className="w-full px-5 sm:px-8 lg:px-10 mt-8 space-y-8 text-left">
        
        {/* ROW 1: Streak & Daily Challenge Countdown */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Practice Streak Card (4 cols) */}
          <div className="md:col-span-4 bg-swar-surface border border-swar-border rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-swar-muted">
                Daily Riyaz Streak
              </span>
              <div className="w-8 h-8 rounded-full bg-swar-surface-2 border border-swar-border text-swar-brass flex items-center justify-center">
                <Flame size={16} />
              </div>
            </div>

            <div className="my-4">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-5xl font-bold text-swar-brass">{streakDays}</span>
                <span className="text-sm font-semibold text-swar-muted">Days Active</span>
              </div>
              <p className="text-xs text-swar-muted mt-1.5 leading-relaxed">
                Consistency builds master musicianship. Practice in the Riyaz Room or complete today's quiz to keep your fire lit.
              </p>
            </div>

            <Link
              to="/daily"
              className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-swar-surface-2 hover:border-swar-brass text-xs font-semibold text-swar-text border border-swar-border transition-colors group"
            >
              <span>Play Today's Micro-Quiz</span>
              <ArrowRight size={13} className="text-swar-brass group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Live Stage Challenge Card (8 cols) */}
          <div className="md:col-span-8 bg-swar-surface border border-swar-border rounded-2xl p-6 sm:p-8 relative overflow-hidden flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-swar-border">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-swar-brass" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-swar-brass">
                  Live Stage Challenge
                </span>
              </div>

              {/* Countdown Digits */}
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-swar-muted">Submission Closes:</span>
                <div className="flex items-center gap-1 text-swar-text font-bold bg-swar-bg px-2.5 py-1 rounded-lg border border-swar-border">
                  <Clock size={12} className="text-swar-brass" />
                  <span>
                    {String(timeLeft.hours).padStart(2, '0')}:
                    {String(timeLeft.minutes).padStart(2, '0')}:
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>

            <div className="my-4">
              <h3 className="font-serif text-2xl font-bold text-swar-text">
                {liveChallenge?.title || 'Monsoon Raag Reinterpretation Challenge'}
              </h3>
              <p className="text-xs sm:text-sm text-swar-muted mt-1 max-w-xl leading-relaxed">
                {liveChallenge?.brief || liveChallenge?.tagline || 'Take classical alankars and reconstruct them over modern beats. Submit your take for peer evaluation.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={liveChallenge ? `/stage/challenges/${liveChallenge.id}` : '/stage/challenges'}
                className="btn-primary px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5"
              >
                <span>Enter Challenge</span>
                <ArrowRight size={13} />
              </Link>
              <Link
                to="/stage/challenges"
                className="btn-secondary px-4 py-2.5 rounded-full text-xs font-semibold"
              >
                View Stem Pack
              </Link>
            </div>
          </div>

        </div>

        {/* ROW 2: Continue Your Project & Pending Collab Action Inbox */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Continue Your Project (7 cols) */}
          <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-7 shadow-sm space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Sliders size={16} className="text-[var(--accent)]" />
                  <h3 className="font-serif text-lg font-medium text-[var(--text)]">Continue Your Project</h3>
                </div>
                <Link to="/studio?tab=projects" className="text-xs font-semibold text-[var(--accent)] hover:underline flex items-center gap-1">
                  <span>All Projects</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {activeProject ? (
                <div className="mt-4 p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--blue)]/15 text-[var(--ice)] border border-[var(--blue)]/30">
                        {activeProject.targetGenre || 'Classical Fusion'}
                      </span>
                      <h4 className="font-serif text-xl font-bold text-[var(--text)] mt-1.5">
                        {activeProject.projectTitle}
                      </h4>
                      <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2">
                        {activeProject.projectConcept}
                      </p>
                    </div>

                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      In Progress
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--muted)] font-mono pt-3 border-t border-[var(--border)]">
                    <span>Partner: {activeProject.senderId === user?.id ? activeProject.recipient.fullName : activeProject.sender.fullName}</span>
                    <span>{activeProject.stems?.length || 1} Stems • {activeProject.timecodeComments?.length || 0} Notes</span>
                  </div>

                  <button
                    onClick={() => setSelectedCollabId(activeProject.id)}
                    className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Play size={13} className="fill-current" />
                    <span>Open in Multitrack Studio</span>
                  </button>
                </div>
              ) : (
                <div className="py-8 text-left rounded-2xl bg-[var(--surface-2)]/60 border border-dashed border-[var(--border)] p-6 mt-4 space-y-3">
                  <Layers size={32} className="text-[var(--muted)] opacity-50" />
                  <h4 className="font-serif text-base font-semibold text-[var(--text)]">No active studio project yet</h4>
                  <p className="text-xs text-[var(--muted)] max-w-md">
                    Start a relay chain or send a proposal to another musician to open a collaborative multitrack workspace.
                  </p>
                  <div className="pt-2 flex flex-wrap justify-start gap-3">
                    <Link
                      to="/stage/relay"
                      className="px-4 py-2 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all"
                    >
                      Start a Relay Track
                    </Link>
                    <Link
                      to="/explore"
                      className="px-4 py-2 rounded-xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] text-xs font-semibold hover:border-[var(--accent)] transition-all"
                    >
                      Find Partner
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Inbox & Waiting Proposals (5 cols) */}
          <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-7 shadow-sm space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Inbox size={16} className="text-[var(--accent)]" />
                  <h3 className="font-serif text-lg font-medium text-[var(--text)]">Collaboration Inbox</h3>
                </div>
                <span className="text-xs font-mono text-[var(--muted)]">
                  {invitationsCount + proposalsCount} Waiting
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {/* Invitations Waiting */}
                <Link
                  to="/studio?tab=received"
                  className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center font-bold">
                      <Inbox size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                        Invitations Waiting
                      </h4>
                      <p className="text-[11px] text-[var(--muted)]">Proposals received from artists</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold ${
                    invitationsCount > 0 ? 'bg-[var(--accent)] text-slate-950' : 'bg-[var(--bg)] text-[var(--muted)]'
                  }`}>
                    {invitationsCount}
                  </span>
                </Link>

                {/* Sent Proposals */}
                <Link
                  to="/studio?tab=sent"
                  className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--blue)] transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--blue)]/15 text-[var(--ice)] flex items-center justify-center font-bold">
                      <Send size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[var(--text)] group-hover:text-[var(--blue)] transition-colors">
                        Proposals You Sent
                      </h4>
                      <p className="text-[11px] text-[var(--muted)]">Awaiting collaborator response</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-[var(--bg)] text-[var(--muted)]">
                    {proposalsCount}
                  </span>
                </Link>

                {/* Feedback Swap Tab */}
                <Link
                  to="/studio?tab=feedback"
                  className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-amber-400 transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[var(--text)] group-hover:text-amber-400 transition-colors">
                        Feedback Swap
                      </h4>
                      <p className="text-[11px] text-[var(--muted)]">Review tracks to earn +35 XP</p>
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-[var(--muted)] group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>

        </div>

        {/* ROW 3: Weekly Collab Matches with Real Compatibility Score & Hover Explanation */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[var(--accent)]" />
                <h3 className="font-serif text-xl font-medium text-[var(--text)]">Weekly Collab Suggestions</h3>
              </div>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Matched based on shared ragas/genres, complementary instruments, and overlapping availability.
              </p>
            </div>

            <Link
              to="/studio?tab=matches"
              className="px-4 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--accent)] hover:text-slate-950 text-xs font-semibold text-[var(--text)] border border-[var(--border)] transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>Explore All Matches</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {suggestedArtists.length === 0 ? (
            <div className="py-10 text-left rounded-2xl bg-[var(--surface-2)]/40 border border-dashed border-[var(--border)] p-6 space-y-2">
              <UserCheck size={32} className="text-[var(--muted)] opacity-50" />
              <h4 className="font-serif text-base font-semibold text-[var(--text)]">Searching for matches...</h4>
              <p className="text-xs text-[var(--muted)] max-w-md">
                As new musicians register and select their genres and instruments, your tailored weekly matches will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {suggestedArtists.map(({ artist, match }) => (
                <div
                  key={artist.id}
                  className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div>
                    {/* Top match score badge with tooltip */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[var(--muted)]">
                        {artist.primaryProfession || 'Musician'}
                      </span>

                      {/* Compatibility Badge with Hover Reasons Tooltip */}
                      <div className="relative group/tooltip">
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold cursor-help">
                          <span>{match.score}% Match</span>
                          <Info size={11} className="opacity-70" />
                        </div>

                        {/* Tooltip Popup on Hover */}
                        <div className="absolute right-0 top-full mt-2 z-30 hidden group-hover/tooltip:block w-64 p-3 bg-slate-950 border border-[var(--accent)]/50 rounded-xl shadow-2xl text-[11px] text-slate-200 space-y-1.5 pointer-events-none">
                          <p className="font-bold text-[var(--accent)] font-serif">Why you match ({match.score}%):</p>
                          <ul className="space-y-1">
                            {match.reasons.map((r, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-[10px] leading-tight">
                                <span className="text-[var(--accent)]">✓</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Artist Info */}
                    <div className="flex items-center gap-3">
                      <img
                        src={artist.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'}
                        alt={artist.fullName}
                        className="w-12 h-12 rounded-xl object-cover border border-[var(--border)]"
                      />
                      <div className="min-w-0">
                        <h4 className="font-serif font-bold text-base text-[var(--text)] group-hover:text-[var(--accent)] transition-colors truncate">
                          {artist.fullName}
                        </h4>
                        <p className="text-xs text-[var(--muted)] truncate">@{artist.username} • {artist.city}</p>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--muted)] mt-3 line-clamp-2 leading-relaxed font-sans">
                      {artist.bio || artist.tagline || 'Independent artist eager to create original music together on SWAR.'}
                    </p>

                    {/* Key match tags */}
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {(artist.genres || []).slice(0, 2).map((g) => (
                        <span key={g} className="px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[10px] text-[var(--muted)]">
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
                    <Link
                      to={`/explore/${artist.username}`}
                      className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1"
                    >
                      <span>View Profile</span>
                      <ExternalLink size={11} />
                    </Link>

                    <button
                      onClick={() => navigate(`/studio?tab=matches`)}
                      className="px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-sm active:scale-95"
                    >
                      Propose Collab
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Collab Room Modal for Active Project */}
      {selectedCollabId && (
        <CollabRoomModal
          requestId={selectedCollabId}
          isOpen={!!selectedCollabId}
          onClose={() => setSelectedCollabId(null)}
          onProjectUpdated={() => setSelectedCollabId(null)}
        />
      )}

      {/* Record a Take Tool */}
      <RecordATakeModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        targetContext="general"
      />
    </div>
  );
};
export default HomeDashboardPage;
