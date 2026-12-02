import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Download, 
  Upload, 
  Trophy, 
  CheckCircle2, 
  FileAudio, 
  Sparkles, 
  Heart,
  Clock,
  Layers,
  Share2,
  AlertCircle,
  Mic
} from 'lucide-react';
import { stageService } from '../stageService';
import { Challenge, Entry } from '../types';
import { CountdownTimer } from '../components/CountdownTimer';
import { EntryCard } from '../components/EntryCard';
import { Podium, PodiumItem } from '../components/Podium';
import { BadgePill } from '../components/BadgePill';
import { SubmitEntryModal } from '../components/SubmitEntryModal';
import { RecordATakeModal } from '../../../components/audio/RecordATakeModal';
import { useAudioEngine } from '../../../context/AudioContext';
import { useToast } from '../../../components/common/Toast';

export const ChallengeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [recordTakeOpen, setRecordTakeOpen] = useState(false);
  const [activePlayingEntryId, setActivePlayingEntryId] = useState<string | null>(null);

  // Global audio engine
  const { playStem, stopStem, isStemPlaying, activeTrackId } = useAudioEngine();

  const loadChallengeData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await stageService.getChallengeById(id);
      if (data) {
        setChallenge(data.challenge);
        setEntries(data.entries);
      }
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChallengeData();
  }, [id]);

  const handleTogglePlay = (entry: Entry) => {
    if (activePlayingEntryId === entry.id) {
      stopStem();
      setActivePlayingEntryId(null);
    } else {
      setActivePlayingEntryId(entry.id);
      playStem(entry.id, entry.title);
    }
  };

  const handleDownloadStems = () => {
    showToast(`Downloading ${challenge?.stemPackName || 'Stem Pack'} (${challenge?.stemPackSize || '24-bit WAV'})...`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-swar-bg text-swar-text flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-swar-marigold border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-swar-muted">Loading challenge details...</p>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="min-h-screen bg-swar-bg text-swar-text flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-md p-8 rounded-3xl bg-swar-card border border-swar-border">
          <AlertCircle size={36} className="mx-auto text-swar-muted" />
          <h2 className="font-serif font-bold text-xl">Challenge Not Found</h2>
          <p className="text-xs text-swar-muted">The requested challenge may have ended or been moved.</p>
          <Link
            to="/stage/challenges"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-swar-blue text-swar-blue hover:bg-swar-blue/10 text-xs font-semibold transition-all"
          >
            <ArrowLeft size={14} />
            <span>Back to Challenges</span>
          </Link>
        </div>
      </div>
    );
  }

  const isLive = challenge.status === 'LIVE';
  const isPast = challenge.status === 'PAST';

  // Podium items if winners exist
  const podiumItems: PodiumItem[] = (challenge.winners || []).map(w => ({
    rank: w.rank,
    id: w.artistId,
    name: w.artistName,
    username: w.artistUsername,
    avatarUrl: w.avatarUrl,
    subtitle: w.entryTitle,
    points: w.pointsWon,
    audioUrl: w.audioUrl
  }));

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        
        {/* Navigation Breadcrumb */}
        <div>
          <Link
            to="/stage/challenges"
            className="inline-flex items-center gap-2 text-xs font-semibold text-swar-muted hover:text-swar-marigold transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Sound Challenges</span>
          </Link>
        </div>

        {/* Hero Banner Card */}
        <section className="relative overflow-hidden rounded-3xl bg-swar-card border border-swar-border shadow-xl">
          <div className="relative h-64 sm:h-80 w-full overflow-hidden">
            <img
              src={challenge.coverUrl}
              alt={challenge.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />

            <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-end text-white space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md font-mono text-xs font-bold uppercase tracking-wider text-white border border-white/20">
                  {challenge.genre} • {challenge.instrument}
                </span>

                {isLive ? (
                  <span className="px-3 py-1 rounded-full bg-swar-marigold text-white font-mono text-xs font-bold shadow-md animate-pulse">
                    Live Sprint
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-slate-500/30 text-slate-200 font-mono text-xs font-bold border border-slate-400/30">
                    Challenge Ended
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                {challenge.title}
              </h1>

              <p className="text-xs sm:text-sm text-white/80 font-sans max-w-2xl leading-relaxed">
                {challenge.tagline}
              </p>
            </div>
          </div>

          {/* Quick Stats Bar below cover */}
          <div className="p-6 bg-swar-card border-t border-swar-border grid grid-cols-2 sm:grid-cols-4 gap-4 text-center sm:text-left">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted block">Reward</span>
              <div className="flex items-center gap-1.5 mt-0.5 justify-center sm:justify-start">
                <Trophy size={14} className="text-swar-marigold" />
                <span className="font-mono font-bold text-xs sm:text-sm text-swar-text">
                  +{challenge.reward.points} pts
                </span>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted block">Badge</span>
              <div className="mt-0.5 flex justify-center sm:justify-start">
                <BadgePill badge={challenge.reward.badge} size="sm" showPoints={false} />
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted block">Submissions</span>
              <span className="font-mono font-bold text-xs sm:text-sm text-swar-text mt-0.5 block">
                {challenge.entriesCount} tracks
              </span>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted block">Peer Votes</span>
              <span className="font-mono font-bold text-xs sm:text-sm text-swar-text mt-0.5 block">
                {challenge.votesCount} votes
              </span>
            </div>
          </div>
        </section>

        {/* Main Content Grid: Left Brief + Right Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Brief, Rules, Stem Pack */}
          <div className="lg:col-span-8 space-y-8">
            {/* The Creative Brief */}
            <section className="p-6 sm:p-8 rounded-3xl bg-swar-card border border-swar-border shadow-xs space-y-4">
              <h2 className="font-serif font-black text-xl sm:text-2xl text-swar-text">
                The Creative Brief
              </h2>
              <p className="text-sm text-swar-muted font-sans leading-relaxed whitespace-pre-line">
                {challenge.brief}
              </p>
            </section>

            {/* Prompt Rules */}
            <section className="p-6 sm:p-8 rounded-3xl bg-swar-card border border-swar-border shadow-xs space-y-4">
              <h2 className="font-serif font-black text-xl sm:text-2xl text-swar-text">
                Rules & Submission Guidelines
              </h2>
              <ul className="space-y-3">
                {challenge.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-swar-muted">
                    <CheckCircle2 size={16} className="text-swar-marigold flex-shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Downloadable Stem Pack Card */}
            {challenge.stemPackName && (
              <section className="p-6 sm:p-7 rounded-3xl bg-swar-card border border-swar-border/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-swar-marigold/15 text-swar-marigold flex items-center justify-center flex-shrink-0">
                    <FileAudio size={24} />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base text-swar-text">
                      {challenge.stemPackName}
                    </h3>
                    <p className="text-xs text-swar-muted font-mono">
                      {challenge.stemCount} raw multi-tracks • {challenge.stemPackSize} • 24-bit 48kHz WAV
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleDownloadStems}
                  className="px-5 py-2.5 rounded-full bg-swar-surface hover:bg-swar-marigold/10 border border-swar-border hover:border-swar-marigold text-xs font-semibold text-swar-text transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95"
                >
                  <Download size={14} className="text-swar-marigold" />
                  <span>Download Stems</span>
                </button>
              </section>
            )}
          </div>

          {/* Right Column: Sticky Action & Countdown Panel */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Live Countdown & CTAs */}
            <div className="p-6 rounded-3xl bg-swar-card border border-swar-border shadow-lg space-y-5">
              <CountdownTimer 
                targetDate={challenge.endDate} 
                label={isLive ? 'Submissions close in' : 'Status'}
              />

              {isLive ? (
                <div className="space-y-3">
                  <button
                    onClick={() => setSubmitModalOpen(true)}
                    className="w-full py-3.5 px-6 rounded-full bg-swar-accent text-slate-950 font-bold text-xs tracking-wide shadow-md hover:bg-swar-accent-hover transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Upload size={15} />
                    <span>Submit Your Entry</span>
                  </button>

                  <button
                    onClick={() => setRecordTakeOpen(true)}
                    className="w-full py-3 px-6 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 font-bold text-xs tracking-wide shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Mic size={15} />
                    <span>Record a Take</span>
                  </button>

                  <p className="text-[11px] text-center text-swar-muted">
                    Submissions are immediately live for peer voting.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-swar-surface border border-swar-border text-center text-xs text-swar-muted">
                  This challenge has concluded. Winners are listed below.
                </div>
              )}
            </div>

            {/* Spotlight Perk */}
            <div className="p-5 rounded-3xl bg-swar-surface/60 border border-swar-border text-xs space-y-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-swar-marigold font-bold block">
                Top Placement Perks
              </span>
              <p className="text-swar-muted leading-relaxed">
                {challenge.reward.spotlight}
              </p>
            </div>
          </div>
        </div>

        {/* Winners Section (if challenge is PAST) */}
        {isPast && challenge.winners && challenge.winners.length > 0 && (
          <section className="rounded-3xl bg-swar-card border border-swar-border p-6 sm:p-10 shadow-lg space-y-6">
            <div className="text-center space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-widest text-swar-marigold font-bold">
                Official Results
              </span>
              <h2 className="font-serif font-black text-2xl sm:text-3xl text-swar-text">
                Challenge Winners
              </h2>
            </div>

            <Podium
              items={podiumItems}
              playingId={activePlayingEntryId}
              onPlayAudio={(item) => {
                if (activePlayingEntryId === item.id) {
                  stopStem();
                  setActivePlayingEntryId(null);
                } else {
                  setActivePlayingEntryId(item.id);
                  playStem(item.id, item.subtitle || item.name);
                }
              }}
            />
          </section>
        )}

        {/* Submissions & Peer Voting Grid */}
        <section className="space-y-6 pt-6 border-t border-swar-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif font-black text-2xl sm:text-3xl text-swar-text">
                Entries & Peer Voting ({entries.length})
              </h2>
              <p className="text-xs text-swar-muted font-sans mt-0.5">
                Listen to submissions from independent musicians across India and cast your vote.
              </p>
            </div>

            {isLive && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={() => setRecordTakeOpen(true)}
                  className="px-4 py-2.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic size={13} />
                  <span>Record a Take</span>
                </button>
                <button
                  onClick={() => setSubmitModalOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload size={13} />
                  <span>Submit Track</span>
                </button>
              </div>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="py-16 text-center rounded-3xl bg-swar-card border border-swar-border p-8 space-y-3 max-w-md mx-auto">
              <FileAudio size={36} className="mx-auto text-swar-muted/40" />
              <h3 className="font-serif font-bold text-lg text-swar-text">
                Be the first to submit
              </h3>
              <p className="text-xs text-swar-muted">
                Download the stem pack and drop your interpretation here to lead the voting leaderboard.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  onClick={() => setRecordTakeOpen(true)}
                  className="px-4 py-2 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic size={13} />
                  <span>Record a Take</span>
                </button>
                <button
                  onClick={() => setSubmitModalOpen(true)}
                  className="px-5 py-2 rounded-full bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all cursor-pointer"
                >
                  Submit Entry Now
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {entries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  isPlaying={activePlayingEntryId === entry.id}
                  onTogglePlay={handleTogglePlay}
                  showRank={isPast}
                  onVoteSuccess={() => {
                    // Update entry votes locally
                    setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, votesCount: e.votesCount + 1, hasVoted: true } : e));
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Submit Entry Modal */}
      <SubmitEntryModal
        challenge={challenge}
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onSuccess={loadChallengeData}
      />

      {/* Record a Take Modal */}
      <RecordATakeModal
        isOpen={recordTakeOpen}
        onClose={() => {
          setRecordTakeOpen(false);
          loadChallengeData();
        }}
        targetContext="challenge"
        targetChallengeId={challenge.id}
      />
    </div>
  );
};
