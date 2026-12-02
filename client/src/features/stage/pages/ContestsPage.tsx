import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Award, 
  Calendar, 
  CheckCircle2, 
  ArrowRight, 
  Users, 
  ShieldCheck, 
  Clock,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { stageService } from '../stageService';
import { Contest } from '../types';
import { useToast } from '../../../components/common/Toast';
import { tokenStorage } from '../../../lib/api';

const ContestCoverBanner: React.FC<{ heroImage?: string; title: string }> = ({ heroImage, title }) => {
  const [imgError, setImgError] = useState(false);

  if (heroImage && !imgError) {
    return (
      <img
        src={heroImage}
        alt={title}
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[var(--swar-bg-2)] via-[var(--swar-surface)] to-[var(--swar-surface-2)] relative flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-500 via-transparent to-transparent" />
      <svg className="w-full h-32 text-blue-400/20" viewBox="0 0 800 120" preserveAspectRatio="none">
        <path d="M0,60 C150,20 250,100 400,60 C550,20 650,100 800,60 L800,120 L0,120 Z" fill="currentColor" />
      </svg>
    </div>
  );
};

export const ContestsPage: React.FC = () => {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set());
  const { showToast } = useToast();
  const currentUser = tokenStorage.getUser();
  const isAdmin = currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'OWNER' || currentUser.email === 'neeraj@gmail.com');

  useEffect(() => {
    const fetchContests = async () => {
      setLoading(true);
      try {
        const data = await stageService.getContests();
        const list = Array.isArray(data) ? data : data?.contests || [];
        setContests(list);
      } catch {
        // Handled silently
      } finally {
        setLoading(false);
      }
    };

    fetchContests();
  }, []);

  const handleRegister = (contest: Contest) => {
    setRegisteredIds(prev => new Set(prev).add(contest.id));
    showToast(`Successfully registered for "${contest.title}"! Competition briefs will be emailed.`);

    // Confetti effect
    confetti({
      particleCount: 40,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#F2A33A', '#FFA451', '#183B2B']
    });
  };

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-swar-border/60">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 text-xs font-mono font-bold uppercase tracking-wider">
              <Sparkles size={13} />
              <span>Official Competitions & Grants</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-black text-swar-text tracking-tight">
              Curated Contests
            </h1>

            <p className="text-xs sm:text-sm text-swar-muted font-sans leading-relaxed">
              High-impact sponsored competitions in partnership with premier audio brands, indie record labels, and cultural institutions.
            </p>
          </div>

          {isAdmin && (
            <div>
              <Link
                to="/admin"
                className="px-5 py-2.5 rounded-full bg-swar-accent text-slate-950 hover:bg-swar-accent-hover text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
              >
                <ShieldCheck size={14} />
                <span>Admin Controls</span>
              </Link>
            </div>
          )}
        </div>

        {/* Contests List (Large Cards) */}
        {loading ? (
          <div className="py-24 text-center space-y-3">
            <div className="w-9 h-9 border-2 border-swar-marigold border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-mono text-swar-muted">Loading contests...</p>
          </div>
        ) : (
          <div className="space-y-10">
            {contests.map((contest) => {
              const isRegistered = registeredIds.has(contest.id);

              return (
                <div
                  key={contest.id}
                  className="rounded-3xl bg-swar-card border border-swar-border overflow-hidden shadow-lg hover:border-swar-marigold/60 transition-all duration-300"
                >
                  {/* Top Image Banner */}
                  <div className="relative h-64 sm:h-72 w-full overflow-hidden">
                    <ContestCoverBanner heroImage={contest.heroImage} title={contest.title} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                    <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end text-white space-y-2">
                      <div className="flex items-center gap-2">
                        {contest.sponsorName && contest.sponsorName.trim() && (
                          <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-sans text-white font-semibold border border-white/20">
                            Presented by {contest.sponsorName}
                          </span>
                        )}
                        <span className="px-3 py-1 rounded-full bg-swar-blue text-white text-xs font-sans font-semibold">
                          {contest.status}
                        </span>
                      </div>

                      <h2 className="font-serif font-black text-2xl sm:text-4xl tracking-tight text-white">
                        {contest.title}
                      </h2>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 sm:p-8 space-y-8">
                    {/* Description & Eligibility */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      <div className={`${contest.prizes && contest.prizes.length > 0 && contest.prizes.some(p => p.reward || p.description) ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12'} space-y-4`}>
                        <div>
                          <h3 className="font-serif font-bold text-base text-swar-text mb-1">
                            About This Competition
                          </h3>
                          <p className="text-xs sm:text-sm text-swar-muted leading-relaxed font-sans">
                            {contest.description}
                          </p>
                        </div>

                        {/* Eligibility Box */}
                        <div className="p-4 rounded-2xl bg-swar-surface border border-swar-border/60 text-xs">
                          <strong className="block font-bold text-swar-text mb-1 flex items-center gap-1.5">
                            <ShieldCheck size={14} className="text-swar-marigold" />
                            Eligibility Requirements
                          </strong>
                          <p className="text-swar-muted leading-relaxed">
                            {contest.eligibility}
                          </p>
                        </div>

                        {/* Rules List */}
                        <div>
                          <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-swar-muted mb-2">
                            Key Rules
                          </h4>
                          <ul className="space-y-2">
                            {contest.rules.map((rule, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs text-swar-muted">
                                <CheckCircle2 size={14} className="text-swar-blue flex-shrink-0 mt-0.5" />
                                <span>{rule}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Prize Pool Breakdown - Clean Two-Column Layout */}
                      {contest.prizes && contest.prizes.length > 0 && contest.prizes.some(p => p.reward || p.description) && (
                        <div className="lg:col-span-5 xl:col-span-4 space-y-3 p-5 rounded-2xl bg-swar-bg/60 border border-swar-border">
                          <span className="text-xs font-sans text-swar-marigold font-semibold flex items-center gap-1.5">
                            <Award size={14} />
                            <span>Prize Pool & Rewards</span>
                          </span>

                          <div className="space-y-3">
                            {contest.prizes.filter(p => p.rank || p.reward).map((prize, idx) => (
                              <div key={idx} className="p-3.5 rounded-xl bg-swar-surface border border-swar-border/80 grid grid-cols-12 gap-3 items-start shadow-xs">
                                <div className="col-span-5">
                                  <span className="inline-block px-2.5 py-1 rounded-lg bg-swar-surface-2 text-swar-text font-sans font-bold text-xs border border-swar-border">
                                    {prize.rank}
                                  </span>
                                </div>
                                <div className="col-span-7 space-y-1">
                                  {prize.reward && (
                                    <div className="font-sans font-bold text-sm text-swar-marigold">
                                      {prize.reward}
                                    </div>
                                  )}
                                  {prize.description && (
                                    <p className="text-[11px] text-swar-muted leading-relaxed font-sans">
                                      {prize.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Timeline Multi-Phase Strip */}
                    <div className="space-y-3 pt-6 border-t border-swar-border/60">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-swar-muted font-bold flex items-center gap-1.5">
                        <Clock size={12} />
                        Competition Timeline
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {contest.timeline.map((phase, idx) => (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border text-xs ${
                              phase.status === 'ACTIVE'
                                ? 'bg-swar-marigold/10 border-swar-marigold/50 text-swar-text'
                                : phase.status === 'COMPLETED'
                                ? 'bg-emerald-500/5 border-emerald-500/30 text-swar-muted'
                                : 'bg-swar-surface/40 border-swar-border text-swar-muted'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono text-[10px] uppercase font-bold mb-1">
                              <span>Phase 0{idx + 1}</span>
                              <span className={phase.status === 'ACTIVE' ? 'text-swar-marigold' : ''}>
                                {phase.status}
                              </span>
                            </div>
                            <p className="font-serif font-bold text-sm text-swar-text">{phase.phase}</p>
                            <p className="text-[11px] font-mono opacity-80 mt-0.5">{phase.date}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-6 border-t border-swar-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs font-mono text-swar-muted">
                        <Users size={14} />
                        <span>{contest.registeredCount + (isRegistered ? 1 : 0)} registered musicians</span>
                      </div>

                      <button
                        onClick={() => handleRegister(contest)}
                        disabled={isRegistered}
                        className={`px-7 py-3 rounded-full text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-md active:scale-95 ${
                          isRegistered
                            ? 'bg-swar-blue text-white cursor-default'
                            : 'bg-swar-accent text-slate-950 font-bold hover:bg-swar-accent-hover'
                        }`}
                      >
                        {isRegistered ? (
                          <>
                            <CheckCircle2 size={14} />
                            <span>Registered for Contest</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={14} />
                            <span>Register for Contest</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
