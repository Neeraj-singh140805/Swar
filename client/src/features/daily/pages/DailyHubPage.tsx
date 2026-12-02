import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Trophy, 
  Calendar, 
  Award, 
  Sparkles, 
  SlidersHorizontal, 
  HelpCircle, 
  Music2, 
  CheckCircle2, 
  BookOpen,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { DailyQuizView } from '../components/DailyQuizView';
import { DailyMicroChallengeView } from '../components/DailyMicroChallengeView';
import { GenrePreferencesModal } from '../components/GenrePreferencesModal';
import { UserStreak, DailyQuiz, DailyMicroChallenge, QuizAttempt, DailyEntry } from '../../../../../shared/types';

export const DailyHubPage: React.FC = () => {
  const { user } = useAuth();

  // Active genre tabs
  const defaultGenres = (user?.favoriteGenres && user.favoriteGenres.length > 0)
    ? user.favoriteGenres
    : ['Hindustani', 'Indie pop'];

  const [activeGenre, setActiveGenre] = useState<string>(defaultGenres[0] || 'Hindustani');
  const [activeTab, setActiveTab] = useState<'quiz' | 'challenge'>('quiz');

  // Loaded content
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<DailyQuiz | null>(null);
  const [challenge, setChallenge] = useState<DailyMicroChallenge | null>(null);
  const [hasAttemptedToday, setHasAttemptedToday] = useState(false);
  const [userAttempt, setUserAttempt] = useState<QuizAttempt | null>(null);
  const [hasSubmittedTodayChallenge, setHasSubmittedTodayChallenge] = useState(false);
  const [userStreak, setUserStreak] = useState<UserStreak | null>(null);

  // Genre modal
  const [prefModalOpen, setPrefModalOpen] = useState(false);

  // Fetch today's content for active genre
  const loadDailyContent = async (genreName: string) => {
    setLoading(true);
    try {
      const data = await api.dailyGetToday(genreName);
      if (data) {
        setQuiz(data.quiz || null);
        setChallenge(data.challenge || null);
        setHasAttemptedToday(Boolean(data.hasAttemptedToday));
        setUserAttempt(data.userAttempt || null);
        setHasSubmittedTodayChallenge(Boolean(data.hasSubmittedTodayChallenge));
        if (data.userStreak) setUserStreak(data.userStreak);
      }
    } catch (err) {
      console.error('Failed to load daily data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDailyContent(activeGenre);
  }, [activeGenre]);

  // Keep activeGenre in sync if user updates preferences
  const handlePreferencesUpdated = (newGenres: string[]) => {
    if (!newGenres.includes(activeGenre)) {
      setActiveGenre(newGenres[0] || 'Hindustani');
    } else {
      loadDailyContent(activeGenre);
    }
  };

  const handleQuizCompleted = (result: any) => {
    setHasAttemptedToday(true);
    if (result.streak) {
      setUserStreak(result.streak);
    }
  };

  const handleEntrySubmitted = (entry: DailyEntry) => {
    setHasSubmittedTodayChallenge(true);
    // Reload streak
    api.dailyGetStreak().then(streak => {
      if (streak) setUserStreak(streak);
    }).catch(() => {});
  };

  const userGenres = (user?.favoriteGenres && user.favoriteGenres.length > 0)
    ? user.favoriteGenres
    : ['Hindustani', 'Carnatic', 'Sufi', 'Ghazal', 'Indie pop'];

  // Calculate weekly day dots
  const now = new Date();
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  // Current UTC day of week index (0=Mon ... 6=Sun)
  const currentUtcDay = (now.getUTCDay() + 6) % 7;

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text py-8 px-4 sm:px-6 max-w-6xl mx-auto space-y-8 animate-fade-in transition-colors duration-300">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-swar-border pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-sans font-semibold text-swar-accent px-2 py-0.5 rounded-md bg-swar-accent/10 border border-swar-accent/20">
              Daily Practice & Discovery
            </span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-black text-swar-text tracking-tight">
            SWAR Daily
          </h1>
          <p className="text-xs sm:text-sm text-swar-muted font-sans max-w-xl">
            Sharpen your musical instincts with 5 daily genre questions and a 60-second micro-challenge.
          </p>
        </div>

        {/* Streak & Rewards Card */}
        <div className="flex items-center gap-4 bg-swar-card border border-swar-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              (userStreak?.currentStreak || 0) > 0 ? 'bg-amber-500/15 text-amber-500' : 'bg-swar-surface text-swar-muted'
            }`}>
              <Flame size={24} className={(userStreak?.currentStreak || 0) > 0 ? 'fill-amber-500 animate-bounce' : ''} />
            </div>
            <div>
              <div className="text-xs text-swar-muted font-sans">Active Streak</div>
              <div className="font-serif text-xl font-bold text-swar-text flex items-center gap-1.5">
                <span>{userStreak?.currentStreak || 0}</span>
                <span className="text-xs font-sans text-swar-muted font-normal">days</span>
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-swar-border" />

          <div className="text-right">
            <div className="text-xs text-swar-muted font-sans">Quiz Points</div>
            <div className="font-mono text-base font-bold text-swar-marigold">
              {userStreak?.totalQuizPoints || 0} pts
            </div>
          </div>
        </div>
      </div>

      {/* Streak Milestones & Weekly Calendar */}
      {user && (
        <div className="bg-swar-card border border-swar-border rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-swar-text">
                <Calendar size={14} className="text-swar-marigold" />
                <span>Weekly Momentum</span>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {dayNames.map((d, idx) => {
                  const isToday = idx === currentUtcDay;
                  const isDone = (hasAttemptedToday || hasSubmittedTodayChallenge) && isToday;

                  return (
                    <div 
                      key={d} 
                      className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10px] font-mono ${
                        isDone
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 font-bold'
                          : isToday
                          ? 'bg-swar-surface border-swar-marigold text-swar-text font-bold shadow-2xs'
                          : 'bg-swar-surface/40 border-swar-border text-swar-muted'
                      }`}
                    >
                      <span>{d}</span>
                      <div className={`w-2 h-2 rounded-full ${
                        isDone ? 'bg-emerald-400' : isToday ? 'bg-swar-marigold' : 'bg-swar-border'
                      }`} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Badges Earned */}
            <div className="flex items-center gap-2 sm:border-l sm:border-swar-border sm:pl-6">
              <Award size={16} className="text-swar-marigold" />
              <div className="text-xs text-swar-muted">
                <div className="font-semibold text-swar-text">Milestone Badges</div>
                <div className="text-[11px]">
                  {userStreak?.badges?.length || 0} unlocked
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Genre Selector Pills with Preference Modal Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {userGenres.map(g => (
            <button
              key={g}
              onClick={() => setActiveGenre(g)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                activeGenre === g
                  ? 'bg-swar-marigold text-black border-swar-marigold shadow-xs font-bold'
                  : 'bg-swar-card border-swar-border text-swar-muted hover:text-swar-text hover:border-swar-marigold/40'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <button
          onClick={() => setPrefModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-swar-surface border border-swar-border text-swar-muted hover:text-swar-text hover:border-swar-marigold transition-colors cursor-pointer"
        >
          <SlidersHorizontal size={13} className="text-swar-marigold" />
          <span>Customize Genres</span>
        </button>
      </div>

      {/* Main Feature Tabs: Daily Quiz vs Daily Micro-Challenge */}
      <div className="flex items-center gap-2 border-b border-swar-border pb-1">
        <button
          onClick={() => setActiveTab('quiz')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
            activeTab === 'quiz'
              ? 'bg-swar-accent text-slate-950 border-swar-accent shadow-md'
              : 'bg-transparent border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface'
          }`}
        >
          <BookOpen size={16} />
          <span>Daily Quiz</span>
          {hasAttemptedToday && (
            <span className="w-2 h-2 rounded-full bg-swar-success" title="Completed today" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('challenge')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
            activeTab === 'challenge'
              ? 'bg-swar-accent text-slate-950 border-swar-accent shadow-md'
              : 'bg-transparent border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface'
          }`}
        >
          <Music2 size={16} />
          <span>Micro-Challenge (60s)</span>
          {hasSubmittedTodayChallenge && (
            <span className="w-2 h-2 rounded-full bg-swar-success" title="Submitted today" />
          )}
        </button>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="bg-swar-card border border-swar-border rounded-2xl p-12 text-center text-xs text-swar-muted">
          Loading daily musical challenges...
        </div>
      ) : activeTab === 'quiz' ? (
        <DailyQuizView
          quiz={quiz}
          genre={activeGenre}
          hasAttemptedToday={hasAttemptedToday}
          userAttempt={userAttempt}
          onAttemptCompleted={handleQuizCompleted}
        />
      ) : (
        <DailyMicroChallengeView
          challenge={challenge}
          genre={activeGenre}
          hasSubmittedToday={hasSubmittedTodayChallenge}
          onEntrySubmitted={handleEntrySubmitted}
        />
      )}

      {/* Genre Preferences Modal */}
      <GenrePreferencesModal
        isOpen={prefModalOpen}
        onClose={() => setPrefModalOpen(false)}
        onUpdated={handlePreferencesUpdated}
      />
    </div>
  );
};
