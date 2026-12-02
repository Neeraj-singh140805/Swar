import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Inbox, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ExternalLink, 
  Music, 
  Sparkles,
  ArrowRight,
  DollarSign,
  Calendar,
  Paperclip,
  FileCheck,
  MessageSquare,
  Plus,
  Filter,
  Play,
  Pause,
  UploadCloud,
  Sliders,
  Radio,
  Disc3,
  Layers,
  Trophy
} from 'lucide-react';
import { CollaborationRequest } from '../../../../shared/types';
import { api, tokenStorage } from '../../lib/api';
import { swarAudio } from '../../lib/audio';
import confetti from 'canvas-confetti';
import { stageService } from '../stage/stageService';
import { Entry } from '../stage/types';
import { EntryCard } from '../stage/components/EntryCard';

type StatusFilter = 'ALL' | 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';

export const CollabRequestsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'received' | 'sent' | 'entries'>('received');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [myEntries, setMyEntries] = useState<Entry[]>([]);
  const [requests, setRequests] = useState<{ sent: CollaborationRequest[]; received: CollaborationRequest[] }>({
    sent: [],
    received: []
  });

  useEffect(() => {
    if (searchParams.get('tab') === 'entries') {
      setActiveTab('entries');
    }
  }, [searchParams]);

  useEffect(() => {
    stageService.getMyEntries().then(entries => {
      setMyEntries(entries);
    });
  }, []);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Response dialog state
  const [respondingTo, setRespondingTo] = useState<{ id: string; status: 'ACCEPTED' | 'DECLINED' } | null>(null);
  const [responseNote, setResponseNote] = useState('');

  // Studio Timeline & Audio preview state
  const [isAuditionPlaying, setIsAuditionPlaying] = useState(false);
  const [auditionTime, setAuditionTime] = useState(0);
  const [isDraggingStem, setIsDraggingStem] = useState(false);
  const [uploadedStems, setUploadedStems] = useState<{ name: string; size: string; status: string }[]>([]);

  const fetchRequests = async () => {
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      const data = await api.getCollabRequests();
      setRequests(data);
    } catch (err: any) {
      console.error('Failed to load collaboration requests', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingTo) return;

    setActionLoading(respondingTo.id);
    try {
      await api.updateCollabRequestStatus(respondingTo.id, respondingTo.status, responseNote.trim() || undefined);
      
      if (respondingTo.status === 'ACCEPTED') {
        confetti({
          particleCount: 75,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#183B2B', '#2A5A43', '#D96B27', '#E5A93C', '#F43F5E']
        });
      }

      setStatusMessage({
        type: 'success',
        text: `Proposal ${respondingTo.status.toLowerCase()} successfully. The artist has been notified.`
      });
      setRespondingTo(null);
      setResponseNote('');
      await fetchRequests();
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Status update failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancelRequest = async (id: string) => {
    setActionLoading(id);
    try {
      await api.updateCollabRequestStatus(id, 'CANCELLED');
      setStatusMessage({
        type: 'success',
        text: 'Proposal cancelled.'
      });
      await fetchRequests();
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to cancel request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateWithSetu = () => {
    window.dispatchEvent(new CustomEvent('open-setu-with-prompt', {
      detail: {
        prompt: "Help me brainstorm and create a new music collaboration project on SWAR. I want to plan roles, timeline milestones, and royalty splits."
      }
    }));
  };

  // Stem Drag-and-drop handler
  const handleStemDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingStem(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const newItems = files.map(f => ({
        name: f.name,
        size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        status: 'Staged for Session'
      }));
      setUploadedStems(prev => [...prev, ...newItems]);
      setStatusMessage({
        type: 'success',
        text: `Imported ${files.length} audio file(s) into session studio buffer.`
      });
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // Audition playback toggle
  const toggleStudioAudition = () => {
    if (isAuditionPlaying) {
      swarAudio.stop();
      setIsAuditionPlaying(false);
    } else {
      swarAudio.play(
        'studio_preview_track',
        'acoustic_guitar_fingerstyle',
        (time) => setAuditionTime(time),
        () => setIsAuditionPlaying(false)
      );
      setIsAuditionPlaying(true);
    }
  };

  const rawList = activeTab === 'received' ? requests.received : requests.sent;

  const filteredList = rawList.filter(req => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'EXPIRED') {
      return req.deadline && new Date(req.deadline).getTime() < Date.now() && req.status === 'PENDING';
    }
    return req.status === statusFilter;
  });

  const isExpired = (req: CollaborationRequest) => {
    return req.deadline && new Date(req.deadline).getTime() < Date.now() && req.status === 'PENDING';
  };

  const statusBadge = (req: CollaborationRequest) => {
    if (isExpired(req)) {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-swar-surface text-swar-muted border border-swar-border flex items-center gap-1.5">
          <Clock size={13} /> Expired Deadline
        </span>
      );
    }

    switch (req.status) {
      case 'ACCEPTED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-2xs">
            <CheckCircle2 size={13} className="text-emerald-500" /> Active Session
          </span>
        );
      case 'DECLINED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1.5">
            <XCircle size={13} /> Declined
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-swar-surface text-swar-muted border border-swar-border">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
            <Clock size={13} className="text-amber-500" /> Pending Review
          </span>
        );
    }
  };

  const compBadge = (type: string, budget?: string) => {
    switch (type) {
      case 'PAID':
        return (
          <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-sans font-semibold flex items-center gap-1">
            <DollarSign size={11} /> {budget || 'Paid Session'}
          </span>
        );
      case 'UNPAID_PASSION':
        return (
          <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-xs font-sans font-semibold">
            Passion Project
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-lg bg-swar-marigold/15 text-swar-marigold border border-swar-marigold/30 text-xs font-sans font-semibold flex items-center gap-1">
            <Sparkles size={11} /> {budget || '50/50 Royalty Split'}
          </span>
        );
    }
  };

  const timelineWaveformBars = [
    30, 60, 40, 85, 70, 95, 50, 80, 45, 90, 65, 80, 35, 75, 90, 60, 
    85, 45, 70, 95, 55, 80, 40, 90, 65, 85, 50, 75, 95, 60, 40, 70
  ];

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text py-10 px-4 sm:px-6 lg:px-8 selection:bg-swar-marigold selection:text-white transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Studio Command Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-swar-border">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-sans font-semibold text-emerald-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>SWAR Collaboration Studio &middot; High-Fidelity DAW Stems</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-black text-swar-text tracking-tight">
              Collaboration Studio
            </h1>
            <p className="text-sm text-swar-muted max-w-xl font-sans">
              Exchange studio stems, review structured collaboration proposals, and build mutual master rights.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleCreateWithSetu}
              className="px-4 py-2.5 rounded-xl bg-swar-card border border-swar-marigold/40 text-swar-marigold text-xs font-bold hover:bg-swar-marigold hover:text-white transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              title="Launch SETU AI Project Assistant"
            >
              <Sparkles size={14} />
              <span>Project Assistant (SETU)</span>
            </button>

            <Link
              to="/explore"
              className="px-4 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-2 shadow-md cursor-pointer"
            >
              <span>Explore Talent</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Studio Timeline & Master Waveform Console */}
        <div className="bg-swar-card border border-swar-border rounded-2xl p-5 shadow-xs relative overflow-hidden space-y-4">
          <div className="flex items-center justify-between border-b border-swar-border pb-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" title="Recording / Session Ready" />
              <span className="font-sans text-xs uppercase tracking-wider text-swar-text font-bold flex items-center gap-1.5">
                <Disc3 size={14} className="text-swar-marigold" />
                Session Master Timeline (48kHz &middot; 24-bit Stereo)
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-sans text-swar-muted">
              <span>BPM: 124</span>
              <span>&middot;</span>
              <span>Key: D minor</span>
              <span>&middot;</span>
              <span className="text-emerald-500 font-bold">Monitor Online</span>
            </div>
          </div>

          {/* Waveform Timeline Track */}
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-swar-surface p-3 rounded-xl border border-swar-border">
            <button
              onClick={toggleStudioAudition}
              className="w-10 h-10 rounded-full bg-swar-marigold hover:bg-swar-marigold-hover text-white flex items-center justify-center transition-transform active:scale-95 shadow-md shrink-0 cursor-pointer"
              title={isAuditionPlaying ? 'Pause session preview' : 'Audition preview stem'}
            >
              {isAuditionPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
            </button>

            <div className="flex-1 w-full min-w-0">
              <div className="flex items-center justify-between text-xs font-sans text-swar-muted mb-1.5">
                <span className="text-swar-text font-medium truncate">Master Stem: Cross-Genre Session Reference (Acoustic & Electro)</span>
                <span className="text-swar-marigold font-sans font-semibold">
                  {isAuditionPlaying ? `00:${String(Math.floor(auditionTime)).padStart(2, '0')} / 03:15` : '03:15'}
                </span>
              </div>

              {/* Animated Waveform Visualizer */}
              <div className="h-10 flex items-center gap-1 bg-swar-card px-2 rounded-lg border border-swar-border overflow-hidden">
                {timelineWaveformBars.map((h, i) => {
                  const isActive = isAuditionPlaying && (i * 0.1 < (auditionTime % 3.2));
                  return (
                    <div
                      key={i}
                      className={`flex-1 rounded-full transition-all duration-150 ${
                        isActive 
                          ? 'bg-swar-marigold shadow-xs' 
                          : isAuditionPlaying 
                          ? 'bg-emerald-500/70' 
                          : 'bg-swar-border'
                      }`}
                      style={{
                        height: isAuditionPlaying ? `${Math.max(20, (h + (i % 3) * 15) % 100)}%` : `${h}%`
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Drag & Drop Stem Upload Box */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDraggingStem(true); }}
            onDragLeave={() => setIsDraggingStem(false)}
            onDrop={handleStemDrop}
            className={`p-4 rounded-xl border-2 border-dashed transition-all text-center flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              isDraggingStem 
                ? 'border-swar-marigold bg-swar-marigold/10' 
                : 'border-swar-border bg-swar-surface hover:border-swar-marigold'
            }`}
          >
            <UploadCloud size={24} className={isDraggingStem ? 'text-swar-marigold animate-bounce' : 'text-swar-muted'} />
            <p className="text-xs font-semibold text-swar-text font-sans">
              Drop Multi-track Audio Stems (WAV, AIFF, MP3, FLAC) or Reference Tracks
            </p>
            <p className="text-[11px] font-sans text-swar-muted">
              Stems stage directly for your approved collaboration partners
            </p>
          </div>

          {/* Staged stems list */}
          {uploadedStems.length > 0 && (
            <div className="pt-2 flex flex-wrap gap-2">
              {uploadedStems.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-swar-surface border border-swar-border rounded-lg text-xs font-sans text-swar-text">
                  <Music size={12} className="text-swar-marigold" />
                  <span>{s.name}</span>
                  <span className="text-[10px] text-swar-muted">({s.size})</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status Notification Toast */}
        {statusMessage && (
          <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between animate-fade-in ${
            statusMessage.type === 'success' 
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30' 
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
          }`}>
            <span>{statusMessage.text}</span>
            <button onClick={() => setStatusMessage(null)} className="text-current hover:opacity-75 cursor-pointer">
              &times;
            </button>
          </div>
        )}

        {/* Direction & Status Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-swar-border pb-3">
          {/* Main Direction Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveTab('received'); setStatusFilter('ALL'); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'received'
                  ? 'bg-swar-accent text-slate-950 shadow-xs'
                  : 'bg-swar-card text-swar-muted border border-swar-border hover:text-swar-text'
              }`}
            >
              <Inbox size={15} />
              <span>Invitations Received</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-sans font-bold ${
                activeTab === 'received' ? 'bg-black/20 text-black' : 'bg-swar-surface text-swar-muted'
              }`}>
                {requests.received.length}
              </span>
            </button>

            <button
              onClick={() => { setActiveTab('sent'); setStatusFilter('ALL'); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'sent'
                  ? 'bg-swar-accent text-slate-950 shadow-xs'
                  : 'bg-swar-card text-swar-muted border border-swar-border hover:text-swar-text'
              }`}
            >
              <Send size={15} />
              <span>Proposals Sent</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-sans font-bold ${
                activeTab === 'sent' ? 'bg-black/20 text-black' : 'bg-swar-surface text-swar-muted'
              }`}>
                {requests.sent.length}
              </span>
            </button>

            <button
              onClick={() => { setActiveTab('entries'); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'entries'
                  ? 'bg-swar-accent text-slate-950 shadow-xs'
                  : 'bg-swar-card text-swar-muted border border-swar-border hover:text-swar-text'
              }`}
            >
              <Trophy size={15} className="text-swar-accent" />
              <span>My Entries</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-sans font-bold ${
                activeTab === 'entries' ? 'bg-black/20 text-black' : 'bg-swar-surface text-swar-muted'
              }`}>
                {myEntries.length}
              </span>
            </button>
          </div>

          {/* Status Chips Filter (for proposals) */}
          {activeTab !== 'entries' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] font-sans text-swar-muted mr-1 hidden sm:inline">Filter:</span>
              {(['ALL', 'PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED'] as StatusFilter[]).map(st => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-swar-marigold text-white'
                      : 'bg-swar-card border border-swar-border text-swar-muted hover:text-swar-text'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st === 'PENDING' ? 'Pending' : st === 'ACCEPTED' ? 'Accepted' : st === 'DECLINED' ? 'Declined' : 'Expired'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* My Entries View */}
        {activeTab === 'entries' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-swar-border/60">
              <div>
                <h2 className="font-serif font-black text-2xl text-swar-text">
                  Your Challenge Submissions
                </h2>
                <p className="text-xs text-swar-muted font-sans mt-0.5">
                  Tracks submitted to weekly Stage prompt sprints, showing live peer votes and results.
                </p>
              </div>

              <Link
                to="/stage/challenges"
                className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 shadow-xs self-start sm:self-auto cursor-pointer"
              >
                <Trophy size={13} />
                <span>Browse Live Challenges</span>
              </Link>
            </div>

            {myEntries.length === 0 ? (
              <div className="text-center py-20 bg-swar-card rounded-3xl border border-swar-border p-8 space-y-4 max-w-md mx-auto">
                <Trophy size={40} className="mx-auto text-swar-muted/40" />
                <h3 className="font-serif font-bold text-lg text-swar-text">
                  No challenge entries yet
                </h3>
                <p className="text-xs text-swar-muted leading-relaxed">
                  Explore active sound challenges, download the multi-track stem pack, and submit your stem to earn seasonal ranking points.
                </p>
                <Link
                  to="/stage/challenges"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer"
                >
                  <span>Explore Challenges</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myEntries.map((entry) => (
                  <div key={entry.id} className="space-y-2">
                    {entry.challengeTitle && (
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-sans text-swar-accent font-semibold truncate max-w-[200px]">
                          {entry.challengeTitle}
                        </span>
                        <Link
                          to={`/stage/challenges/${entry.challengeId}`}
                          className="text-[10px] text-swar-muted hover:text-swar-marigold font-mono flex items-center gap-0.5 flex-shrink-0"
                        >
                          View sprint <ArrowRight size={10} />
                        </Link>
                      </div>
                    )}
                    <EntryCard entry={entry} showRank />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-44 bg-swar-card rounded-2xl border border-swar-border" />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="text-center py-20 bg-swar-card rounded-3xl border border-swar-border p-10 space-y-5 shadow-xs max-w-2xl mx-auto">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-swar-surface border border-swar-border" />
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-10 text-swar-muted"
              >
                {activeTab === 'received' ? <Inbox size={34} /> : <Send size={34} />}
              </motion.div>
              <div className="absolute -inset-2.5 rounded-full border border-swar-marigold/25 animate-pulse" />
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-2xl font-bold text-swar-text tracking-tight">
                {statusFilter !== 'ALL' 
                  ? `No ${statusFilter.toLowerCase()} proposals found`
                  : activeTab === 'received' ? 'No Invitations Received Yet' : 'Be the first musician to propose a collab. Find collaborators'}
              </h3>
              <p className="text-sm text-swar-muted max-w-md mx-auto leading-relaxed font-sans">
                {activeTab === 'received'
                  ? "When musicians send you structured collaboration requests for vocals, beats, or lyrics, proposals will appear in your Studio Console."
                  : "You haven't initiated any collaboration proposals yet. Connect with artists in the Musician Directory or brainstorm project terms with SETU."}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-3">
              <button
                onClick={handleCreateWithSetu}
                className="px-5 py-2.5 rounded-xl bg-swar-card border border-swar-marigold/40 text-swar-marigold text-xs font-bold hover:bg-swar-marigold hover:text-white transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Plan Project with SETU</span>
              </button>
              <Link
                to="/explore"
                className="px-5 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md cursor-pointer"
              >
                Browse Musician Directory
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <AnimatePresence mode="popLayout">
              {filteredList.map((req) => {
                const otherParty = activeTab === 'received' ? req.sender : req.recipient;
                const isExpiredReq = isExpired(req);

                return (
                  <motion.div
                    key={req.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className="bg-swar-card rounded-2xl border border-swar-border p-6 shadow-xs space-y-4 hover:border-swar-marigold/60 transition-all"
                  >
                    {/* Top Bar: Other Party Info + Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-swar-border">
                      <div className="flex items-center gap-3.5">
                        <Link to={`/explore/${otherParty.username}`} className="group">
                          <img
                            src={otherParty.avatarUrl}
                            alt={otherParty.fullName}
                            className="w-12 h-12 rounded-xl object-cover border border-swar-border group-hover:ring-2 group-hover:ring-swar-marigold transition-all"
                          />
                        </Link>
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/explore/${otherParty.username}`}
                              className="font-serif font-bold text-base text-swar-text hover:text-swar-marigold transition-colors"
                            >
                              {otherParty.fullName}
                            </Link>
                            <span className="text-xs font-sans text-swar-muted">@{otherParty.username}</span>
                          </div>
                          <p className="text-xs text-emerald-500 font-semibold">{otherParty.profession}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className="text-xs font-sans text-swar-muted">
                          {new Date(req.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        {statusBadge(req)}
                      </div>
                    </div>

                    {/* Project Details */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-serif text-lg font-bold text-swar-text">
                          {req.projectTitle}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-swar-surface text-swar-text text-xs font-sans font-medium">
                          {req.targetGenre}
                        </span>
                        {compBadge(req.compensationType || 'ROYALTY_SPLIT', req.budget)}
                      </div>

                      <p className="text-sm text-swar-muted leading-relaxed font-sans">
                        {req.projectConcept}
                      </p>
                    </div>

                    {/* Metadata Chips: Role, Timeline, Deadline, Attachments */}
                    <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-sans text-swar-muted">
                      <div className="px-3 py-1 rounded-lg bg-swar-surface border border-swar-border">
                        <strong className="text-swar-text">Role:</strong> {req.roleRequested}
                      </div>

                      <div className="px-3 py-1 rounded-lg bg-swar-surface border border-swar-border">
                        <strong className="text-swar-text">Mode:</strong> {req.collaborationType}
                      </div>

                      {req.timeline && (
                        <div className="px-3 py-1 rounded-lg bg-swar-surface border border-swar-border flex items-center gap-1.5">
                          <Clock size={12} className="text-emerald-500" />
                          <span>{req.timeline}</span>
                        </div>
                      )}

                      {req.deadline && (
                        <div className="px-3 py-1 rounded-lg bg-swar-surface border border-swar-border flex items-center gap-1.5">
                          <Calendar size={12} className="text-swar-marigold" />
                          <span>Deadline: {req.deadline}</span>
                        </div>
                      )}
                    </div>

                    {/* Expected Contribution / Deliverables */}
                    {req.expectedContribution && (
                      <div className="p-3.5 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-text leading-relaxed font-sans">
                        <strong className="font-sans text-emerald-500 uppercase text-[10px] block mb-0.5">Expected Deliverables:</strong>
                        {req.expectedContribution}
                      </div>
                    )}

                    {/* Reference Attachments */}
                    {(req.referenceLink || (req.attachments && req.attachments.length > 0)) && (
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        {req.referenceLink && (
                          <a
                            href={req.referenceLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-swar-marigold hover:underline"
                          >
                            <Music size={13} />
                            <span>Streaming Reference Track</span>
                            <ExternalLink size={11} />
                          </a>
                        )}

                        {req.attachments && req.attachments.map((att, i) => (
                          <a
                            key={i}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-swar-text bg-swar-surface px-2.5 py-1 rounded-lg border border-swar-border hover:border-swar-marigold"
                          >
                            <Paperclip size={12} className="text-swar-marigold" />
                            <span>{att.name}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Response Message if Accepted / Declined */}
                    {req.responseMessage && (
                      <div className="p-3.5 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-text space-y-1 font-sans">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-500">
                          <MessageSquare size={13} />
                          <span>Collaborator Note:</span>
                        </div>
                        <p className="italic text-swar-muted">"{req.responseMessage}"</p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-3 border-t border-swar-border flex flex-wrap items-center justify-between gap-3">
                      <Link
                        to={`/explore/${otherParty.username}`}
                        className="text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors flex items-center gap-1"
                      >
                        <span>View Artist Profile</span>
                        <ArrowRight size={12} />
                      </Link>

                      <div className="flex items-center gap-2">
                        {/* Recipient Actions (Pending) */}
                        {activeTab === 'received' && req.status === 'PENDING' && !isExpiredReq && (
                          <>
                            <button
                              onClick={() => setRespondingTo({ id: req.id, status: 'DECLINED' })}
                              disabled={actionLoading === req.id}
                              className="px-3.5 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              onClick={() => setRespondingTo({ id: req.id, status: 'ACCEPTED' })}
                              disabled={actionLoading === req.id}
                              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-all shadow-xs cursor-pointer"
                            >
                              Accept Proposal
                            </button>
                          </>
                        )}

                        {/* Sender Action (Pending) */}
                        {activeTab === 'sent' && req.status === 'PENDING' && (
                          <button
                            onClick={() => handleCancelRequest(req.id)}
                            disabled={actionLoading === req.id}
                            className="px-3.5 py-2 rounded-lg border border-swar-border bg-swar-surface text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors cursor-pointer"
                          >
                            Cancel Proposal
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Accept / Decline Response Modal */}
      {respondingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="bg-swar-card w-full max-w-md rounded-2xl border border-swar-border p-6 space-y-4 shadow-2xl text-swar-text">
            <h3 className="font-serif font-bold text-lg text-swar-text">
              {respondingTo.status === 'ACCEPTED' ? 'Accept Collaboration Proposal' : 'Decline Collaboration Proposal'}
            </h3>
            <p className="text-xs text-swar-muted font-sans">
              {respondingTo.status === 'ACCEPTED'
                ? 'Add an optional note or project stems link for the collaborating artist:'
                : 'Add a brief polite reason or feedback for the proposing artist:'}
            </p>

            <form onSubmit={handleStatusSubmit} className="space-y-4">
              <textarea
                rows={3}
                placeholder={
                  respondingTo.status === 'ACCEPTED'
                    ? 'e.g. Thrilled to collaborate! Downloading the guide stems now...'
                    : 'e.g. Schedule is currently booked with tour rehearsals, let us reconnect next month...'
                }
                value={responseNote}
                onChange={(e) => setResponseNote(e.target.value)}
                className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-marigold font-sans"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setRespondingTo(null); setResponseNote(''); }}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs font-semibold text-swar-muted hover:text-swar-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === respondingTo.id}
                  className={`px-5 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-md cursor-pointer ${
                    respondingTo.status === 'ACCEPTED'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {respondingTo.status === 'ACCEPTED' ? 'Confirm & Accept' : 'Confirm & Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
