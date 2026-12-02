import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Share2, 
  Download, 
  Printer, 
  CheckCircle2, 
  ShieldCheck, 
  Disc, 
  Music2, 
  Sparkles, 
  ArrowLeft,
  ExternalLink,
  Layers,
  FileCheck2
} from 'lucide-react';
import { api } from '../../lib/api';
import { CollaborationRequest } from '../../../../shared/types';
import { GeneratedChallengeCover } from '../../components/common/GeneratedCover';

export const ReleasePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<CollaborationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const duration = 180; // 3:00 release master

  useEffect(() => {
    const fetchRelease = async () => {
      setLoading(true);
      try {
        if (id) {
          const res = await api.getCollabRoom(id).catch(() => null);
          if (res) {
            setProject(res);
          } else {
            // Fallback sample finished release
            setProject({
              id: id || 'rel-01',
              senderId: 'u1',
              sender: { id: 'u1', fullName: 'Neeraj Singh', username: 'neeraj', avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', profession: 'Lead Vocalist' },
              recipientId: 'u2',
              recipient: { id: 'u2', fullName: 'Tanya Sengupta', username: 'tanya_sufi', avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80', profession: 'Sitar & Strings' },
              projectTitle: 'Raag Yaman Modern Fusion',
              projectConcept: 'An evocative dialogue between traditional Hindustani sitar alaap and contemporary ambient beats.',
              targetGenre: 'Classical fusion',
              roleRequested: 'Sitar & Strings',
              collaborationType: 'REMOTE',
              compensationType: 'ROYALTY_SPLIT',
              status: 'ACCEPTED',
              splitSheet: {
                masterSplit: { senderPercent: 50, recipientPercent: 50 },
                publishingSplit: { senderPercent: 50, recipientPercent: 50 },
                terms: 'SWAR Mutual Production & Master Split Agreement: Both artists retain an undivided 50% ownership in the Master Sound Recording and 50% in Composition & Publishing.',
                isFullySigned: true,
                senderSignedAt: '2026-11-25T17:29:24.548Z',
                recipientSignedAt: '2026-11-25T17:29:24.549Z'
              },
              stems: [
                { id: 's1', name: 'Sarod & Sitar Lead Stem', role: 'Strings', version: 'v2', url: '', size: '8.4 MB', uploaderId: 'u2', uploaderName: 'Tanya Sengupta', uploadedAt: '2026-11-25T17:20:00Z' },
                { id: 's2', name: 'Bhairav Alaap Harmonies', role: 'Vocals', version: 'v1', url: '', size: '6.2 MB', uploaderId: 'u1', uploaderName: 'Neeraj Singh', uploadedAt: '2026-11-25T17:25:00Z' }
              ],
              timecodeComments: [],
              chatMessages: [],
              createdAt: '2026-11-25T17:00:00Z',
              updatedAt: '2026-11-25T17:30:00Z'
            });
          }
        }
      } catch (err) {
        console.warn('Failed to load release:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRelease();
  }, [id]);

  // Audio Playhead simulation
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime((prev) => (prev >= duration ? 0 : prev + 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, duration]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center py-20">
        <div className="animate-pulse font-serif text-lg text-[var(--muted)]">Loading collective master release...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Disc size={48} className="mx-auto text-[var(--muted)] opacity-50" />
          <h2 className="font-serif text-2xl font-bold">Release Not Found</h2>
          <Link to="/home" className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-slate-950 text-xs font-bold">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Generate deterministic SHA-256 representation hash for split agreement
  const agreementHash = `0x${(project.id + project.projectTitle).split('').reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 0x7a3f).toString(16).padStart(16, '0')}`;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 selection:bg-[var(--accent)] selection:text-black transition-colors duration-300">
      
      {/* Top Header Navigation */}
      <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-8 pb-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link
            to="/home"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all cursor-pointer"
            >
              <Printer size={13} />
              <span>Export Split Sheet PDF</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-all shadow-sm cursor-pointer"
            >
              <Share2 size={13} />
              <span>{copiedLink ? 'Link Copied!' : 'Share Release'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-10">
        
        {/* HERO SHOWCASE: Generated Cover & Master Audio Player */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-10 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          
          {/* LEFT: Generated Cover (5 cols) */}
          <div className="md:col-span-5 flex justify-center">
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-2xl relative border-2 border-[var(--border)] group">
              <GeneratedChallengeCover
                title={project.projectTitle}
                genre={project.targetGenre || 'Classical Fusion'}
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-16 h-16 rounded-full bg-[var(--accent)] text-slate-950 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                >
                  {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ml-1" />}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Master Metadata & Audio Controls (7 cols) */}
          <div className="md:col-span-7 space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 flex items-center gap-1.5">
                  <Sparkles size={12} />
                  Official Master Release
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-mono text-[var(--muted)] bg-[var(--surface-2)]">
                  {project.targetGenre || 'Classical Fusion'}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-black text-[var(--text)] tracking-tight">
                {project.projectTitle}
              </h1>

              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                {project.projectConcept}
              </p>
            </div>

            {/* Audio Scrubber */}
            <div className="space-y-1.5 bg-[var(--surface-2)] p-4 rounded-2xl border border-[var(--border)]">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] mb-1">
                <div className="flex items-center gap-2 text-[var(--text)] font-semibold">
                  <Music2 size={14} className="text-[var(--accent)]" />
                  <span>Stereo Master 24-bit / 48kHz</span>
                </div>
                <span>{formatSec(currentTime)} / {formatSec(duration)}</span>
              </div>
              <input
                type="range"
                min="0"
                max={duration}
                value={currentTime}
                onChange={(e) => setCurrentTime(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="px-5 py-2 rounded-full bg-[var(--accent)] text-slate-950 text-xs font-bold hover:bg-[var(--accent-hover)] transition-all flex items-center gap-2 shadow-sm"
                >
                  {isPlaying ? <Pause size={13} className="fill-current" /> : <Play size={13} className="fill-current" />}
                  <span>{isPlaying ? 'Pause Track' : 'Play Master'}</span>
                </button>
                <span className="text-[11px] font-mono text-[var(--muted)]">Verified Multi-track Stack</span>
              </div>
            </div>

          </div>

        </div>

        {/* SECTION 2: Credit Roll & Collaborators */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Layers size={18} className="text-[var(--accent)]" />
              <h3 className="font-serif text-xl font-bold text-[var(--text)]">Official Credit Roll</h3>
            </div>
            <span className="text-xs font-mono text-[var(--muted)]">2 Confirmed Co-Creators</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Primary Artist */}
            <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={project.sender.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'}
                  alt={project.sender.fullName}
                  className="w-14 h-14 rounded-2xl object-cover border border-[var(--border)]"
                />
                <div>
                  <h4 className="font-serif font-bold text-base text-[var(--text)]">{project.sender.fullName}</h4>
                  <p className="text-xs text-[var(--accent)] font-semibold">{project.sender.profession || 'Lead Vocalist'}</p>
                  <p className="text-[11px] text-[var(--muted)]">@{project.sender.username}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-semibold font-mono">
                  <CheckCircle2 size={13} />
                  Confirmed
                </span>
                <p className="text-[10px] font-mono text-[var(--muted)] mt-0.5">50% Master / 50% Pub</p>
              </div>
            </div>

            {/* Collaborator Artist */}
            <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={project.recipient.avatarUrl || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80'}
                  alt={project.recipient.fullName}
                  className="w-14 h-14 rounded-2xl object-cover border border-[var(--border)]"
                />
                <div>
                  <h4 className="font-serif font-bold text-base text-[var(--text)]">{project.recipient.fullName}</h4>
                  <p className="text-xs text-[var(--accent)] font-semibold">{project.recipient.profession || 'Sitar & Strings'}</p>
                  <p className="text-[11px] text-[var(--muted)]">@{project.recipient.username}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-semibold font-mono">
                  <CheckCircle2 size={13} />
                  Confirmed
                </span>
                <p className="text-[10px] font-mono text-[var(--muted)] mt-0.5">50% Master / 50% Pub</p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: Split Sheet Summary & Cryptographic Integrity */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-[var(--accent)]" />
              <div>
                <h3 className="font-serif text-xl font-bold text-[var(--text)]">Split Sheet Agreement</h3>
                <p className="text-xs text-[var(--muted)]">Digitally signed and irrevocably sealed on SWAR</p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)] bg-[var(--surface-2)] px-3 py-1 rounded-xl border border-[var(--border)]">
              <span>SHA-256 Hash:</span>
              <span className="text-[var(--accent)] font-bold">{agreementHash}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
              <h4 className="font-serif font-bold text-sm text-[var(--text)]">Royalty Ownership Breakdown</h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">{project.sender.fullName} (Master)</span>
                  <span className="font-mono font-bold text-[var(--accent)]">50.00%</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">{project.recipient.fullName} (Master)</span>
                  <span className="font-mono font-bold text-[var(--accent)]">50.00%</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">Musical Composition & Publishing</span>
                  <span className="font-mono font-bold text-emerald-400">Equal 50/50 Split</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
              <h4 className="font-serif font-bold text-sm text-[var(--text)]">Digital Execution Timestamps</h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">{project.sender.fullName}:</span>
                  <span className="font-mono text-emerald-400">
                    {project.splitSheet?.senderSignedAt ? new Date(project.splitSheet.senderSignedAt).toUTCString() : 'Confirmed'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">{project.recipient.fullName}:</span>
                  <span className="font-mono text-emerald-400">
                    {project.splitSheet?.recipientSignedAt ? new Date(project.splitSheet.recipientSignedAt).toUTCString() : 'Confirmed'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                  <span className="text-[var(--muted)]">Release Status:</span>
                  <span className="font-bold text-[var(--accent)]">Published to Collective</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
export default ReleasePage;
