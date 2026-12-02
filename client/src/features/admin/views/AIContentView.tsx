import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  RefreshCw, 
  Play, 
  Sliders, 
  FileText, 
  ShieldAlert, 
  AlertTriangle, 
  DollarSign, 
  Cpu, 
  Calendar, 
  Clock, 
  Tag, 
  Layers,
  ChevronRight,
  Eye,
  X,
  Save,
  Check
} from 'lucide-react';
import { api } from '../../../lib/api';
import { DailyQuiz, DailyMicroChallenge, QuizQuestion, DailySettings, GenerationLog } from '../../../../../shared/types';

export const AIContentView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'queue' | 'settings' | 'logs'>('queue');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [quizzes, setQuizzes] = useState<DailyQuiz[]>([]);
  const [challenges, setChallenges] = useState<DailyMicroChallenge[]>([]);
  const [settings, setSettings] = useState<DailySettings | null>(null);
  const [tokenStats, setTokenStats] = useState<any>(null);
  const [logs, setLogs] = useState<GenerationLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Manual generation modal
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [genGenre, setGenGenre] = useState('Hindustani');
  const [genForce, setGenForce] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit Drawer
  const [editingQuiz, setEditingQuiz] = useState<DailyQuiz | null>(null);
  const [editingChallenge, setEditingChallenge] = useState<DailyMicroChallenge | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const queueData = await api.adminGetAIQueue(statusFilter);
      if (queueData) {
        setQuizzes(queueData.quizzes || []);
        setChallenges(queueData.challenges || []);
        if (queueData.settings) setSettings(queueData.settings);
        if (queueData.tokenStats) setTokenStats(queueData.tokenStats);
      }
    } catch (err: any) {
      console.error('Failed to load AI content queue:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    try {
      const data = await api.adminGetAILogs();
      if (data) {
        setLogs(data.logs || []);
        if (data.tokenStats) setTokenStats(data.tokenStats);
      }
    } catch (err) {
      console.error('Failed to load generation logs:', err);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'queue') {
      loadData();
    } else if (activeSubTab === 'logs') {
      loadLogs();
    } else if (activeSubTab === 'settings') {
      api.adminGetAISettings().then(res => {
        if (res) setSettings(res);
      }).catch(() => {});
    }
  }, [activeSubTab, statusFilter]);

  const handleApproveQuiz = async (id: string) => {
    try {
      await api.adminApproveQuiz(id);
      setActionMsg({ type: 'success', text: 'Quiz approved and published live!' });
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Approval failed' });
    }
  };

  const handleRejectQuiz = async (id: string) => {
    try {
      await api.adminRejectQuiz(id);
      setActionMsg({ type: 'success', text: 'Quiz rejected.' });
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Rejection failed' });
    }
  };

  const handleApproveChallenge = async (id: string) => {
    try {
      await api.adminApproveChallenge(id);
      setActionMsg({ type: 'success', text: 'Micro-Challenge approved and published live!' });
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Approval failed' });
    }
  };

  const handleRejectChallenge = async (id: string) => {
    try {
      await api.adminRejectChallenge(id);
      setActionMsg({ type: 'success', text: 'Micro-Challenge rejected.' });
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Rejection failed' });
    }
  };

  const handleTriggerGenerate = async () => {
    setIsGenerating(true);
    setActionMsg(null);
    try {
      await api.adminGenerateAIContent(genGenre, genForce);
      setActionMsg({ type: 'success', text: `Generated daily content for ${genGenre} successfully!` });
      setGenerateModalOpen(false);
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Generation failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBatchGenerate = async () => {
    setIsGenerating(true);
    try {
      await api.adminBatchGenerateAIContent(true);
      setActionMsg({ type: 'success', text: 'Triggered batch daily generation for all active genres.' });
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Batch generation failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      await api.adminUpdateAISettings(settings);
      setActionMsg({ type: 'success', text: 'AI Content configuration updated.' });
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Failed to update settings' });
    }
  };

  const handleSaveQuizEdit = async () => {
    if (!editingQuiz) return;
    try {
      await api.adminUpdateQuiz(editingQuiz.id, editingQuiz);
      setActionMsg({ type: 'success', text: 'Quiz updated.' });
      setEditingQuiz(null);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save quiz');
    }
  };

  const handleSaveChallengeEdit = async () => {
    if (!editingChallenge) return;
    try {
      await api.adminUpdateChallenge(editingChallenge.id, editingChallenge);
      setActionMsg({ type: 'success', text: 'Challenge prompt updated.' });
      setEditingChallenge(null);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save challenge');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto pb-16">
      {/* Top Banner / Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-swar-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-swar-marigold font-bold px-2 py-0.5 rounded-md bg-swar-marigold/10 border border-swar-marigold/20">
              Anthropic Claude 3.5 Sonnet Integration
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-black text-swar-text mt-1">
            AI Daily Content Engine
          </h1>
          <p className="text-xs text-swar-muted font-sans">
            Review, edit, generate, and govern daily musicology quizzes and 24h creative micro-challenges.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setGenerateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold hover:bg-swar-marigold-light transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles size={14} />
            <span>Generate Now</span>
          </button>
          <button
            onClick={handleBatchGenerate}
            disabled={isGenerating}
            className="px-3.5 py-2 rounded-xl bg-swar-card border border-swar-border hover:border-swar-marigold text-xs font-semibold text-swar-text transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Run daily batch generation for all active genres immediately"
          >
            <RefreshCw size={13} className={isGenerating ? 'animate-spin' : ''} />
            <span>Batch Run</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
          actionMsg.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          <div className="flex items-center gap-2">
            {actionMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{actionMsg.text}</span>
          </div>
          <button onClick={() => setActionMsg(null)} className="text-swar-muted hover:text-swar-text">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-swar-card border border-swar-border rounded-2xl space-y-1">
          <div className="text-[11px] font-mono text-swar-muted uppercase flex items-center gap-1.5">
            <Cpu size={12} className="text-swar-marigold" />
            <span>Review Mode</span>
          </div>
          <div className="font-serif text-lg font-bold text-swar-text">
            {settings?.reviewMode === 'AUTO_PUBLISH' ? 'Auto-Publish' : 'Curator Review'}
          </div>
          <div className="text-[10px] text-swar-muted font-sans">
            {settings?.reviewMode === 'AUTO_PUBLISH' ? 'Content goes live upon generation' : 'Requires admin sign-off'}
          </div>
        </div>

        <div className="p-4 bg-swar-card border border-swar-border rounded-2xl space-y-1">
          <div className="text-[11px] font-mono text-swar-muted uppercase flex items-center gap-1.5">
            <Layers size={12} className="text-swar-marigold" />
            <span>Active Genres</span>
          </div>
          <div className="font-serif text-lg font-bold text-swar-text">
            {settings?.activeGenres?.length || 10} Genres
          </div>
          <div className="text-[10px] text-swar-muted font-sans">
            Daily rotated & deduplicated
          </div>
        </div>

        <div className="p-4 bg-swar-card border border-swar-border rounded-2xl space-y-1">
          <div className="text-[11px] font-mono text-swar-muted uppercase flex items-center gap-1.5">
            <Clock size={12} className="text-swar-marigold" />
            <span>Daily Call Limit</span>
          </div>
          <div className="font-serif text-lg font-bold text-swar-text">
            {settings?.dailyGenerationLimit || 20} / Day
          </div>
          <div className="text-[10px] text-swar-muted font-sans">
            UTC Cache Active
          </div>
        </div>

        <div className="p-4 bg-swar-card border border-swar-border rounded-2xl space-y-1">
          <div className="text-[11px] font-mono text-swar-muted uppercase flex items-center gap-1.5">
            <DollarSign size={12} className="text-emerald-400" />
            <span>Est. Token Cost</span>
          </div>
          <div className="font-mono text-lg font-bold text-emerald-400">
            {tokenStats?.totalCostEstimate || '$0.00'}
          </div>
          <div className="text-[10px] text-swar-muted font-sans">
            {tokenStats?.callsToday || 0} calls today
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-swar-border pb-1">
        <button
          onClick={() => setActiveSubTab('queue')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
            activeSubTab === 'queue'
              ? 'bg-swar-accent text-slate-950 border-swar-accent shadow-xs'
              : 'bg-transparent border-transparent text-swar-muted hover:text-swar-text'
          }`}
        >
          Review Queue ({quizzes.length + challenges.length})
        </button>

        <button
          onClick={() => setActiveSubTab('settings')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
            activeSubTab === 'settings'
              ? 'bg-swar-accent text-slate-950 border-swar-accent shadow-xs'
              : 'bg-transparent border-transparent text-swar-muted hover:text-swar-text'
          }`}
        >
          Configuration & Policies
        </button>

        <button
          onClick={() => setActiveSubTab('logs')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
            activeSubTab === 'logs'
              ? 'bg-swar-accent text-slate-950 border-swar-accent shadow-xs'
              : 'bg-transparent border-transparent text-swar-muted hover:text-swar-text'
          }`}
        >
          Generation Audit & Token Logs
        </button>
      </div>

      {/* SubTab 1: Queue */}
      {activeSubTab === 'queue' && (
        <div className="space-y-6">
          {/* Status Filter */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-swar-muted font-sans">Filter by status:</span>
              <div className="flex items-center gap-1 p-1 bg-swar-surface border border-swar-border rounded-xl">
                {['ALL', 'PENDING_REVIEW', 'APPROVED', 'REJECTED'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                      statusFilter === st
                        ? 'bg-swar-marigold text-black font-bold shadow-2xs'
                        : 'text-swar-muted hover:text-swar-text'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-swar-muted font-mono">
              Showing {quizzes.length} Quizzes, {challenges.length} Challenges
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-swar-muted">Loading queue items...</div>
          ) : (
            <div className="space-y-6">
              {/* Quizzes Section */}
              <div className="space-y-3">
                <h3 className="font-serif text-lg font-bold text-swar-text flex items-center gap-2">
                  <FileText size={18} className="text-swar-marigold" />
                  <span>Daily Quizzes ({quizzes.length})</span>
                </h3>

                {quizzes.length === 0 ? (
                  <div className="p-6 bg-swar-card border border-swar-border rounded-2xl text-center text-xs text-swar-muted">
                    No quizzes found for status: {statusFilter}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {quizzes.map(quiz => {
                      const hasFlagged = quiz.questions?.some(q => q.isFlaggedWrong);

                      return (
                        <div 
                          key={quiz.id}
                          className={`bg-swar-card border rounded-2xl p-5 shadow-xs transition-all space-y-4 ${
                            hasFlagged ? 'border-amber-500/40 bg-amber-500/5' : 'border-swar-border'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-swar-marigold text-black">
                                {quiz.genre}
                              </span>
                              <span className="text-xs font-mono text-swar-muted">
                                Date: {quiz.date}
                              </span>
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-muted">
                                {quiz.model}
                              </span>
                              {quiz.isFallback && (
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                  Curated Fallback
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className={`text-[11px] font-mono uppercase px-2.5 py-1 rounded-lg border font-bold ${
                                quiz.status === 'APPROVED'
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                  : quiz.status === 'REJECTED'
                                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                              }`}>
                                {quiz.status.replace('_', ' ')}
                              </span>

                              {/* Action Buttons */}
                              {quiz.status !== 'APPROVED' && (
                                <button
                                  onClick={() => handleApproveQuiz(quiz.id)}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors flex items-center gap-1 cursor-pointer"
                                >
                                  <Check size={13} />
                                  <span>Approve</span>
                                </button>
                              )}

                              {quiz.status !== 'REJECTED' && (
                                <button
                                  onClick={() => handleRejectQuiz(quiz.id)}
                                  className="px-3 py-1.5 rounded-xl bg-rose-600/80 text-white text-xs font-bold hover:bg-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
                                >
                                  <X size={13} />
                                  <span>Reject</span>
                                </button>
                              )}

                              <button
                                onClick={() => setEditingQuiz(quiz)}
                                className="px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border hover:border-swar-marigold text-xs font-semibold text-swar-text transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </button>
                            </div>
                          </div>

                          {/* Flagged Alert if any question was flagged */}
                          {hasFlagged && (
                            <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl text-xs text-amber-400 flex items-center gap-2 font-medium">
                              <ShieldAlert size={16} className="flex-shrink-0" />
                              <span>A musician reported a question in this set as inaccurate. Please review the highlighted question below.</span>
                            </div>
                          )}

                          {/* Questions Preview */}
                          <div className="space-y-2 pt-1 border-t border-swar-border/60">
                            {quiz.questions?.map((q, qIdx) => (
                              <div 
                                key={q.id || qIdx}
                                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                                  q.isFlaggedWrong ? 'bg-amber-500/10 border-amber-500/40' : 'bg-swar-surface/40 border-swar-border'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 font-mono text-[11px] text-swar-muted">
                                    <span className="font-bold text-swar-text">Q{qIdx + 1}.</span>
                                    <span>[{q.category}]</span>
                                    <span>[{q.difficulty}]</span>
                                  </div>
                                  <span className="text-[11px] text-emerald-400 font-bold font-mono">
                                    Answer: Option {(q.correctAnswerIndex ?? 0) + 1} ({q.options[q.correctAnswerIndex ?? 0]})
                                  </span>
                                </div>
                                <div className="font-sans font-semibold text-swar-text">
                                  {q.question}
                                </div>
                                <div className="text-[11px] text-swar-muted font-sans">
                                  <em>Explanation:</em> {q.explanation}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Challenges Section */}
              <div className="space-y-3 pt-4">
                <h3 className="font-serif text-lg font-bold text-swar-text flex items-center gap-2">
                  <Sparkles size={18} className="text-swar-marigold" />
                  <span>Daily Micro-Challenges ({challenges.length})</span>
                </h3>

                {challenges.length === 0 ? (
                  <div className="p-6 bg-swar-card border border-swar-border rounded-2xl text-center text-xs text-swar-muted">
                    No challenges found for status: {statusFilter}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {challenges.map(ch => (
                      <div 
                        key={ch.id}
                        className="bg-swar-card border border-swar-border rounded-2xl p-5 shadow-xs space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-swar-marigold text-black">
                              {ch.genre}
                            </span>
                            <span className={`text-[11px] font-mono uppercase px-2.5 py-1 rounded-lg border font-bold ${
                              ch.status === 'APPROVED'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                : ch.status === 'REJECTED'
                                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            }`}>
                              {ch.status.replace('_', ' ')}
                            </span>
                          </div>

                          <h4 className="font-serif text-base font-bold text-swar-text">
                            {ch.title}
                          </h4>
                          <p className="text-xs text-swar-muted font-sans leading-relaxed">
                            {ch.instructions}
                          </p>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {ch.constraints?.keyOrRaga && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-text">
                                Raga: {ch.constraints.keyOrRaga}
                              </span>
                            )}
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-text">
                              Max: {ch.constraints?.durationMaxSec || 60}s
                            </span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-swar-border flex items-center justify-end gap-2">
                          {ch.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleApproveChallenge(ch.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors"
                            >
                              Approve
                            </button>
                          )}
                          {ch.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleRejectChallenge(ch.id)}
                              className="px-3 py-1.5 rounded-xl bg-rose-600/80 text-white text-xs font-bold hover:bg-rose-600 transition-colors"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            onClick={() => setEditingChallenge(ch)}
                            className="px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border hover:border-swar-marigold text-xs font-semibold text-swar-text transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SubTab 2: Settings & Policies */}
      {activeSubTab === 'settings' && settings && (
        <div className="bg-swar-card border border-swar-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="font-serif text-xl font-bold text-swar-text">AI Content Engine Policy & Rules</h3>
            <p className="text-xs text-swar-muted font-sans">
              Configure publish modes, generation limits, and active genre rosters.
            </p>
          </div>

          <div className="space-y-5">
            {/* Review Mode Toggle */}
            <div className="p-4 bg-swar-surface border border-swar-border rounded-xl flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-swar-text">Publishing Mode</div>
                <div className="text-[11px] text-swar-muted font-sans">
                  "Review before publishing" puts AI items in queue; "Auto-publish" makes them immediately available at 00:05 UTC.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, reviewMode: 'REVIEW_FIRST' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    settings.reviewMode === 'REVIEW_FIRST' ? 'bg-swar-marigold text-black border-swar-marigold font-bold' : 'text-swar-muted'
                  }`}
                >
                  Review First (Recommended)
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, reviewMode: 'AUTO_PUBLISH' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    settings.reviewMode === 'AUTO_PUBLISH' ? 'bg-swar-marigold text-black border-swar-marigold font-bold' : 'text-swar-muted'
                  }`}
                >
                  Auto-Publish
                </button>
              </div>
            </div>

            {/* Model Name & Daily Limit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Anthropic Claude Model
                </label>
                <input
                  type="text"
                  value={settings.claudeModel}
                  onChange={(e) => setSettings({ ...settings, claudeModel: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Daily Generation Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={settings.dailyGenerationLimit}
                  onChange={(e) => setSettings({ ...settings, dailyGenerationLimit: parseInt(e.target.value, 10) || 20 })}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-mono"
                />
              </div>
            </div>

            {/* Active Genres */}
            <div>
              <label className="block text-xs font-sans font-medium text-swar-muted mb-2">
                Active Genres for Daily Content
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  'Hindustani',
                  'Carnatic',
                  'Sufi',
                  'Ghazal',
                  'Indie pop',
                  'Jazz',
                  'Punjabi folk',
                  'Qawwali',
                  'Lo-fi',
                  'Classical fusion'
                ].map(genre => {
                  const isActive = settings.activeGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => {
                        const newGenres = isActive
                          ? settings.activeGenres.filter(g => g !== genre)
                          : [...settings.activeGenres, genre];
                        setSettings({ ...settings, activeGenres: newGenres });
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                        isActive
                          ? 'bg-swar-marigold text-black border-swar-marigold font-bold'
                          : 'bg-swar-surface text-swar-muted border-swar-border'
                      }`}
                    >
                      {genre} {isActive && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-swar-border flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Save size={14} />
                <span>Save Configuration</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SubTab 3: Logs */}
      {activeSubTab === 'logs' && (
        <div className="bg-swar-card border border-swar-border rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-swar-text">AI Generation Audit Trail</h3>
            <span className="text-xs font-mono text-swar-muted">Last {logs.length} operations</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="bg-swar-surface border-y border-swar-border text-swar-muted uppercase text-[10px] font-mono">
                <tr>
                  <th className="py-2.5 px-3">Timestamp (UTC)</th>
                  <th className="py-2.5 px-3">Genre</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Tokens</th>
                  <th className="py-2.5 px-3">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-swar-border">
                {logs.map((lg) => (
                  <tr key={lg.id} className="hover:bg-swar-surface/40 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-swar-muted">
                      {new Date(lg.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-swar-text">
                      {lg.genre}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-swar-muted">
                      {lg.model}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                        lg.status === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {lg.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-swar-text">
                      {lg.tokensUsed || 0}
                    </td>
                    <td className="py-2.5 px-3">
                      {lg.status === 'FALLBACK' ? (
                        <span className="text-[10px] text-amber-400 font-mono">Curated Fallback</span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 font-mono">Live Claude</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Generation Modal */}
      {generateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-swar-card border border-swar-border rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-swar-border">
              <h3 className="font-serif text-lg font-bold text-swar-text flex items-center gap-2">
                <Sparkles size={16} className="text-swar-marigold" />
                <span>Generate Daily Content</span>
              </h3>
              <button onClick={() => setGenerateModalOpen(false)} className="text-swar-muted hover:text-swar-text">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Target Genre
                </label>
                <select
                  value={genGenre}
                  onChange={(e) => setGenGenre(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text"
                >
                  {[
                    'Hindustani',
                    'Carnatic',
                    'Sufi',
                    'Ghazal',
                    'Indie pop',
                    'Jazz',
                    'Punjabi folk',
                    'Qawwali',
                    'Lo-fi',
                    'Classical fusion'
                  ].map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-swar-text cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={genForce}
                  onChange={(e) => setGenForce(e.target.checked)}
                  className="rounded text-swar-marigold"
                />
                <span>Force re-generation (bypass cache for today)</span>
              </label>
            </div>

            <div className="pt-3 border-t border-swar-border flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setGenerateModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-swar-muted hover:text-swar-text"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleTriggerGenerate}
                className="px-5 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold hover:bg-swar-marigold-light transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isGenerating ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>{isGenerating ? 'Generating...' : 'Generate Content'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Quiz Drawer / Modal */}
      {editingQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-swar-card border border-swar-border rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-swar-border">
              <h3 className="font-serif text-lg font-bold text-swar-text">
                Edit Quiz: {editingQuiz.genre} ({editingQuiz.date})
              </h3>
              <button onClick={() => setEditingQuiz(null)} className="text-swar-muted hover:text-swar-text">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {editingQuiz.questions?.map((q, idx) => (
                <div key={q.id || idx} className="p-4 bg-swar-surface border border-swar-border rounded-xl space-y-2">
                  <div className="font-mono text-xs font-bold text-swar-marigold">Question {idx + 1}</div>
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) => {
                      const updated = [...editingQuiz.questions];
                      updated[idx].question = e.target.value;
                      setEditingQuiz({ ...editingQuiz, questions: updated });
                    }}
                    className="w-full px-3 py-1.5 bg-swar-card border border-swar-border rounded-lg text-xs text-swar-text"
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name={`correct-${q.id}`}
                          checked={q.correctAnswerIndex === oIdx}
                          onChange={() => {
                            const updated = [...editingQuiz.questions];
                            updated[idx].correctAnswerIndex = oIdx;
                            setEditingQuiz({ ...editingQuiz, questions: updated });
                          }}
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const updated = [...editingQuiz.questions];
                            const opts = [...updated[idx].options];
                            opts[oIdx] = e.target.value;
                            updated[idx].options = opts as any;
                            setEditingQuiz({ ...editingQuiz, questions: updated });
                          }}
                          className="w-full px-2 py-1 bg-swar-card border border-swar-border rounded-md text-xs text-swar-text"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="text-[10px] font-mono text-swar-muted">Explanation</label>
                    <textarea
                      rows={2}
                      value={q.explanation}
                      onChange={(e) => {
                        const updated = [...editingQuiz.questions];
                        updated[idx].explanation = e.target.value;
                        setEditingQuiz({ ...editingQuiz, questions: updated });
                      }}
                      className="w-full px-3 py-1 bg-swar-card border border-swar-border rounded-md text-xs text-swar-text"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-swar-border flex justify-end gap-3">
              <button onClick={() => setEditingQuiz(null)} className="px-4 py-2 text-xs font-semibold text-swar-muted">
                Cancel
              </button>
              <button onClick={handleSaveQuizEdit} className="px-5 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold">
                Save Quiz Updates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Challenge Modal */}
      {editingChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-swar-card border border-swar-border rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-swar-border">
              <h3 className="font-serif text-lg font-bold text-swar-text">
                Edit Challenge: {editingChallenge.genre}
              </h3>
              <button onClick={() => setEditingChallenge(null)} className="text-swar-muted hover:text-swar-text">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1">Title</label>
                <input
                  type="text"
                  value={editingChallenge.title}
                  onChange={(e) => setEditingChallenge({ ...editingChallenge, title: e.target.value })}
                  className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text"
                />
              </div>

              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1">Instructions</label>
                <textarea
                  rows={4}
                  value={editingChallenge.instructions}
                  onChange={(e) => setEditingChallenge({ ...editingChallenge, instructions: e.target.value })}
                  className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-swar-border flex justify-end gap-3">
              <button onClick={() => setEditingChallenge(null)} className="px-4 py-2 text-xs font-semibold text-swar-muted">
                Cancel
              </button>
              <button onClick={handleSaveChallengeEdit} className="px-5 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold">
                Save Challenge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
