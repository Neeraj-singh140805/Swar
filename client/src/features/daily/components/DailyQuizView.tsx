import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Flame, 
  Sparkles, 
  AlertTriangle, 
  ArrowRight, 
  Trophy, 
  RefreshCw, 
  BookOpen, 
  Award,
  HelpCircle,
  ShieldAlert
} from 'lucide-react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { DailyQuiz, QuizAttempt, QuizQuestion } from '../../../../../shared/types';

interface DailyQuizViewProps {
  quiz: DailyQuiz | null;
  genre: string;
  hasAttemptedToday: boolean;
  userAttempt: QuizAttempt | null;
  onAttemptCompleted: (result: any) => void;
}

export const DailyQuizView: React.FC<DailyQuizViewProps> = ({
  quiz,
  genre,
  hasAttemptedToday,
  userAttempt,
  onAttemptCompleted
}) => {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportingQuestionId, setReportingQuestionId] = useState<string | null>(null);

  const questions: QuizQuestion[] = quiz?.questions || [];
  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  // Reset state when genre or quiz changes
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setTimeLeft(30);
    setSubmissionResult(null);
  }, [quiz?.id, genre]);

  // Timer countdown per question
  useEffect(() => {
    if (!timerEnabled || hasAttemptedToday || submissionResult || !currentQuestion) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time expired for this question, auto-advance or freeze
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerEnabled, currentIndex, hasAttemptedToday, submissionResult, currentQuestion]);

  // Reset timer on slide change
  useEffect(() => {
    setTimeLeft(30);
  }, [currentIndex]);

  const handleSelectOption = (index: number) => {
    if (!currentQuestion || hasAttemptedToday || submissionResult) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: index
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!quiz || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await api.dailySubmitQuiz(quiz.id, {
        answers: selectedAnswers,
        genre
      });

      setSubmissionResult(result);
      onAttemptCompleted(result);

      if (result.isPerfectScore) {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (err: any) {
      alert(err.message || 'Failed to submit quiz. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReportQuestion = async () => {
    if (!quiz || !reportingQuestionId || !reportReason.trim()) return;
    try {
      await api.dailyReportQuestion({
        quizId: quiz.id,
        questionId: reportingQuestionId,
        reason: reportReason.trim()
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportModalOpen(false);
        setReportSuccess(false);
        setReportReason('');
        setReportingQuestionId(null);
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to report question');
    }
  };

  if (!quiz || questions.length === 0) {
    return (
      <div className="bg-swar-card border border-swar-border rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-swar-surface text-swar-marigold flex items-center justify-center mx-auto">
          <BookOpen size={24} />
        </div>
        <div className="space-y-1">
          <h3 className="font-serif text-lg font-bold text-swar-text">Fresh Questions Brewing</h3>
          <p className="text-xs text-swar-muted max-w-md mx-auto">
            Today's {genre} quiz is undergoing curator review or scheduled to publish shortly. Select another genre tab above to test your skills right away!
          </p>
        </div>
      </div>
    );
  }

  // If already completed or just submitted, show result card
  if (hasAttemptedToday || submissionResult) {
    const score = submissionResult ? submissionResult.score : userAttempt?.score || 0;
    const total = submissionResult ? submissionResult.totalQuestions : 5;
    const isPerfect = score === total;
    const points = submissionResult ? submissionResult.pointsEarned : userAttempt?.pointsEarned || (score * 10);
    const breakdown = submissionResult?.breakdown || [];

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Score Card Header */}
        <div className="bg-swar-card border border-swar-border rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-swar-marigold/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black ${
                isPerfect 
                  ? 'bg-swar-marigold text-black shadow-lg shadow-swar-marigold/20' 
                  : 'bg-swar-surface text-swar-marigold border border-swar-border'
              }`}>
                {score}/{total}
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[11px] font-semibold">
                  <CheckCircle2 size={12} />
                  <span>Completed Today</span>
                </div>
                <h3 className="font-serif text-2xl font-bold text-swar-text">
                  {isPerfect ? 'Raga Master! Flawless Score' : score >= 3 ? 'Great Musical Intuition!' : 'Keep Exploring & Listening!'}
                </h3>
                <p className="text-xs text-swar-muted font-sans">
                  You earned <span className="font-bold text-swar-marigold font-mono">+{points} points</span> towards your SWAR daily ranking.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-[11px] text-swar-muted font-mono">GENRE CHALLENGE</div>
                <div className="text-xs font-bold text-swar-text">{genre}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Breakdown */}
        {breakdown.length > 0 && (
          <div className="space-y-4">
            <h4 className="font-serif text-base font-bold text-swar-text flex items-center gap-2">
              <Sparkles size={16} className="text-swar-marigold" />
              <span>Question Answers & Explanations</span>
            </h4>

            <div className="space-y-3">
              {breakdown.map((item: any, idx: number) => (
                <div 
                  key={item.questionId || idx}
                  className={`bg-swar-card border rounded-2xl p-4 sm:p-5 transition-all shadow-2xs ${
                    item.isCorrect ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-swar-muted">Q{idx + 1}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-muted">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-swar-surface border border-swar-border text-swar-muted">
                        {item.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {item.isCorrect ? (
                        <span className="text-emerald-500 flex items-center gap-1">
                          <CheckCircle2 size={15} /> Correct
                        </span>
                      ) : (
                        <span className="text-rose-500 flex items-center gap-1">
                          <XCircle size={15} /> Incorrect
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-sans text-xs font-semibold text-swar-text mb-3">
                    {item.question}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {item.options.map((opt: string, optIdx: number) => {
                      const isSelected = item.selectedAnswer === optIdx;
                      const isAnswer = item.correctAnswerIndex === optIdx;
                      let optionStyle = 'bg-swar-surface/50 border-swar-border text-swar-muted';
                      if (isAnswer) {
                        optionStyle = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 font-bold';
                      } else if (isSelected && !isAnswer) {
                        optionStyle = 'bg-rose-500/15 border-rose-500/40 text-rose-400 font-bold line-through';
                      }

                      return (
                        <div 
                          key={optIdx} 
                          className={`px-3 py-2 rounded-xl text-xs border flex items-center justify-between ${optionStyle}`}
                        >
                          <span>{opt}</span>
                          {isAnswer && <CheckCircle2 size={13} />}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3 bg-swar-surface border border-swar-border rounded-xl text-xs space-y-1">
                    <div className="font-semibold text-swar-text flex items-center gap-1.5 text-[11px]">
                      <BookOpen size={12} className="text-swar-marigold" />
                      <span>Musical Context & Explanation:</span>
                    </div>
                    <p className="text-swar-muted font-sans text-xs leading-relaxed">{item.explanation}</p>
                    {item.sourceHint && (
                      <p className="text-[10px] text-swar-muted/80 font-mono pt-1">
                        Source Hint: {item.sourceHint}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Active Quiz View (Not completed yet)
  const isCurrentAnswered = selectedAnswers[currentQuestion.id] !== undefined;
  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPercent = ((currentIndex + 1) / questions.length) * 100;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Bar: Progress & Timer */}
      <div className="bg-swar-card border border-swar-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-serif text-sm font-bold text-swar-text">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-[11px] font-mono text-swar-muted">
              ({answeredCount}/{questions.length} answered)
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Timer Toggle */}
            <button
              onClick={() => setTimerEnabled(!timerEnabled)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono transition-colors border ${
                timerEnabled
                  ? timeLeft <= 5
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-500 animate-pulse'
                    : 'bg-swar-surface border-swar-border text-swar-text'
                  : 'bg-transparent border-transparent text-swar-muted'
              }`}
              title="Toggle per-question timer"
            >
              <Clock size={13} className={timerEnabled && timeLeft <= 5 ? 'text-rose-500' : 'text-swar-marigold'} />
              <span>{timerEnabled ? `${timeLeft}s` : 'Timer Off'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-swar-surface rounded-full overflow-hidden">
          <div 
            className="h-full bg-swar-marigold transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-swar-card border border-swar-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold bg-swar-accent/10 border border-swar-accent/20 text-swar-accent">
              {currentQuestion.category}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-swar-surface border border-swar-border text-swar-muted">
              {currentQuestion.difficulty}
            </span>
          </div>

          <button
            onClick={() => {
              setReportingQuestionId(currentQuestion.id);
              setReportModalOpen(true);
            }}
            className="text-[11px] text-swar-muted hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
            title="Flag incorrect or controversial fact"
          >
            <ShieldAlert size={13} />
            <span>Report Error</span>
          </button>
        </div>

        {/* Question Text */}
        <h3 className="font-serif text-xl sm:text-2xl font-bold text-swar-text leading-snug">
          {currentQuestion.question}
        </h3>

        {/* Options */}
        <div className="grid grid-cols-1 gap-2.5">
          {currentQuestion.options.map((option, optIdx) => {
            const isSelected = selectedAnswers[currentQuestion.id] === optIdx;
            const letters = ['A', 'B', 'C', 'D'];

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectOption(optIdx)}
                className={`w-full p-4 rounded-xl border text-left text-xs font-sans transition-all flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-swar-marigold text-black border-swar-marigold font-bold shadow-xs scale-[1.005]'
                    : 'bg-swar-surface text-swar-text border-swar-border hover:border-swar-marigold/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${
                    isSelected ? 'bg-black text-swar-marigold' : 'bg-swar-card border border-swar-border text-swar-muted'
                  }`}>
                    {letters[optIdx]}
                  </span>
                  <span className="text-sm">{option}</span>
                </div>
                {isSelected && <CheckCircle2 size={16} className="text-black stroke-[2.5]" />}
              </button>
            );
          })}
        </div>

        {/* Navigation Buttons */}
        <div className="pt-4 flex items-center justify-between border-t border-swar-border">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          {isLastQuestion ? (
            <button
              type="button"
              disabled={isSubmitting || answeredCount < questions.length}
              onClick={handleSubmit}
              className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <span>Evaluating...</span> : <span>Complete & Submit Quiz</span>}
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-swar-marigold text-black text-xs font-bold hover:bg-swar-marigold-light transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <span>Next Question</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Report Question Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-swar-card border border-swar-border rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-500">
              <ShieldAlert size={18} />
              <h3 className="font-serif text-base font-bold text-swar-text">Report Inaccurate Question</h3>
            </div>

            <p className="text-xs text-swar-muted font-sans">
              Help our editorial musicologists maintain the highest factual integrity. Reported questions are immediately quarantined for review.
            </p>

            {reportSuccess ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-500 text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 size={16} />
                <span>Thank you! The question has been quarantined for review.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  placeholder="Explain why this question or answer is wrong, ambiguous, or outdated..."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
                />

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReportModalOpen(false);
                      setReportReason('');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-swar-muted hover:text-swar-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!reportReason.trim()}
                    onClick={handleReportQuestion}
                    className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 transition-colors disabled:opacity-40"
                  >
                    Submit Report
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
