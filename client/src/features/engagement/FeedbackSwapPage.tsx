import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Sparkles, 
  Play, 
  Pause, 
  CheckCircle2, 
  Star, 
  Upload, 
  Mic, 
  Clock, 
  AlertCircle,
  HelpCircle,
  TrendingUp,
  X
} from 'lucide-react';
import { FeedbackItem, PeerReview } from '../../../../shared/types';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';

export const FeedbackSwapPage: React.FC<{ isEmbedded?: boolean }> = ({ isEmbedded = false }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'POOL' | 'SUBMIT' | 'MY_REVIEWS'>('POOL');
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [userReviewsCount, setUserReviewsCount] = useState<number>(0);
  const [swapUnlocked, setSwapUnlocked] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  // Reviewing modal
  const [selectedTrackForReview, setSelectedTrackForReview] = useState<FeedbackItem | null>(null);
  const [mixRating, setMixRating] = useState(4);
  const [melodyRating, setMelodyRating] = useState(4);
  const [rhythmRating, setRhythmRating] = useState(4);
  const [reviewComments, setReviewComments] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Submission Form State
  const [submitTitle, setSubmitTitle] = useState('');
  const [submitGenre, setSubmitGenre] = useState('Classical fusion');
  const [submitAudioUrl, setSubmitAudioUrl] = useState('');
  const [submitDescription, setSubmitDescription] = useState('');
  const [isSubmittingTrack, setIsSubmittingTrack] = useState(false);

  // Audio Playback State for auditioning
  const [playingItemId, setPlayingItemId] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const loadFeedbackQueue = async () => {
    try {
      setLoading(true);
      const res = await api.engagementGetFeedbackSwap();
      setItems(res.items);
      setUserReviewsCount(res.userReviewsGivenCount);
      setSwapUnlocked(res.feedbackSwapUnlocked);
    } catch (err: any) {
      showToast(err.message || 'Failed to load feedback swap', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedbackQueue();
  }, [user?.id]);

  const togglePlayAudio = (item: FeedbackItem) => {
    if (playingItemId === item.id) {
      audioElRef.current?.pause();
      setPlayingItemId(null);
    } else {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      const audio = new Audio(item.audioUrl);
      audioElRef.current = audio;
      audio.play().catch(() => {});
      audio.onended = () => setPlayingItemId(null);
      setPlayingItemId(item.id);
    }
  };

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        setSubmitAudioUrl(reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a track for feedback', { type: 'error' });
      return;
    }
    if (!submitTitle.trim()) {
      showToast('Please provide a track title', { type: 'error' });
      return;
    }

    try {
      setIsSubmittingTrack(true);
      const audioToSubmit = submitAudioUrl || 'data:audio/mp3;base64,//feedback_sample_audio';
      const created = await api.engagementSubmitFeedbackTrack({
        title: submitTitle.trim(),
        genre: submitGenre,
        audioUrl: audioToSubmit,
        description: submitDescription.trim()
      });

      showToast('Track submitted! Review 2 tracks to boost yours to the front.', { type: 'success' });
      setItems([created, ...items]);
      setSubmitTitle('');
      setSubmitDescription('');
      setSubmitAudioUrl('');
      setActiveTab('POOL');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit track', { type: 'error' });
    } finally {
      setIsSubmittingTrack(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrackForReview || !reviewComments.trim()) {
      showToast('Please provide constructive comments', { type: 'error' });
      return;
    }

    try {
      setIsSubmittingReview(true);
      const updated = await api.engagementSubmitPeerReview(selectedTrackForReview.id, {
        ratings: {
          mix: mixRating,
          melodyOrRaga: melodyRating,
          rhythm: rhythmRating
        },
        comments: reviewComments.trim()
      });

      showToast('Review submitted! You earned +35 XP towards your level.', { type: 'success' });
      setItems(items.map((i) => (i.id === updated.id ? updated : i)));
      setUserReviewsCount((c) => c + 1);
      if (userReviewsCount + 1 >= 2) {
        setSwapUnlocked(true);
      }
      setSelectedTrackForReview(null);
      setReviewComments('');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit review', { type: 'error' });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const myTracks = user ? items.filter((i) => i.userId === user.id) : [];

  return (
    <div className={`${isEmbedded ? 'pb-8' : 'min-h-screen pb-24'} bg-[var(--bg)] text-[var(--text)] selection:bg-[var(--accent)] selection:text-black`}>
      {/* Header */}
      {!isEmbedded ? (
        <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-12 pb-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30">
                  <MessageSquare className="w-3.5 h-3.5" /> Peer critique engine
                </span>
                <span className="text-xs text-[var(--muted)]">Review two, get one</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--text)]">
                Feedback swap
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[var(--muted)] max-w-xl">
                Give constructive feedback to receive high-signal reviews. Review 2 member tracks to prioritize your production to the top of the collective queue.
              </p>
            </div>

            {/* User Swap Status Pill */}
            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-sm flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] flex items-center justify-center font-mono text-sm font-bold text-[var(--accent)]">
                {userReviewsCount}/2
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text)]">
                  {swapUnlocked ? 'Feedback swap active' : 'Reviews completed'}
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  {swapUnlocked
                    ? 'Your tracks are prioritized in the queue'
                    : `${Math.max(0, 2 - userReviewsCount)} more review needed to unlock boost`}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 mb-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="font-serif text-lg font-bold text-[var(--text)]">Feedback swap</h2>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Review two tracks to prioritize your own upload in the collective queue.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-[var(--surface-2)] px-4 py-2 rounded-xl border border-[var(--border)]">
            <span className="font-mono text-sm font-bold text-[var(--accent)]">{userReviewsCount}/2</span>
            <span className="text-xs text-[var(--text)] font-semibold">
              {swapUnlocked ? 'Priority queue active' : `${Math.max(0, 2 - userReviewsCount)} review${2 - userReviewsCount === 1 ? '' : 's'} to unlock`}
            </span>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-[var(--border)]">
          <div className="flex gap-2">
            {[
              { key: 'POOL', label: `Community Review Pool (${items.length})` },
              { key: 'SUBMIT', label: 'Submit My Track' },
              { key: 'MY_REVIEWS', label: `My Track Reviews (${myTracks.length})` }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wider transition-all border ${
                  activeTab === tab.key
                    ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy'
                    : 'bg-swar-surface text-swar-muted border-swar-border hover:text-swar-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: COMMUNITY REVIEW POOL */}
        {activeTab === 'POOL' && (
          <div className="space-y-4">
            {loading ? (
              <div className="py-20 text-center text-xs text-[var(--muted)] animate-pulse">
                Loading community review queue...
              </div>
            ) : items.length === 0 ? (
              <div className="py-16 text-center bg-swar-card border border-swar-border rounded-2xl p-8 max-w-md mx-auto space-y-3 shadow-studio-md">
                <MessageSquare className="w-10 h-10 text-swar-brass mx-auto opacity-70" />
                <h3 className="font-serif text-lg font-medium text-swar-text">The review queue is clear</h3>
                <p className="text-xs text-swar-muted">
                  Be the first to submit a piece for peer evaluation!
                </p>
                <button
                  onClick={() => setActiveTab('SUBMIT')}
                  className="btn-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Submit a Track
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => {
                  const isOwn = user?.id === item.userId;
                  const isPlaying = playingItemId === item.id;
                  const hasUserReviewed = (item.reviewsReceived || []).some((r) => r.reviewerId === user?.id);

                  return (
                    <div
                      key={item.id}
                      className="bg-swar-card border border-swar-border hover:border-swar-brass/50 rounded-2xl p-5 shadow-studio-sm flex flex-col justify-between space-y-4 transition-all"
                    >
                      <div>
                        {/* Header & Badges */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-swar-brass/10 border border-swar-brass/30 text-swar-brass">
                            {item.genre}
                          </span>

                          {item.reviewsGivenCount >= 2 && (
                            <span className="text-[10px] font-semibold text-swar-brass bg-swar-brass/10 px-2 py-0.5 rounded border border-swar-brass/25 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> Swap Boosted
                            </span>
                          )}
                        </div>

                        {/* Title & Artist */}
                        <h3 className="font-serif text-lg font-medium text-swar-text leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-swar-muted">
                          By <span className="text-swar-text font-semibold">{item.artistName}</span>
                        </p>

                        {item.description && (
                          <p className="text-xs text-swar-muted mt-2 italic line-clamp-2">
                            "{item.description}"
                          </p>
                        )}
                      </div>

                      {/* Footer: Audition & Review Action */}
                      <div className="pt-3 border-t border-swar-border flex items-center justify-between">
                        <button
                          onClick={() => togglePlayAudio(item)}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-swar-surface hover:border-swar-brass/50 text-xs font-semibold text-swar-text border border-swar-border transition-colors cursor-pointer"
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          {isPlaying ? 'Pause Audio' : 'Audition Track'}
                        </button>

                        {isOwn ? (
                          <span className="text-xs text-swar-muted font-mono">Your Track ({item.reviewsReceived?.length || 0} reviews)</span>
                        ) : hasUserReviewed ? (
                          <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              if (!user) {
                                showToast('Please sign in to review tracks', { type: 'error' });
                                return;
                              }
                              setSelectedTrackForReview(item);
                            }}
                            className="btn-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Review (+35 XP)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SUBMIT MY TRACK */}
        {activeTab === 'SUBMIT' && (
          <div className="max-w-xl mx-auto bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[var(--text)]">Submit Track for Peer Review</h2>
              <p className="text-xs text-[var(--muted)] mt-1">
                Share an unreleased sketch, mix, or raga performance to receive structured feedback from fellow musicians.
              </p>
            </div>

            <form onSubmit={handleSubmitTrack} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Track Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sitar & Drone in Yaman"
                  value={submitTitle}
                  onChange={(e) => setSubmitTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Genre / Tradition
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hindustani Classical, Sufi, Lo-fi"
                  value={submitGenre}
                  onChange={(e) => setSubmitGenre(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  What specific feedback are you seeking?
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. How does the low-end sit? Is the meend transition in the drut section natural?"
                  value={submitDescription}
                  onChange={(e) => setSubmitDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Audio File (MP3 / WAV)
                </label>
                <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-[var(--border)] bg-[var(--bg-2)] hover:border-[var(--accent)] cursor-pointer text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] transition-colors">
                  <Upload className="w-4 h-4 text-[var(--accent)]" />
                  <span>{submitAudioUrl ? 'Audio attached & ready' : 'Choose audio file or drop here'}</span>
                  <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('POOL')}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTrack}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 disabled:opacity-50"
                >
                  {isSubmittingTrack ? 'Submitting...' : 'Submit to Queue'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: MY TRACK REVIEWS */}
        {activeTab === 'MY_REVIEWS' && (
          <div className="space-y-6">
            {myTracks.length === 0 ? (
              <div className="py-16 text-center bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 max-w-md mx-auto space-y-2">
                <h3 className="font-serif text-lg font-medium text-[var(--text)]">You haven't submitted any tracks yet</h3>
                <p className="text-xs text-[var(--muted)]">Submit a track to receive peer reviews!</p>
              </div>
            ) : (
              myTracks.map((item) => (
                <div key={item.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <div>
                      <h3 className="font-serif text-xl font-medium text-[var(--text)]">{item.title}</h3>
                      <p className="text-xs text-[var(--muted)]">{item.genre} • {item.reviewsReceived?.length || 0} reviews received</p>
                    </div>
                  </div>

                  {item.reviewsReceived?.length === 0 ? (
                    <p className="text-xs text-[var(--muted)] italic py-2">
                      No peer reviews on this track yet. (Review 2 tracks to boost yours to the top!)
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {item.reviewsReceived.map((rev) => (
                        <div key={rev.id} className="p-4 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[var(--text)]">{rev.reviewerName}</span>
                            <span className="text-[10px] font-mono text-[var(--muted)]">
                              Mix: {rev.ratings.mix}★ • Melody: {rev.ratings.melodyOrRaga}★ • Rhythm: {rev.ratings.rhythm}★
                            </span>
                          </div>
                          <p className="text-xs text-[var(--muted)] leading-relaxed">
                            "{rev.comments}"
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* PEER REVIEW SUBMISSION MODAL */}
      <AnimatePresence>
        {selectedTrackForReview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="font-serif text-xl font-medium text-[var(--text)]">Review "{selectedTrackForReview.title}"</h3>
                  <p className="text-xs text-[var(--muted)]">Artist: {selectedTrackForReview.artistName}</p>
                </div>
                <button
                  onClick={() => setSelectedTrackForReview(null)}
                  className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitReview} className="space-y-4">
                {/* 3 Rating Rubrics */}
                <div className="space-y-3 p-4 rounded-2xl bg-[var(--bg-2)] border border-[var(--border)]">
                  <div>
                    <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                      <span>Mix & Balance</span>
                      <span className="font-bold text-[var(--accent)]">{mixRating} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={mixRating}
                      onChange={(e) => setMixRating(Number(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                      <span>Melody & Raga Nuance</span>
                      <span className="font-bold text-[var(--accent)]">{melodyRating} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={melodyRating}
                      onChange={(e) => setMelodyRating(Number(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                      <span>Taal, Rhythm & Timing</span>
                      <span className="font-bold text-[var(--accent)]">{rhythmRating} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rhythmRating}
                      onChange={(e) => setRhythmRating(Number(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                    Constructive Feedback & Notes *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Offer specific constructive advice on harmony, instrument presence, tempo, or feel..."
                    value={reviewComments}
                    onChange={(e) => setReviewComments(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> +35 XP upon submitting
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTrackForReview(null)}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 disabled:opacity-50"
                    >
                      {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default FeedbackSwapPage;