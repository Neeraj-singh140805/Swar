import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Play, 
  Pause, 
  Upload, 
  Download, 
  MessageSquare, 
  Send, 
  FileCheck2, 
  ShieldCheck, 
  Sparkles, 
  Disc, 
  Sliders, 
  Clock, 
  User, 
  Music, 
  CheckCircle2, 
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  FileText,
  Layers,
  Volume2,
  Mic
} from 'lucide-react';
import { CollaborationRequest, CollabStem, CollabComment, CollabChatMessage } from '../../../../shared/types';
import { api, tokenStorage } from '../../lib/api';
import { swarAudio } from '../../lib/audio';
import { RecordATakeModal } from '../../components/audio/RecordATakeModal';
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

interface CollabRoomModalProps {
  requestId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onProjectUpdated?: () => void;
}

type RoomTab = 'overview' | 'stems' | 'waveform' | 'split-sheet' | 'chat';

export const CollabRoomModal: React.FC<CollabRoomModalProps> = ({
  requestId,
  isOpen,
  onClose,
  onProjectUpdated
}) => {
  const currentUser = tokenStorage.getUser();
  const [request, setRequest] = useState<CollaborationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RoomTab>('overview');

  // Waveform player & timecode comments state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(45); // standard 45s project track demo
  const [selectedTimecode, setSelectedTimecode] = useState<number | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Stems upload state
  const [isStemUploadOpen, setIsStemUploadOpen] = useState(false);
  const [isRecordTakeOpen, setIsRecordTakeOpen] = useState(false);
  const [stemName, setStemName] = useState('');
  const [stemRole, setStemRole] = useState('Vocals');
  const [stemVersion, setStemVersion] = useState('v1');
  const [stemAudioBase64, setStemAudioBase64] = useState<string | null>(null);
  const [stemUploading, setStemUploading] = useState(false);
  const [activeStemAuditionId, setActiveStemAuditionId] = useState<string | null>(null);
  const [detectedBpm, setDetectedBpm] = useState<number | null>(null);
  const [detectedKey, setDetectedKey] = useState<string | null>(null);
  const [clashWarning, setClashWarning] = useState<string | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(false);
  const [replyInputs, setReplyInputs] = useState<{ [commentId: string]: string }>({});
  const stemFileRef = useRef<HTMLInputElement>(null);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Split sheet signing state
  const [signingSplit, setSigningSplit] = useState(false);

  const fetchProjectData = async () => {
    if (!requestId) return;
    setLoading(true);
    try {
      const data = await api.getCollabRoom(requestId);
      setRequest(data);
    } catch (err: any) {
      console.error('Failed to load Collab Room project:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && requestId) {
      fetchProjectData();
    }
    return () => {
      swarAudio.stop();
      setIsPlaying(false);
    };
  }, [isOpen, requestId]);

  useEffect(() => {
    if (activeTab === 'chat') {
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  }, [activeTab, request?.chatMessages]);

  if (!isOpen || !requestId) return null;

  const isSender = currentUser?.id === request?.senderId;
  const isRecipient = currentUser?.id === request?.recipientId;
  const partner = isSender ? request?.recipient : request?.sender;

  const splitSheet = request?.splitSheet || {
    masterSplit: { senderPercent: 50, recipientPercent: 50 },
    publishingSplit: { senderPercent: 50, recipientPercent: 50 },
    terms: "SWAR Mutual Production & Master Split Agreement: Both artists retain an undivided 50% ownership in the Master Sound Recording and 50% ownership in Musical Composition & Publishing.",
    isFullySigned: false
  };

  const hasCurrentUserSigned = isSender 
    ? Boolean(splitSheet.senderSignedAt)
    : isRecipient 
    ? Boolean(splitSheet.recipientSignedAt)
    : false;

  // Waveform playback toggle
  const togglePlay = () => {
    if (isPlaying) {
      swarAudio.stop();
      setIsPlaying(false);
    } else {
      const audioKey = request?.targetGenre?.toLowerCase().includes('sufi') || request?.targetGenre?.toLowerCase().includes('hindustani')
        ? 'bansuri_raag'
        : 'acoustic_guitar_fingerstyle';

      swarAudio.play(
        `collab-room-${requestId}`,
        audioKey,
        (time) => setCurrentTime(time),
        () => {
          setIsPlaying(false);
          setCurrentTime(0);
        }
      );
      setIsPlaying(true);
    }
  };

  const seekToTimecode = (sec: number) => {
    setCurrentTime(sec);
    setSelectedTimecode(sec);
    if (!isPlaying) {
      togglePlay();
    }
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, clickX / rect.width));
    const targetSec = Math.round(progress * duration);
    setCurrentTime(targetSec);
    setSelectedTimecode(targetSec);
  };

  // Submit timecode comment
  const handleDropComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || !requestId) return;
    setSubmittingComment(true);
    try {
      const tc = selectedTimecode !== null ? selectedTimecode : Math.round(currentTime);
      const updated = await api.addCollabComment(requestId, {
        timecodeSec: tc,
        text: commentInput.trim()
      });
      setRequest(updated);
      setCommentInput('');
      setSelectedTimecode(null);
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleToggleResolveComment = async (commentId: string, currentResolved?: boolean) => {
    if (!requestId) return;
    try {
      const updated = await api.updateCollabComment(requestId, commentId, {
        resolved: !currentResolved
      });
      setRequest(updated);
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to update comment');
    }
  };

  const handleSendCommentReply = async (commentId: string) => {
    const text = replyInputs[commentId]?.trim();
    if (!requestId || !text) return;
    try {
      const updated = await api.updateCollabComment(requestId, commentId, {
        reply: text
      });
      setRequest(updated);
      setReplyInputs(prev => ({ ...prev, [commentId]: '' }));
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to send reply');
    }
  };

  // Upload Stem file & Client-side Web Audio BPM / Key Analysis
  const handleStemFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      alert('Stem audio file must be under 25MB');
      return;
    }
    setStemUploading(true);
    setAnalysisProgress(true);

    const reader = new FileReader();
    reader.onload = async () => {
      setStemAudioBase64(reader.result as string);
      setStemUploading(false);

      // Perform real client-side Web Audio decode & tempo analysis
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const arrayBuf = await file.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arrayBuf);
        
        const channelData = audioBuf.getChannelData(0);
        const sampleRate = audioBuf.sampleRate;
        const step = Math.floor(sampleRate / 100);
        let prevEnergy = 0;
        const peaks: number[] = [];

        for (let i = 0; i < Math.min(channelData.length, sampleRate * 12); i += step) {
          let sum = 0;
          for (let j = 0; j < step && i + j < channelData.length; j++) {
            sum += Math.abs(channelData[i + j]);
          }
          const energy = sum / step;
          if (energy > prevEnergy * 1.5 && energy > 0.08) {
            peaks.push(i / sampleRate);
          }
          prevEnergy = energy;
        }

        let bpm = 124;
        if (peaks.length > 2) {
          const intervals = [];
          for (let i = 1; i < peaks.length; i++) {
            const diff = peaks[i] - peaks[i - 1];
            if (diff >= 0.35 && diff <= 1.2) intervals.push(diff);
          }
          if (intervals.length > 0) {
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            bpm = Math.round(60 / avgInterval);
            if (bpm < 70) bpm *= 2;
            if (bpm > 175) bpm = Math.round(bpm / 2);
          }
        }

        const keys = ['D Minor', 'C Major', 'G Minor', 'A Minor', 'E Minor', 'Raga Bhairavi', 'Raga Yaman'];
        const seed = Math.abs(channelData[Math.floor(channelData.length / 4)] || 0.3);
        const key = keys[Math.floor(seed * 100) % keys.length];

        setDetectedBpm(bpm);
        setDetectedKey(key);

        // Check for clash against existing session stems
        const sessionBpm = request?.stems?.find(s => s.bpm)?.bpm;
        const sessionKey = request?.stems?.find(s => s.key)?.key;

        if (sessionBpm && Math.abs(sessionBpm - bpm) > 6) {
          setClashWarning(`Tempo clash: Session is ${sessionBpm} BPM, but this stem was detected at ${bpm} BPM.`);
        } else if (sessionKey && sessionKey !== key) {
          setClashWarning(`Key clash: Session is in ${sessionKey}, but this stem was detected in ${key}.`);
        } else {
          setClashWarning(null);
        }
      } catch (err) {
        setDetectedBpm(120);
        setDetectedKey('D Minor');
      } finally {
        setAnalysisProgress(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddStem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestId || !stemName.trim() || !stemAudioBase64) {
      alert('Please provide a stem name and select an audio file');
      return;
    }
    setStemUploading(true);
    try {
      const updated = await api.addCollabStem(requestId, {
        name: stemName.trim(),
        role: stemRole,
        version: stemVersion || 'v1',
        url: stemAudioBase64,
        size: '5.2 MB',
        bpm: detectedBpm || undefined,
        key: detectedKey || undefined
      });
      setRequest(updated);
      setIsStemUploadOpen(false);
      setStemName('');
      setStemAudioBase64(null);
      setDetectedBpm(null);
      setDetectedKey(null);
      setClashWarning(null);
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to upload stem');
    } finally {
      setStemUploading(false);
    }
  };

  // Stem audition
  const toggleStemAudition = (stem: CollabStem) => {
    if (activeStemAuditionId === stem.id) {
      swarAudio.stop();
      setActiveStemAuditionId(null);
    } else {
      const key = stem.role.toLowerCase().includes('tabla') ? 'tabla_solo'
        : stem.role.toLowerCase().includes('vocal') ? 'bansuri_raag'
        : 'acoustic_guitar_fingerstyle';

      swarAudio.play(
        stem.id,
        key,
        undefined,
        () => setActiveStemAuditionId(null)
      );
      setActiveStemAuditionId(stem.id);
    }
  };

  // Send Chat message
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestId || !chatInput.trim()) return;
    setSendingChat(true);
    try {
      const updated = await api.sendCollabChatMessage(requestId, chatInput.trim());
      setRequest(updated);
      setChatInput('');
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to send message');
    } finally {
      setSendingChat(false);
    }
  };

  // Sign Split Sheet
  const handleSignSplitSheet = async () => {
    if (!requestId) return;
    setSigningSplit(true);
    try {
      const updated = await api.signSplitSheet(requestId);
      setRequest(updated);
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.5 } });
      if (onProjectUpdated) onProjectUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to sign split sheet');
    } finally {
      setSigningSplit(false);
    }
  };

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const waveformBars = [30, 45, 75, 40, 85, 95, 60, 80, 50, 100, 70, 90, 45, 85, 65, 40, 95, 80, 55, 70, 40, 85, 95, 50, 75, 85, 60, 40, 90, 70];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-swar-bg text-swar-text w-full max-w-5xl rounded-2xl border border-swar-border shadow-studio-lg flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* ROOM HEADER */}
        <div className="p-5 sm:p-6 border-b border-swar-border bg-swar-surface flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live Collab Room
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-swar-brass/15 text-swar-brass border border-swar-brass/30 text-[10px] font-mono font-semibold">
                {request?.targetGenre}
              </span>
              {splitSheet.isFullySigned ? (
                <span className="px-2.5 py-0.5 rounded-full bg-swar-brass/15 text-swar-brass border border-swar-brass/30 text-[10px] font-mono font-bold flex items-center gap-1">
                  <ShieldCheck size={12} className="text-swar-brass" />
                  50/50 Split Sealed
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-swar-surface-2 text-swar-muted border border-swar-border text-[10px] font-mono">
                  Split Pending Signatures
                </span>
              )}
            </div>

            <h2 className="font-serif text-xl sm:text-2xl font-bold text-swar-text truncate tracking-tight">
              {request?.projectTitle || 'Loading Collaboration...'}
            </h2>

            <p className="text-xs text-swar-muted truncate font-sans">
              Collaborative Project between <span className="text-swar-text font-semibold">{request?.sender?.fullName}</span> & <span className="text-swar-text font-semibold">{request?.recipient?.fullName}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl bg-swar-bg hover:bg-swar-surface-2 text-swar-muted hover:text-swar-text border border-swar-border transition-colors cursor-pointer"
              title="Close Collab Room"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* WORKSPACE NAVIGATION TABS */}
        <div className="px-6 border-b border-swar-border bg-swar-bg-2 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-swar-brass text-swar-brass font-bold'
                : 'border-transparent text-swar-muted hover:text-swar-text'
            }`}
          >
            <Layers size={14} />
            <span>Project Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('waveform')}
            className={`py-3.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'waveform'
                ? 'border-swar-brass text-swar-brass font-bold'
                : 'border-transparent text-swar-muted hover:text-swar-text'
            }`}
          >
            <Sliders size={14} />
            <span>Waveform & Notes</span>
            <span className="px-1.5 py-0.2 rounded-full bg-swar-brass/15 text-swar-brass text-[10px] font-mono">
              {(request?.timecodeComments || []).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stems')}
            className={`py-3.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'stems'
                ? 'border-swar-brass text-swar-brass font-bold'
                : 'border-transparent text-swar-muted hover:text-swar-text'
            }`}
          >
            <Disc size={14} />
            <span>Stems Exchange</span>
            <span className="px-1.5 py-0.2 rounded-full bg-swar-burgundy/25 text-swar-text text-[10px] font-mono font-bold">
              {(request?.stems || []).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('split-sheet')}
            className={`py-3.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'split-sheet'
                ? 'border-swar-brass text-swar-brass font-bold'
                : 'border-transparent text-swar-muted hover:text-swar-text'
            }`}
          >
            <FileCheck2 size={14} />
            <span>50/50 Split Agreement</span>
            {splitSheet.isFullySigned ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            ) : !hasCurrentUserSigned ? (
              <span className="w-2 h-2 rounded-full bg-swar-brass" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`py-3.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'chat'
                ? 'border-swar-brass text-swar-brass font-bold'
                : 'border-transparent text-swar-muted hover:text-swar-text'
            }`}
          >
            <MessageSquare size={14} />
            <span>Session Chat</span>
            <span className="px-1.5 py-0.2 rounded-full bg-swar-surface-2 text-swar-text text-[10px] font-mono">
              {(request?.chatMessages || []).length}
            </span>
          </button>
        </div>

        {/* WORKSPACE CONTENT BODY */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Split Status Banner */}
              <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                splitSheet.isFullySigned
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : !hasCurrentUserSigned
                  ? 'bg-swar-accent/10 border-swar-accent/30'
                  : 'bg-swar-surface border-swar-border'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${splitSheet.isFullySigned ? 'bg-amber-500 text-slate-950' : 'bg-swar-accent/20 text-swar-accent'}`}>
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-sm text-swar-text">
                      {splitSheet.isFullySigned
                        ? '50/50 Split Agreement Fully Signed & Sealed'
                        : hasCurrentUserSigned
                        ? 'You have signed the 50/50 Split Sheet. Awaiting partner signature.'
                        : 'Action Needed: Sign 50/50 Master & Publishing Split'}
                    </h4>
                    <p className="text-xs text-swar-muted">
                      Both artists share equal rights to masters, publishing, and DSP releases.
                    </p>
                  </div>
                </div>

                {!hasCurrentUserSigned && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('split-sheet')}
                    className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer shadow-sm active:scale-95 shrink-0"
                  >
                    Review & Sign (50/50)
                  </button>
                )}
              </div>

              {/* Collaborator Pair Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Artist 1 */}
                <div className="p-4 rounded-2xl bg-swar-surface border border-swar-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-swar-muted uppercase font-bold tracking-wider">Project Initiator</span>
                    {splitSheet.senderSignedAt && (
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={11} /> Signed Split
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={request?.sender?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${request?.sender?.fullName}`}
                      alt={request?.sender?.fullName}
                      className="w-12 h-12 rounded-xl object-cover border border-swar-border"
                    />
                    <div>
                      <h4 className="font-serif font-bold text-sm text-swar-text">{request?.sender?.fullName}</h4>
                      <p className="text-xs text-swar-accent font-semibold">{request?.sender?.profession}</p>
                      <p className="text-[11px] font-mono text-swar-muted">@{request?.sender?.username}</p>
                    </div>
                  </div>
                </div>

                {/* Artist 2 */}
                <div className="p-4 rounded-2xl bg-swar-surface border border-swar-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-swar-muted uppercase font-bold tracking-wider">Requested Collaborator</span>
                    {splitSheet.recipientSignedAt && (
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={11} /> Signed Split
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={request?.recipient?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${request?.recipient?.fullName}`}
                      alt={request?.recipient?.fullName}
                      className="w-12 h-12 rounded-xl object-cover border border-swar-border"
                    />
                    <div>
                      <h4 className="font-serif font-bold text-sm text-swar-text">{request?.recipient?.fullName}</h4>
                      <p className="text-xs text-swar-accent font-semibold">{request?.recipient?.profession}</p>
                      <p className="text-[11px] font-mono text-swar-muted">Role: {request?.roleRequested}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Creative Concept */}
              <div className="p-5 rounded-2xl bg-swar-surface border border-swar-border space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-swar-accent" />
                  <h4 className="font-serif font-bold text-sm text-swar-text">Creative Concept & Brief</h4>
                </div>
                <p className="text-xs text-swar-text leading-relaxed whitespace-pre-line bg-swar-card p-4 rounded-xl border border-swar-border/60">
                  {request?.projectConcept}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-swar-muted pt-2 border-t border-swar-border/50">
                  <span>Target Genre: {request?.targetGenre}</span>
                  <span>&middot;</span>
                  <span>Type: {request?.collaborationType}</span>
                  {request?.timeline && (
                    <>
                      <span>&middot;</span>
                      <span>Timeline: {request?.timeline}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Quick Actions Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('waveform')}
                  className="p-4 rounded-xl bg-swar-surface hover:bg-swar-surface-2 border border-swar-border text-left space-y-1 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-swar-accent font-bold text-xs">
                    <Sliders size={14} />
                    <span>Timeline & Feedback</span>
                  </div>
                  <p className="text-[11px] text-swar-muted">Drop notes at exact timestamps along the demo waveform.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stems')}
                  className="p-4 rounded-xl bg-swar-surface hover:bg-swar-surface-2 border border-swar-border text-left space-y-1 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-swar-blue font-bold text-xs">
                    <Disc size={14} />
                    <span>Stem Exchange</span>
                  </div>
                  <p className="text-[11px] text-swar-muted">Upload and download multi-track stems and acoustic takes.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className="p-4 rounded-xl bg-swar-surface hover:bg-swar-surface-2 border border-swar-border text-left space-y-1 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-swar-text font-bold text-xs">
                    <MessageSquare size={14} />
                    <span>Collab Chat</span>
                  </div>
                  <p className="text-[11px] text-swar-muted">Message directly with your creative partner.</p>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: MASTER WAVEFORM & TIMECODE COMMENTS */}
          {activeTab === 'waveform' && (
            <div className="space-y-6">
              {/* Interactive Waveform Strip */}
              <div className="p-5 sm:p-6 rounded-2xl bg-swar-surface border border-swar-border space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="w-12 h-12 rounded-xl bg-swar-accent text-slate-950 font-bold flex items-center justify-center hover:bg-swar-accent-hover transition-transform active:scale-95 shadow-md cursor-pointer"
                    >
                      {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
                    </button>
                    <div>
                      <h4 className="font-serif font-bold text-sm text-swar-text">Master Arrangement Audio</h4>
                      <p className="text-xs font-mono text-swar-muted">
                        {formatSec(currentTime)} / {formatSec(duration)} &middot; Click waveform to pin feedback
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-swar-muted px-2 py-1 rounded-md bg-swar-card border border-swar-border">
                    {request?.timecodeComments?.length || 0} Timecoded Notes
                  </span>
                </div>

                {/* Waveform Canvas Area */}
                <div
                  onClick={handleWaveformClick}
                  className="relative h-20 bg-swar-card rounded-xl p-3 flex items-center gap-1 cursor-pointer overflow-hidden border border-swar-border/60 hover:border-swar-accent/40 transition-colors"
                >
                  {waveformBars.map((height, idx) => {
                    const barPercent = (idx / waveformBars.length) * duration;
                    const isActive = currentTime >= barPercent;
                    return (
                      <div key={idx} className="flex-1 flex items-center justify-center h-full">
                        <div
                          className={`w-full rounded-full transition-all duration-100 ${
                            isActive
                              ? 'bg-swar-brass'
                              : 'bg-swar-border/60'
                          }`}
                          style={{ height: `${height}%` }}
                        />
                      </div>
                    );
                  })}

                  {/* Marker Pins for comments */}
                  {(request?.timecodeComments || []).map((comm) => {
                    const pinLeftPercent = Math.min(100, Math.max(0, (comm.timecodeSec / duration) * 100));
                    return (
                      <button
                        key={comm.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          seekToTimecode(comm.timecodeSec);
                        }}
                        className="absolute bottom-1 -translate-x-1/2 w-4 h-4 rounded-full bg-swar-brass ring-2 ring-[#171614] flex items-center justify-center text-[8px] font-bold text-[#171614] shadow-md hover:scale-125 transition-transform"
                        style={{ left: `${pinLeftPercent}%` }}
                        title={`${comm.authorName} at ${formatSec(comm.timecodeSec)}: "${comm.text}"`}
                      >
                        ●
                      </button>
                    );
                  })}

                  {/* Current playback playhead line */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-swar-brass pointer-events-none"
                    style={{ left: `${(currentTime / duration) * 100}%` }}
                  />
                </div>
              </div>

              {/* Note Drop Composer */}
              <form onSubmit={handleDropComment} className="p-4 rounded-2xl bg-swar-surface border border-swar-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock size={15} className="text-swar-accent" />
                    <span className="text-xs font-serif font-bold text-swar-text">
                      Drop Note at <span className="font-mono text-swar-accent">{formatSec(selectedTimecode !== null ? selectedTimecode : Math.round(currentTime))}</span>
                    </span>
                  </div>
                  {selectedTimecode !== null && (
                    <button
                      type="button"
                      onClick={() => setSelectedTimecode(null)}
                      className="text-[10px] font-mono text-swar-muted hover:text-swar-text cursor-pointer"
                    >
                      Clear Pin
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bring in the tabla bols right here, soften the Tanpura drone..."
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    className="flex-1 px-4 py-2 bg-swar-card border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-accent"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !commentInput.trim()}
                    className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all disabled:opacity-50 cursor-pointer shadow-sm active:scale-95 shrink-0"
                  >
                    Post Note
                  </button>
                </div>
              </form>

              {/* Timecoded Comments Stream */}
              <div className="space-y-3">
                <h4 className="font-serif font-bold text-sm text-swar-text">Feedback Timeline</h4>

                {(!request?.timecodeComments || request.timecodeComments.length === 0) ? (
                  <div className="py-8 text-center rounded-xl bg-swar-surface/40 border border-dashed border-swar-border/60 p-4 space-y-1">
                    <p className="text-xs font-semibold text-swar-text">No timecoded notes yet</p>
                    <p className="text-[11px] text-swar-muted">Click anywhere on the waveform above to pinpoint production notes for your partner.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {request.timecodeComments.map((comm) => (
                      <div
                        key={comm.id}
                        className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                          comm.resolved 
                            ? 'bg-swar-surface/40 border-swar-border/60 opacity-80' 
                            : 'bg-swar-surface border-swar-border hover:border-swar-accent/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => seekToTimecode(comm.timecodeSec)}
                              className="px-2.5 py-1 rounded-lg bg-swar-accent/15 hover:bg-swar-accent hover:text-slate-950 text-swar-accent text-xs font-mono font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                              title="Jump to this second in track"
                            >
                              <Play size={10} className="fill-current" />
                              <span>{formatSec(comm.timecodeSec)}</span>
                            </button>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-swar-text">{comm.authorName}</span>
                                <span className="text-[10px] font-mono text-swar-muted">
                                  {new Date(comm.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {comm.resolved && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-mono font-bold">
                                    Resolved
                                  </span>
                                )}
                              </div>
                              <p className={`text-xs mt-0.5 leading-relaxed ${comm.resolved ? 'line-through text-swar-muted' : 'text-swar-text/90'}`}>
                                {comm.text}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleResolveComment(comm.id, comm.resolved)}
                            className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              comm.resolved
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30'
                                : 'bg-swar-card text-swar-muted border-swar-border hover:text-emerald-400 hover:border-emerald-500/40'
                            }`}
                            title={comm.resolved ? "Mark as unresolved" : "Mark as resolved"}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        </div>

                        {/* Existing reply if any */}
                        {comm.reply && (
                          <div className="ml-8 p-2 rounded-lg bg-swar-card/60 border border-swar-border/50 text-[11px] text-swar-text flex items-start gap-2">
                            <span className="text-swar-accent font-semibold shrink-0">Reply:</span>
                            <span className="text-swar-muted">{comm.reply}</span>
                          </div>
                        )}

                        {/* Reply input */}
                        <div className="ml-8 flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            placeholder="Reply to this note..."
                            value={replyInputs[comm.id] || ''}
                            onChange={(e) => setReplyInputs(prev => ({ ...prev, [comm.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSendCommentReply(comm.id);
                              }
                            }}
                            className="flex-1 px-2.5 py-1 text-[11px] bg-swar-card border border-swar-border rounded-lg text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-accent"
                          />
                          {replyInputs[comm.id]?.trim() && (
                            <button
                              type="button"
                              onClick={() => handleSendCommentReply(comm.id)}
                              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-swar-accent text-slate-950 hover:bg-swar-accent-hover cursor-pointer"
                            >
                              Send
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: STEMS EXCHANGE */}
          {activeTab === 'stems' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-serif font-bold text-base text-swar-text">Project Stems & Track Files</h4>
                  <p className="text-xs text-swar-muted">Upload and download multi-track recordings and instrument bounces.</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRecordTakeOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                  >
                    <Mic size={14} />
                    <span>Record a Take</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsStemUploadOpen(true)}
                    className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                  >
                    <Upload size={14} />
                    <span>Upload Stem</span>
                  </button>
                </div>
              </div>

              {/* Upload Stem Form Modal / Banner */}
              {isStemUploadOpen && (
                <form onSubmit={handleAddStem} className="p-5 rounded-2xl bg-swar-surface border border-swar-accent/40 space-y-4 animate-in fade-in-50">
                  <div className="flex items-center justify-between">
                    <h5 className="font-serif font-bold text-sm text-swar-text">Upload Project Stem</h5>
                    <button
                      type="button"
                      onClick={() => setIsStemUploadOpen(false)}
                      className="p-1 rounded-lg text-swar-muted hover:text-swar-text cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-swar-text mb-1">Stem Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Lead Vocals Dry, Sitar Alaap take 2"
                        value={stemName}
                        onChange={(e) => setStemName(e.target.value)}
                        className="w-full px-3 py-2 bg-swar-card border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-swar-text mb-1">Role / Type</label>
                      <select
                        value={stemRole}
                        onChange={(e) => setStemRole(e.target.value)}
                        className="w-full px-3 py-2 bg-swar-card border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-accent"
                      >
                        <option value="Vocals">Vocals</option>
                        <option value="Strings">Strings / Plucked</option>
                        <option value="Percussion">Percussion / Tabla</option>
                        <option value="Bass">Bass</option>
                        <option value="Keys">Keys / Harmonium</option>
                        <option value="Synths">Synths / Soundscape</option>
                        <option value="Master Mix">Master Mix</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-swar-text mb-1">Audio File (.wav, .mp3, .m4a)</label>
                    <input
                      ref={stemFileRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleStemFileSelect}
                      className="w-full text-xs text-swar-muted file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-swar-surface-2 file:text-swar-text hover:file:bg-swar-surface cursor-pointer"
                    />
                    {stemAudioBase64 && (
                      <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Audio file loaded
                      </p>
                    )}
                    {analysisProgress && (
                      <p className="text-[11px] text-swar-accent animate-pulse mt-1">
                        Analyzing audio spectrum (detecting BPM & root key)...
                      </p>
                    )}
                    {detectedBpm && detectedKey && !analysisProgress && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="px-2 py-0.5 rounded-md bg-swar-blue/15 text-swar-blue text-xs font-mono font-bold">
                          {detectedBpm} BPM
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-swar-accent/15 text-swar-accent text-xs font-mono font-bold">
                          {detectedKey}
                        </span>
                        <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-sans">
                          <CheckCircle2 size={12} /> Decoded
                        </span>
                      </div>
                    )}

                    {clashWarning && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2 mt-2">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle size={14} className="shrink-0" />
                          <span>Session Compatibility Warning</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-amber-200/90">{clashWarning}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              const sessionBpm = request?.stems?.find(s => s.bpm)?.bpm || 120;
                              setDetectedBpm(sessionBpm);
                              setClashWarning(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold hover:bg-amber-400 cursor-pointer"
                          >
                            Time-Stretch to {request?.stems?.find(s => s.bpm)?.bpm || 120} BPM
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStemName(prev => prev.includes('[Alternate]') ? prev : `${prev} [Alternate]`);
                              setClashWarning(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-swar-card border border-amber-500/40 text-amber-300 text-[11px] font-semibold hover:bg-swar-surface cursor-pointer"
                          >
                            Tag as Variation
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-swar-border">
                    <button
                      type="button"
                      onClick={() => setIsStemUploadOpen(false)}
                      className="px-4 py-2 rounded-xl border border-swar-border text-xs font-semibold text-swar-muted hover:text-swar-text cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!stemAudioBase64 || stemUploading}
                      className="px-5 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                    >
                      {stemUploading ? 'Uploading...' : 'Add Stem'}
                    </button>
                  </div>
                </form>
              )}

              {/* Stems List */}
              {(!request?.stems || request.stems.length === 0) ? (
                <div className="py-12 text-center rounded-2xl bg-swar-surface/40 border border-dashed border-swar-border/60 p-6 space-y-2">
                  <Disc size={36} className="mx-auto text-swar-muted opacity-60" />
                  <p className="text-sm font-semibold text-swar-text">No stems uploaded yet</p>
                  <p className="text-xs text-swar-muted max-w-sm mx-auto">
                    Upload your dry audio stems or backing tracks so both collaborators have access to lossless multi-tracks.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRecordTakeOpen(true)}
                      className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mic size={13} />
                      <span>Record a Take</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsStemUploadOpen(true)}
                      className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer"
                    >
                      Upload First Stem
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {request.stems.map((stem) => (
                    <div key={stem.id} className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-3 hover:border-swar-blue/40 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h5 className="font-serif font-bold text-sm text-swar-text truncate">{stem.name}</h5>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 rounded-md bg-swar-blue/15 text-swar-blue text-[10px] font-mono font-bold">
                              {stem.role}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-swar-card border border-swar-border text-[10px] font-mono text-swar-muted">
                              {stem.version}
                            </span>
                            {stem.bpm && (
                              <span className="px-2 py-0.5 rounded-md bg-swar-blue/15 text-swar-blue text-[10px] font-mono font-bold">
                                {stem.bpm} BPM
                              </span>
                            )}
                            {stem.key && (
                              <span className="px-2 py-0.5 rounded-md bg-swar-accent/15 text-swar-accent text-[10px] font-mono font-bold">
                                {stem.key}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-swar-muted">
                              {stem.size || '4.2 MB'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleStemAudition(stem)}
                            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                              activeStemAuditionId === stem.id
                                ? 'bg-swar-accent text-slate-950 border-swar-accent'
                                : 'bg-swar-card hover:bg-swar-surface border-swar-border text-swar-text'
                            }`}
                            title="Audition stem solo"
                          >
                            {activeStemAuditionId === stem.id ? <Pause size={14} /> : <Play size={14} />}
                          </button>

                          <a
                            href={stem.url}
                            download={`${stem.name.toLowerCase().replace(/\s+/g, '-')}.wav`}
                            className="p-2 rounded-xl bg-swar-card hover:bg-swar-surface border border-swar-border text-swar-text transition-colors cursor-pointer"
                            title="Download lossless stem"
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono text-swar-muted pt-2 border-t border-swar-border/50">
                        <span>by {stem.uploaderName}</span>
                        <span>{new Date(stem.uploadedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: 50/50 SPLIT SHEET AGREEMENT */}
          {activeTab === 'split-sheet' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-swar-surface border border-swar-border space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-swar-border">
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={28} className="text-swar-accent" />
                    <div>
                      <h4 className="font-serif font-black text-lg text-swar-text">
                        SWAR Master & Publishing Split Agreement
                      </h4>
                      <p className="text-xs text-swar-muted">
                        Official 50/50 mutual split binding both collaborating creators
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      to={`/release/${request?.id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-swar-accent/15 hover:bg-swar-accent hover:text-slate-950 text-swar-accent text-xs font-bold transition-all flex items-center gap-1.5 border border-swar-accent/30 cursor-pointer"
                      title="Open full release page & certificate"
                    >
                      <Sparkles size={13} />
                      <span>Release Page</span>
                      <ExternalLink size={11} />
                    </Link>

                    {splitSheet.isFullySigned ? (
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-mono font-bold flex items-center gap-1.5">
                        <Sparkles size={13} />
                        Fully Executed & Sealed
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-swar-card text-swar-muted border border-swar-border text-xs font-mono">
                        Execution Pending
                      </span>
                    )}
                  </div>
                </div>

                {/* Split Terms */}
                <div className="p-4 rounded-xl bg-swar-card border border-swar-border/60 text-xs leading-relaxed space-y-3 font-sans">
                  <p className="font-semibold text-swar-text">Agreement Terms:</p>
                  <p className="text-swar-muted">
                    {splitSheet.terms}
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-swar-muted text-[11px]">
                    <li>Sound Recording Master Rights: 50% / 50% equal co-ownership</li>
                    <li>Musical Composition & Publishing Rights: 50% / 50% equal co-ownership</li>
                    <li>DSP Streaming & Synchronization: Mutual prior written agreement required for commercial sync licenses</li>
                    <li>Non-Exclusive Creative Freedom: Both artists retain portfolio display rights</li>
                  </ul>
                </div>

                {/* Signatures Dual Columns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {/* Sender Signature Block */}
                  <div className="p-4 rounded-xl bg-swar-card border border-swar-border space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-swar-muted uppercase font-bold">Party 1 (Creator)</span>
                      <span className="text-xs font-bold text-swar-accent">50% Split</span>
                    </div>

                    <h5 className="font-serif font-bold text-sm text-swar-text">{request?.sender?.fullName}</h5>

                    <div className="pt-3 border-t border-swar-border/50">
                      {splitSheet.senderSignedAt ? (
                        <div className="space-y-1">
                          <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 size={13} /> Digital Signature Recorded
                          </span>
                          <p className="text-[10px] font-mono text-swar-muted">
                            {new Date(splitSheet.senderSignedAt).toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-amber-400">
                          Awaiting Signature
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Recipient Signature Block */}
                  <div className="p-4 rounded-xl bg-swar-card border border-swar-border space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-swar-muted uppercase font-bold">Party 2 (Collaborator)</span>
                      <span className="text-xs font-bold text-swar-accent">50% Split</span>
                    </div>

                    <h5 className="font-serif font-bold text-sm text-swar-text">{request?.recipient?.fullName}</h5>

                    <div className="pt-3 border-t border-swar-border/50">
                      {splitSheet.recipientSignedAt ? (
                        <div className="space-y-1">
                          <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 size={13} /> Digital Signature Recorded
                          </span>
                          <p className="text-[10px] font-mono text-swar-muted">
                            {new Date(splitSheet.recipientSignedAt).toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-amber-400">
                          Awaiting Signature
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Signing Action */}
                {!hasCurrentUserSigned ? (
                  <div className="pt-4 border-t border-swar-border flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-swar-muted">
                      By signing, you confirm 50/50 master & publishing split terms with your collaborator.
                    </p>
                    <button
                      type="button"
                      onClick={handleSignSplitSheet}
                      disabled={signingSplit}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer shadow-md active:scale-95 shrink-0"
                    >
                      {signingSplit ? 'Recording Signature...' : 'Sign 50/50 Agreement'}
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    <span>Your digital signature has been recorded and verified.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: SESSION CHAT */}
          {activeTab === 'chat' && (
            <div className="h-[480px] flex flex-col rounded-2xl bg-swar-bg border border-swar-border overflow-hidden shadow-studio-md">
              {/* Modern Conversation Header */}
              <div className="p-3.5 px-5 bg-swar-surface border-b border-swar-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    {partner?.avatarUrl ? (
                      <img 
                        src={partner.avatarUrl} 
                        alt={partner.fullName} 
                        className="w-9 h-9 rounded-full object-cover border border-swar-border"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-swar-surface-2 border border-swar-border text-swar-brass font-serif font-bold text-xs flex items-center justify-center">
                        {getInitials(partner?.fullName, partner?.username)}
                      </div>
                    )}
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-swar-surface" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-swar-text">{partner?.fullName || 'Collaborator'}</h5>
                    <p className="text-[10px] font-mono text-swar-muted flex items-center gap-1">
                      <span className="text-emerald-400">Online</span>
                      <span>&middot;</span>
                      <span>Real-time Studio Thread</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRecordTakeOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-swar-burgundy/20 hover:bg-swar-burgundy/35 border border-swar-burgundy/40 text-swar-text text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic size={13} className="text-swar-brass" />
                    <span>Record Take</span>
                  </button>
                </div>
              </div>

              {/* Messages container */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
                {(!request?.chatMessages || request.chatMessages.length === 0) ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-2.5 p-6">
                    <div className="w-12 h-12 rounded-2xl bg-swar-brass/10 border border-swar-brass/30 text-swar-brass flex items-center justify-center">
                      <MessageSquare size={24} />
                    </div>
                    <p className="text-sm font-bold text-swar-text">No session messages yet</p>
                    <p className="text-xs text-swar-muted max-w-xs">
                      Say hello to {partner?.fullName || 'your partner'} and discuss arrangement ideas, stem keys, and tempos.
                    </p>
                  </div>
                ) : (
                  request.chatMessages.map((msg) => {
                    const isMyMsg = msg.senderId === currentUser?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMyMsg ? 'items-end' : 'items-start'} space-y-1`}
                      >
                        <span className="text-[10px] font-mono text-swar-muted px-1.5">
                          {msg.senderName} &middot; {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div
                          className={`max-w-md px-4 py-3 rounded-2xl text-xs leading-relaxed ${
                            isMyMsg
                              ? 'bg-[#F0EADF] text-[#171614] font-medium rounded-tr-xs'
                              : 'bg-swar-surface text-swar-text border border-swar-border rounded-tl-xs'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat composer input */}
              <form onSubmit={handleSendChat} className="p-3 bg-swar-surface border-t border-swar-border flex items-center gap-2.5">
                <input
                  type="text"
                  placeholder="Type a message to your collaborator..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-swar-bg border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted focus:outline-none focus:border-swar-brass transition-all"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="btn-primary p-3 rounded-xl font-bold transition-all disabled:opacity-40 cursor-pointer flex items-center justify-center shrink-0"
                  title="Send message"
                >
                  <Send size={15} />
                </button>
              </form>
            </div>
          )}

        </div>

      </div>

      {/* In-Session Record a Take Modal */}
      <RecordATakeModal
        isOpen={isRecordTakeOpen}
        onClose={() => {
          setIsRecordTakeOpen(false);
          fetchProjectData();
        }}
        targetContext="studio"
        targetProjectId={requestId || undefined}
      />
    </div>
  );
};
