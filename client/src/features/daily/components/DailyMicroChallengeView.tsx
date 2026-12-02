import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Upload, 
  FileText, 
  Sparkles, 
  Clock, 
  ThumbsUp, 
  CheckCircle2, 
  AlertCircle, 
  Share2, 
  Music, 
  Layers, 
  Hash,
  Send
} from 'lucide-react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { DailyMicroChallenge, DailyEntry } from '../../../../../shared/types';

interface DailyMicroChallengeViewProps {
  challenge: DailyMicroChallenge | null;
  genre: string;
  hasSubmittedToday: boolean;
  onEntrySubmitted: (entry: DailyEntry) => void;
}

export const DailyMicroChallengeView: React.FC<DailyMicroChallengeViewProps> = ({
  challenge,
  genre,
  hasSubmittedToday,
  onEntrySubmitted
}) => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [submissionType, setSubmissionType] = useState<'audio' | 'text'>('audio');
  const [textContent, setTextContent] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Audio Playback state for gallery
  const [playingEntryId, setPlayingEntryId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // MediaRecorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);

  // 24h Deadline Countdown
  const [timeRemaining, setTimeRemaining] = useState('');

  useEffect(() => {
    if (!challenge) return;

    const updateCountdown = () => {
      const deadlineMs = new Date(challenge.deadline).getTime();
      const nowMs = Date.now();
      const diff = deadlineMs - nowMs;

      if (diff <= 0) {
        setTimeRemaining('Challenge Ended');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeRemaining(`${hours}h ${mins}m ${secs}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [challenge?.deadline]);

  // Load peer entries
  const loadEntries = async () => {
    if (!challenge) return;
    setLoadingEntries(true);
    try {
      const data = await api.dailyGetChallengeEntries(challenge.id);
      setEntries(data);
    } catch (err) {
      console.error('Failed to load challenge entries:', err);
    } finally {
      setLoadingEntries(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [challenge?.id]);

  // Audio Recording handlers
  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          setAudioUrl(reader.result as string);
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => {
          if (prev >= 60) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      setError('Microphone access denied or not available. You can submit via text or upload an audio file instead.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setError('Audio file size exceeds 15MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setAudioUrl(event.target?.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge || isSubmitting) return;

    if (submissionType === 'audio' && !audioUrl) {
      setError('Please record or upload your audio first.');
      return;
    }
    if (submissionType === 'text' && !textContent.trim()) {
      setError('Please write your creative submission first.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await api.dailySubmitChallengeEntry(challenge.id, {
        audioUrl: submissionType === 'audio' ? audioUrl : undefined,
        textContent: submissionType === 'text' ? textContent.trim() : undefined,
        type: submissionType
      });

      setSuccessMsg('Your creative prompt entry was submitted! +25 Points earned.');
      setAudioUrl('');
      setTextContent('');
      if (res?.entry) {
        onEntrySubmitted(res.entry);
        setEntries(prev => [res.entry, ...prev]);
      }
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVote = async (entryId: string) => {
    if (!user) {
      alert('Please sign in to vote for community submissions.');
      return;
    }

    try {
      const res = await api.dailyVoteEntry(entryId);
      setEntries(prev => prev.map(item => {
        if (item.id === entryId) {
          return {
            ...item,
            hasVoted: true,
            votesCount: res.newVotesCount
          };
        }
        return item;
      }));
    } catch (err: any) {
      alert(err.message || 'Could not vote');
    }
  };

  const togglePlayAudio = (id: string, url: string) => {
    if (playingEntryId === id) {
      audioPlayerRef.current?.pause();
      setPlayingEntryId(null);
    } else {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.play();
      setPlayingEntryId(id);
      audio.onended = () => setPlayingEntryId(null);
    }
  };

  if (!challenge) {
    return (
      <div className="bg-swar-card border border-swar-border rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-swar-surface text-swar-marigold flex items-center justify-center mx-auto">
          <Sparkles size={24} />
        </div>
        <div className="space-y-1">
          <h3 className="font-serif text-lg font-bold text-swar-text">Creative Spark In Transit</h3>
          <p className="text-xs text-swar-muted max-w-md mx-auto">
            Today's {genre} micro-challenge prompt will be published shortly. Explore other active genre tabs above!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Challenge Hero Card */}
      <div className="bg-swar-card border border-swar-border rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-swar-marigold/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-5 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-swar-accent text-slate-950 font-bold shadow-xs">
                {genre} Prompt
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-swar-surface border border-swar-border text-swar-muted">
                24-Hour Micro-Jam
              </span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-swar-surface border border-swar-border text-xs font-mono text-swar-text">
              <Clock size={13} className="text-swar-marigold" />
              <span>Ends in: <strong className="text-swar-marigold">{timeRemaining}</strong></span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-black text-swar-text leading-tight">
              {challenge.title}
            </h2>
            <p className="text-xs sm:text-sm text-swar-muted font-sans leading-relaxed">
              {challenge.instructions}
            </p>
          </div>

          {/* Constraints Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
            <div className="p-3 bg-swar-surface/60 border border-swar-border rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-mono text-swar-muted">MAX DURATION</div>
              <div className="text-xs font-bold text-swar-text">
                {challenge.constraints.durationMaxSec || 60} Seconds
              </div>
            </div>

            {challenge.constraints.keyOrRaga && (
              <div className="p-3 bg-swar-surface/60 border border-swar-border rounded-xl space-y-1">
                <div className="text-[10px] uppercase font-mono text-swar-muted">KEY / RAGA</div>
                <div className="text-xs font-bold text-swar-marigold">
                  {challenge.constraints.keyOrRaga}
                </div>
              </div>
            )}

            {challenge.constraints.language && (
              <div className="p-3 bg-swar-surface/60 border border-swar-border rounded-xl space-y-1">
                <div className="text-[10px] uppercase font-mono text-swar-muted">LANGUAGE</div>
                <div className="text-xs font-bold text-swar-text">
                  {challenge.constraints.language}
                </div>
              </div>
            )}

            <div className="p-3 bg-swar-surface/60 border border-swar-border rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-mono text-swar-muted">REWARD</div>
              <div className="text-xs font-bold text-emerald-400">
                +25 Pts & Streak
              </div>
            </div>
          </div>

          {challenge.constraints.notes && (
            <div className="p-3 bg-swar-marigold/10 border border-swar-marigold/20 rounded-xl text-xs text-swar-text/90 flex items-start gap-2">
              <Sparkles size={14} className="text-swar-marigold flex-shrink-0 mt-0.5" />
              <span><strong>Creative Tip:</strong> {challenge.constraints.notes}</span>
            </div>
          )}
        </div>
      </div>

      {/* Submission Box */}
      <div className="bg-swar-card border border-swar-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-swar-border">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-swar-marigold" />
            <h3 className="font-serif text-base font-bold text-swar-text">Submit Your Take</h3>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-swar-surface border border-swar-border rounded-xl">
            <button
              type="button"
              onClick={() => setSubmissionType('audio')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                submissionType === 'audio'
                  ? 'bg-swar-marigold text-black font-bold shadow-2xs'
                  : 'text-swar-muted hover:text-swar-text'
              }`}
            >
              <Mic size={12} />
              <span>Audio (60s)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubmissionType('text')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                submissionType === 'text'
                  ? 'bg-swar-marigold text-black font-bold shadow-2xs'
                  : 'text-swar-muted hover:text-swar-text'
              }`}
            >
              <FileText size={12} />
              <span>Text / Lyrics</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-500 text-xs flex items-center gap-2">
            <CheckCircle2 size={15} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {submissionType === 'audio' ? (
            <div className="space-y-4">
              <div className="p-6 bg-swar-surface border border-swar-border rounded-xl text-center space-y-4">
                {audioUrl ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-3">
                      <audio controls src={audioUrl} className="w-full max-w-sm rounded-lg" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setAudioUrl('')}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Delete and re-record
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-center gap-4">
                      {isRecording ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="w-16 h-16 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg animate-pulse cursor-pointer hover:bg-rose-600 transition-transform"
                        >
                          <Square size={20} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          className="w-16 h-16 rounded-full bg-swar-marigold text-black flex items-center justify-center shadow-lg cursor-pointer hover:bg-swar-marigold-light transition-transform active:scale-95"
                        >
                          <Mic size={24} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-swar-text">
                        {isRecording ? `Recording... ${recordingDuration}s / 60s` : 'Tap microphone to record vocal or instrument phrase'}
                      </p>
                      <p className="text-[11px] text-swar-muted">
                        No studio required. Raw acoustic or voice memo is encouraged!
                      </p>
                    </div>

                    <div className="pt-2 text-xs text-swar-muted flex items-center justify-center gap-3">
                      <span>or upload audio file:</span>
                      <label className="px-3 py-1.5 rounded-lg bg-swar-card border border-swar-border hover:border-swar-marigold text-swar-text cursor-pointer flex items-center gap-1.5 text-xs">
                        <Upload size={12} />
                        <span>Choose MP3/WAV</span>
                        <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <textarea
                rows={5}
                placeholder="Write your lyrics, bandish, rhythmic bols, or poetry inspired by today's prompt..."
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                className="w-full px-4 py-3 bg-swar-surface border border-swar-border rounded-xl text-xs sm:text-sm text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || (submissionType === 'audio' && !audioUrl) || (submissionType === 'text' && !textContent.trim())}
              className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Send size={14} />
              <span>{isSubmitting ? 'Publishing Take...' : 'Submit to Community'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Peer Entries Gallery */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold text-swar-text flex items-center gap-2">
            <span>Community Takes</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-muted">
              {entries.length}
            </span>
          </h3>
          <span className="text-xs text-swar-muted font-sans">Vote for your favourite renditions</span>
        </div>

        {loadingEntries ? (
          <div className="p-8 text-center text-xs text-swar-muted">Loading takes...</div>
        ) : entries.length === 0 ? (
          <div className="bg-swar-card border border-swar-border rounded-2xl p-8 text-center space-y-2">
            <Music size={24} className="text-swar-muted mx-auto" />
            <p className="text-xs font-semibold text-swar-text">Be the first to respond!</p>
            <p className="text-[11px] text-swar-muted">Record or write your take above to inspire fellow musicians.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {entries.map(entry => (
              <div 
                key={entry.id}
                className="bg-swar-card border border-swar-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {entry.avatarUrl ? (
                      <img src={entry.avatarUrl} alt={entry.artistName} className="w-8 h-8 rounded-full border border-swar-border object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-swar-blue text-white flex items-center justify-center font-bold text-xs">
                        {entry.artistName?.slice(0, 2).toUpperCase() || 'SW'}
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-bold text-swar-text">{entry.artistName}</div>
                      <div className="text-[10px] text-swar-muted font-mono">@{entry.username}</div>
                    </div>
                  </div>

                  {/* Vote Button */}
                  <button
                    onClick={() => handleVote(entry.id)}
                    disabled={entry.isOwner || entry.hasVoted}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border cursor-pointer ${
                      entry.hasVoted
                        ? 'bg-swar-marigold text-black border-swar-marigold shadow-xs'
                        : entry.isOwner
                        ? 'bg-swar-surface text-swar-muted border-swar-border opacity-50 cursor-not-allowed'
                        : 'bg-swar-surface text-swar-text border-swar-border hover:border-swar-marigold/60'
                    }`}
                  >
                    <ThumbsUp size={12} className={entry.hasVoted ? 'fill-black' : ''} />
                    <span>{entry.votesCount || 0}</span>
                  </button>
                </div>

                {/* Content Render */}
                {entry.type === 'audio' && entry.content ? (
                  <div className="p-3 bg-swar-surface border border-swar-border rounded-xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => togglePlayAudio(entry.id, entry.content)}
                        className="w-8 h-8 rounded-full bg-swar-marigold text-black flex items-center justify-center hover:scale-105 transition-transform"
                      >
                        {playingEntryId === entry.id ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                      </button>
                      <span className="text-xs font-mono text-swar-text">Audio Clip</span>
                    </div>
                    <span className="text-[10px] font-mono text-swar-muted">
                      {new Date(entry.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text leading-relaxed font-sans whitespace-pre-wrap">
                    {entry.content}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
