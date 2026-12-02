import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Trophy, 
  BarChart3, 
  Layers, 
  Sliders, 
  ShieldCheck, 
  Disc, 
  Radio, 
  Music, 
  CheckCircle2, 
  Flame, 
  ChevronRight, 
  FileCheck2, 
  Mic, 
  Clock, 
  Users, 
  Activity, 
  ArrowUpRight 
} from 'lucide-react';
import { ProposalModal } from '../components/modals/ProposalModal';
import { FindYourSaModal } from '../components/audio/FindYourSaModal';
import { CountdownTimer } from '../features/stage/components/CountdownTimer';
import { BadgePill } from '../features/stage/components/BadgePill';
import { SWAR_CONFIG } from '../config/swarConfig';
import { useAudioEngine } from '../context/AudioContext';
import { useRadio } from '../features/radio/RadioContext';
import { api } from '../lib/api';
import { stageService } from '../features/stage/stageService';
import { MusicianProfile } from '../../../shared/types';
import { Challenge, LeaderboardRow } from '../features/stage/types';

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
  return 'A';
}

const FILTER_CHIPS = [
  { id: 'ALL', label: 'All Artists' },
  { id: 'Vocals', label: 'Vocalists' },
  { id: 'Strings', label: 'Strings & Sitar' },
  { id: 'Beats', label: 'Tabla & Beats' },
  { id: 'Lyrics', label: 'Lyricists' },
  { id: 'Producers', label: 'Producers' }
];

interface SwaraData {
  id: string;
  name: string;
  symbol: string;
  interval: string;
  freq: number;
  ratio: string;
  character: string;
  description: string;
}

const SWARAS: SwaraData[] = [
  { id: 'sa', name: 'Shadja', symbol: 'सा', interval: 'Tonic Root', freq: 240, ratio: '1/1', character: 'Peacock / Genesis', description: 'The fundamental root that anchors every raga and melody in Indian classical music.' },
  { id: 're', name: 'Rishabh', symbol: 'रे', interval: 'Major 2nd', freq: 270, ratio: '9/8', character: 'Skylark / Ascent', description: 'An ascending yearning note carrying courage and pure devotion.' },
  { id: 'ga', name: 'Gandhar', symbol: 'ग', interval: 'Major 3rd', freq: 300, ratio: '5/4', character: 'Goat / Joy', description: 'Sweet, expressive, and meditative harmony resonating in contemplative ragas.' },
  { id: 'ma', name: 'Madhyam', symbol: 'म', interval: 'Perfect 4th', freq: 320, ratio: '4/3', character: 'Heron / Moon', description: 'The cosmic center bridge that balances lower and upper tetrachords.' },
  { id: 'pa', name: 'Pancham', symbol: 'प', interval: 'Perfect 5th', freq: 360, ratio: '3/2', character: 'Cuckoo / Spring', description: 'The unalterable divine fifth, bringing resolution, strength, and brilliance.' },
  { id: 'dha', name: 'Dhaivat', symbol: 'ध', interval: 'Major 6th', freq: 405, ratio: '27/16', character: 'Horse / Earth', description: 'A deep rhythmic anchor carrying grounding gravity and spiritual peace.' },
  { id: 'ni', name: 'Nishad', symbol: 'नि', interval: 'Major 7th', freq: 450, ratio: '15/8', character: 'Elephant / Transcendence', description: 'The sensitive leading tone reaching upward toward the next octave.' }
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { droneOn, playSwara, pluck } = useAudioEngine();
  const { isPlaying: isRadioPlaying, togglePlay: toggleRadioPlay, currentTrack: radioTrack } = useRadio();

  // Real data states (zero fake/mock users)
  const [artists, setArtists] = useState<MusicianProfile[]>([]);
  const [loadingArtists, setLoadingArtists] = useState<boolean>(false);
  const [liveChallenge, setLiveChallenge] = useState<Challenge | null>(null);
  const [leaderboardRows, setLeaderboardRows] = useState<LeaderboardRow[]>([]);

  // Interactivity states
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [activeSwara, setActiveSwara] = useState<number>(0);
  const [proposalRecipient, setProposalRecipient] = useState<MusicianProfile | null>(null);
  const [isProposalOpen, setIsProposalOpen] = useState<boolean>(false);
  const [isFindSaOpen, setIsFindSaOpen] = useState<boolean>(false);
  const [quickEmail, setQuickEmail] = useState<string>('');
  const [canvasHover, setCanvasHover] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Fetch real registered musicians from API
  const fetchArtists = useCallback(async () => {
    setLoadingArtists(true);
    try {
      const res = await api.getMusicians();
      if (res && Array.isArray(res.profiles)) {
        setArtists(res.profiles);
      } else {
        setArtists([]);
      }
    } catch {
      setArtists([]);
    } finally {
      setLoadingArtists(false);
    }
  }, []);

  // Fetch real live challenges and leaderboard
  useEffect(() => {
    let isMounted = true;
    fetchArtists();

    Promise.all([
      stageService.getChallenges({ status: 'LIVE' as any }).catch(() => stageService.getChallenges().catch(() => ({ challenges: [] }))),
      stageService.getLeaderboard({ scope: 'SEASON' }).catch(() => ({ rows: [] }))
    ]).then(([chalRes, leadRes]) => {
      if (!isMounted) return;
      if (chalRes && chalRes.challenges && chalRes.challenges.length > 0) {
        const live = chalRes.challenges.find((c: Challenge) => c.status === 'LIVE') || chalRes.challenges[0];
        setLiveChallenge(live);
      }
      if (leadRes && leadRes.rows) {
        setLeaderboardRows(leadRes.rows);
      }
    });

    return () => { isMounted = false; };
  }, [fetchArtists]);

  // Filtered artists based on chip
  const filteredArtists = useMemo(() => {
    if (activeFilter === 'ALL') return artists.slice(0, 6);
    return artists.filter(artist => {
      const prof = (artist.primaryProfession || '').toLowerCase();
      const allProf = (artist.professions || []).join(' ').toLowerCase();
      const genres = (artist.genres || []).join(' ').toLowerCase();

      switch (activeFilter) {
        case 'Vocals':
          return prof.includes('vocal') || prof.includes('sing') || allProf.includes('vocal');
        case 'Strings':
          return prof.includes('guitar') || prof.includes('sitar') || prof.includes('violin') || prof.includes('string');
        case 'Beats':
          return prof.includes('drum') || prof.includes('tabla') || prof.includes('beat') || prof.includes('percussion');
        case 'Lyrics':
          return prof.includes('lyric') || prof.includes('poet') || prof.includes('songwrit');
        case 'Producers':
          return prof.includes('producer') || genres.includes('electronic') || genres.includes('hip-hop');
        default:
          return true;
      }
    }).slice(0, 6);
  }, [artists, activeFilter]);

  // Interactive frequency harmonic canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const isAudioActive = droneOn || isRadioPlaying;
      const waveCount = 4;
      t += 0.02;

      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        ctx.lineWidth = w === 0 ? 2.5 : 1.5;

        // Analog studio oscilloscope strokes: Brass, Warm Ivory, Deep Burgundy
        const grad = ctx.createLinearGradient(0, 0, width, 0);
        if (w === 0) {
          grad.addColorStop(0, 'rgba(177, 138, 80, 0.45)');
          grad.addColorStop(0.5, 'rgba(177, 138, 80, 0.92)');
          grad.addColorStop(1, 'rgba(177, 138, 80, 0.45)');
        } else if (w === 1) {
          grad.addColorStop(0, 'rgba(240, 234, 223, 0.25)');
          grad.addColorStop(0.5, 'rgba(240, 234, 223, 0.55)');
          grad.addColorStop(1, 'rgba(240, 234, 223, 0.25)');
        } else {
          grad.addColorStop(0, 'rgba(113, 61, 72, 0.35)');
          grad.addColorStop(0.5, 'rgba(113, 61, 72, 0.65)');
          grad.addColorStop(1, 'rgba(113, 61, 72, 0.35)');
        }

        ctx.strokeStyle = grad;

        const baseAmp = (isAudioActive ? 45 : 22) + w * 6;
        const speed = t * (0.8 + w * 0.3);
        const freq = 0.008 + w * 0.004;

        for (let x = 0; x <= width; x += 4) {
          // Add pointer distortion if hovering
          let pointerBoost = 0;
          if (canvasHover) {
            const dist = Math.abs(x - canvasHover.x);
            if (dist < 180) {
              pointerBoost = Math.cos((dist / 180) * (Math.PI / 2)) * 32;
            }
          }

          const y = height / 2 + Math.sin(x * freq + speed) * (baseAmp + pointerBoost) * Math.sin(x / width * Math.PI);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.stroke();
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [droneOn, isRadioPlaying, canvasHover]);

  const handleQuickSignup = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickEmail.trim()) params.append('email', quickEmail.trim());
    navigate(`/signup${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleOpenProposal = (artist: MusicianProfile) => {
    setProposalRecipient(artist);
    setIsProposalOpen(true);
  };

  const currentSwara = SWARAS[activeSwara] || SWARAS[0];

  return (
    <div className="relative min-h-screen text-swar-text overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[92vh] flex flex-col justify-center px-5 sm:px-8 lg:px-10 pt-10 pb-20 overflow-hidden">
        <div className="w-full relative z-10 space-y-10 text-left">
          {/* Left Hero Column (Clear of 3D Turntable on desktop) */}
          <div className="max-w-xl lg:max-w-[50%] space-y-8 text-left">
            {/* Top Pill Announcement */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex items-center justify-start gap-2"
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-swar-surface border border-swar-border text-swar-muted text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-swar-brass" />
                <span className="font-mono font-bold text-swar-brass">SWAR STUDIO</span>
                <span className="opacity-40">/</span>
                <span>Independent Musician Collective</span>
              </div>
            </motion.div>

            {/* Main Editorial Headline */}
            <div className="space-y-5 text-left">
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight leading-[1.06] text-swar-text text-left"
              >
                Where Independent Musicians{' '}
                <span className="text-swar-brass italic font-medium block sm:inline">
                  Create Masters Together.
                </span>
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-base sm:text-lg text-swar-muted leading-relaxed font-sans max-w-xl text-left"
              >
                Connect with vocalists, producers, lyricists, and instrumentalists across India. Co-create in a cloud multitrack DAW, lock automated 50/50 split sheets, and release with permanent credit.
              </motion.p>
            </div>

            {/* Primary Action Buttons */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap items-center justify-start gap-3 pt-1"
            >
              <Link
                to="/signup"
                className="btn-primary px-6 py-3.5 rounded-full text-sm tracking-wide flex items-center gap-2 group cursor-pointer"
              >
                <span>Start Collaborating Free</span>
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>

              <button
                type="button"
                onClick={toggleRadioPlay}
                className={`px-5 py-3.5 rounded-full text-sm font-semibold tracking-wide border transition-colors flex items-center gap-2.5 cursor-pointer ${
                  isRadioPlaying
                    ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy'
                    : 'bg-swar-surface text-swar-text border-swar-border hover:border-swar-brass'
                }`}
              >
                {isRadioPlaying ? (
                  <>
                    <Pause size={16} className="text-[#F0EADF]" />
                    <span>Pause Radio ({radioTrack?.title || 'Collective Stream'})</span>
                  </>
                ) : (
                  <>
                    <Radio size={16} className="text-swar-brass" />
                    <span>Tune into SWAR Radio</span>
                  </>
                )}
              </button>

              <Link
                to="/explore"
                className="px-4 py-3.5 rounded-full text-sm font-medium text-swar-muted hover:text-swar-text transition-colors flex items-center gap-1.5"
              >
                <span>Explore Artists</span>
                <ChevronRight size={15} />
              </Link>
            </motion.div>

            {/* Interactive Analog Waveform Monitor */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="pt-2"
            >
              <div 
                className="relative w-full h-32 sm:h-36 rounded-2xl bg-swar-surface border border-swar-border shadow-studio-md overflow-hidden p-4 group"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setCanvasHover({ x: (e.clientX - rect.left) * (600 / rect.width), y: e.clientY - rect.top });
                }}
                onMouseLeave={() => setCanvasHover(null)}
              >
                <canvas 
                  ref={canvasRef} 
                  width={800} 
                  height={160} 
                  className="w-full h-full object-cover"
                />

                {/* Status Overlay Info inside Canvas */}
                <div className="absolute top-3.5 left-5 flex items-center gap-2.5 pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-swar-brass" />
                  <span className="font-mono text-xs font-semibold text-swar-text/85">
                    Analog Signal Monitor
                  </span>
                  <span className="hidden sm:inline text-xs text-swar-muted">
                    • Move pointer to shape resonance
                  </span>
                </div>

                <div className="absolute bottom-3.5 right-5 flex items-center gap-2 pointer-events-none text-xs font-mono text-swar-muted">
                  <span>{droneOn || isRadioPlaying ? 'Signal Active' : 'Hover to Modulate'}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Key Metrics Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-5 border-t border-swar-border text-left">
            <div className="space-y-1">
              <span className="text-2xl sm:text-3xl font-serif font-bold text-swar-text">100%</span>
              <p className="text-xs text-swar-muted">Authentic Musician Directory (Zero Bots)</p>
            </div>
            <div className="space-y-1">
              <span className="text-2xl sm:text-3xl font-serif font-bold text-swar-brass">50 / 50</span>
              <p className="text-xs text-swar-muted">Automated Legal Split Sheets</p>
            </div>
            <div className="space-y-1">
              <span className="text-2xl sm:text-3xl font-serif font-bold text-swar-text">24-Bit</span>
              <p className="text-xs text-swar-muted">Lossless Web Audio Multi-track DAW</p>
            </div>
            <div className="space-y-1">
              <span className="text-2xl sm:text-3xl font-serif font-bold text-swar-brass">SETU</span>
              <p className="text-xs text-swar-muted">Navarasa Raga & Studio Assistant</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW SWAR WORKS (From Idea to Master in Three Moves) */}
      <section className="py-24 px-5 sm:px-8 lg:px-10 border-t border-swar-border bg-swar-bg-2 relative z-10">
        <div className="w-full space-y-14">
          <div className="text-left max-w-2xl space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-swar-brass">
              The Creative Loop
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-swar-text">
              From Concept to Master in Three Moves.
            </h2>
            <p className="text-sm sm:text-base text-swar-muted font-sans">
              No awkward cold DMs. Every phase has a structured home, a clear format, and fair cryptographic credit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Move 1 */}
            <div className="p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-5 group">
              <div className="w-11 h-11 rounded-xl bg-swar-surface-2 border border-swar-border text-swar-brass flex items-center justify-center font-mono font-bold text-base">
                01
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold text-swar-text">
                  Sound DNA & Compatibility
                </h3>
                <p className="text-xs text-swar-muted leading-relaxed font-sans">
                  Match with artists using musical parameters: overlapping ragas, complementary instruments, tempo sweet spots, and verified completion history.
                </p>
              </div>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-swar-brass">
                <Sparkles size={14} />
                <span>Compatibility scores with 2+ reasons</span>
              </div>
            </div>

            {/* Move 2 */}
            <div className="p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-5 group">
              <div className="w-11 h-11 rounded-xl bg-swar-surface-2 border border-swar-border text-swar-brass flex items-center justify-center font-mono font-bold text-base">
                02
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold text-swar-text">
                  Cloud Multitrack DAW
                </h3>
                <p className="text-xs text-swar-muted leading-relaxed font-sans">
                  Upload raw WAV/FLAC stems. Automatically analyze BPM and musical key, get stem clashing alerts, and drop timecode comments directly onto the waveform.
                </p>
              </div>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-swar-brass">
                <Sliders size={14} />
                <span>Synchronized Web Audio transport</span>
              </div>
            </div>

            {/* Move 3 */}
            <div className="p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-5 group">
              <div className="w-11 h-11 rounded-xl bg-swar-burgundy/25 border border-swar-burgundy/50 text-swar-text flex items-center justify-center font-mono font-bold text-base">
                03
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold text-swar-text">
                  Split Sheet & Verified Release
                </h3>
                <p className="text-xs text-swar-muted leading-relaxed font-sans">
                  Once your track is finished, generate an exportable PDF split sheet. Collaborators sign digitally, embedding an immutable SHA-256 seal into their profiles.
                </p>
              </div>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-swar-brass">
                <FileCheck2 size={14} />
                <span>SHA-256 sealed credit portfolio</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE SWARA HARMONIC SPECTRUM */}
      <section className="py-24 px-5 sm:px-8 lg:px-10 relative z-10">
        <div className="w-full space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-swar-border">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-swar-brass">
                Acoustic Foundations
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-swar-text">
                The Seven Swaras of Classical Harmony.
              </h2>
              <p className="text-xs sm:text-sm text-swar-muted font-sans">
                Indian classical music anchors every raga in the Sa tonic. Click any swara to audition its resonant frequency and emotional rasa.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFindSaOpen(true)}
                className="px-5 py-2.5 rounded-full bg-swar-surface hover:bg-swar-surface-2 border border-swar-brass/40 text-swar-brass text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Mic size={14} />
                <span>Find Your Personal Sa</span>
              </button>
            </div>
          </div>

          {/* 7 Swara Interactive Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {SWARAS.map((swara, index) => {
              const isActive = activeSwara === index;
              return (
                <button
                  key={swara.symbol}
                  onClick={() => {
                    setActiveSwara(index);
                    playSwara(swara.id);
                    pluck(swara.freq, 1.8);
                  }}
                  className={`p-5 rounded-xl border text-center transition-colors duration-200 cursor-pointer flex flex-col items-center justify-between min-h-[140px] group ${
                    isActive
                      ? 'bg-swar-burgundy border-swar-brass text-[#F0EADF]'
                      : 'bg-swar-surface border-swar-border hover:border-swar-brass/50 text-swar-text'
                  }`}
                >
                  <span className={`text-[10px] font-mono tracking-wider uppercase ${isActive ? 'text-[#F0EADF]/90 font-bold' : 'text-swar-muted'}`}>
                    {swara.interval}
                  </span>
                  
                  <span className={`font-devanagari font-bold text-3xl my-2 ${isActive ? 'text-[#F0EADF]' : 'text-swar-brass'} transition-transform`}>
                    {swara.symbol}
                  </span>

                  <div>
                    <span className={`text-xs font-semibold block ${isActive ? 'text-[#F0EADF]' : 'text-swar-text'}`}>{swara.name}</span>
                    <span className={`text-[10px] font-mono ${isActive ? 'text-[#F0EADF]/75' : 'text-swar-muted'}`}>{swara.freq} Hz</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Swara Character Card */}
          <div className="p-6 rounded-2xl bg-swar-surface border border-swar-border flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-xl bg-swar-burgundy/25 border border-swar-brass/40 text-swar-brass flex items-center justify-center font-devanagari font-bold text-3xl shrink-0">
                {currentSwara.symbol}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-serif font-bold text-lg text-swar-text">
                    {currentSwara.name} ({currentSwara.character})
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-swar-surface-2 border border-swar-border text-swar-brass">
                    Ratio {currentSwara.ratio}
                  </span>
                </div>
                <p className="text-xs text-swar-muted font-sans">
                  {currentSwara.description}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                playSwara(currentSwara.id);
                pluck(currentSwara.freq, 2.0);
              }}
              className="btn-primary px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Play size={13} className="fill-current" />
              <span>Audition Tone</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. FEATURE SHOWCASE (Editorial Studio Grid) */}
      <section className="py-24 px-5 sm:px-8 lg:px-10 border-t border-swar-border bg-swar-bg-2 relative z-10">
        <div className="w-full space-y-14">
          <div className="text-left max-w-2xl space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-swar-brass">
              Studio Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-swar-text">
              Built for Serious Audio Co-Creation.
            </h2>
            <p className="text-sm sm:text-base text-swar-muted font-sans">
              Engineered with modern Web Audio APIs, client-side pitch analysis, and clean collaborative workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Bento Card 1: Cloud Multitrack Timeline (Large: 7 Cols) */}
            <div className="md:col-span-7 p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-6 flex flex-col justify-between group">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-swar-surface-2 border border-swar-border text-swar-brass flex items-center justify-center font-bold">
                  <Sliders size={20} />
                </div>
                <h3 className="text-2xl font-serif font-bold text-swar-text">
                  Cloud Multitrack DAW Timeline
                </h3>
                <p className="text-xs sm:text-sm text-swar-muted leading-relaxed font-sans max-w-lg">
                  Preview audio lanes with moving playheads, solo/mute channels, real-time volume faders, and automatic key/BPM clash warning banners.
                </p>
              </div>

              {/* Studio Console Lane Component */}
              <div className="p-4 rounded-xl bg-swar-bg border border-swar-border space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-swar-muted pb-2 border-b border-swar-border">
                  <span className="flex items-center gap-2 text-swar-brass font-bold">
                    <span className="w-2 h-2 rounded-full bg-swar-brass" />
                    Bhairavi Dawn (Master Take)
                  </span>
                  <span>120 BPM • D Minor</span>
                </div>

                {/* Track 1: Vocals */}
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-swar-text/85 w-16 truncate">Vocals</span>
                  <div className="flex-1 h-7 rounded-lg bg-swar-surface border border-swar-brass/30 overflow-hidden relative flex items-center px-2">
                    <div className="flex items-center gap-1 w-full opacity-80">
                      {[40, 70, 90, 60, 30, 85, 100, 45, 65, 80, 50, 90, 75, 40].map((h, i) => (
                        <div key={i} className="flex-1 bg-swar-brass rounded-full" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-swar-brass font-bold">SOLO</span>
                </div>

                {/* Track 2: Sitar */}
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-swar-text/85 w-16 truncate">Sitar</span>
                  <div className="flex-1 h-7 rounded-lg bg-swar-surface border border-swar-burgundy/40 overflow-hidden relative flex items-center px-2">
                    <div className="flex items-center gap-1 w-full opacity-75">
                      {[30, 50, 70, 85, 60, 40, 75, 90, 60, 40, 55, 70, 80, 30].map((h, i) => (
                        <div key={i} className="flex-1 bg-swar-burgundy rounded-full" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-swar-muted">MUTE</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-swar-brass">
                <Link to="/studio" className="hover:underline flex items-center gap-1">
                  <span>Open Studio Workspace</span>
                  <ArrowRight size={13} />
                </Link>
                <span className="text-swar-muted font-mono text-[11px]">Lossless 24-Bit WAV</span>
              </div>
            </div>

            {/* Bento Card 2: SETU Assistant (5 Cols) */}
            <div className="md:col-span-5 p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-swar-burgundy/25 border border-swar-burgundy/40 text-swar-brass flex items-center justify-center font-bold">
                  <Sparkles size={20} />
                </div>
                <h3 className="text-2xl font-serif font-bold text-swar-text">
                  SETU Studio Assistant
                </h3>
                <p className="text-xs sm:text-sm text-swar-muted leading-relaxed font-sans">
                  Missing layer analysis based on tempo and scale data. Translates emotional Navarasa moods into classical ragas and auto-drafts collaborative proposals.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-swar-bg border border-swar-border space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono text-swar-brass">
                  <span className="w-1.5 h-1.5 rounded-full bg-swar-brass" />
                  <span>Studio Session Note</span>
                </div>
                <p className="text-xs text-swar-text/90 italic font-serif leading-relaxed">
                  &ldquo;Your track has rich midrange sitar layers. A subtle bansuri or low tabla groove in Teentaal would balance the high end.&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-swar-brass">
                <span className="font-mono text-[11px] text-swar-muted">Zero Hallucinations</span>
                <span className="font-mono text-[11px]">Human-Confirmed Only</span>
              </div>
            </div>

            {/* Bento Card 3: Collective Radio (6 Cols) */}
            <div className="md:col-span-6 p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-4">
              <div className="w-10 h-10 rounded-xl bg-swar-surface-2 border border-swar-border text-swar-brass flex items-center justify-center">
                <Radio size={20} />
              </div>
              <h3 className="text-xl font-serif font-bold text-swar-text">
                SWAR Collective Radio
              </h3>
              <p className="text-xs sm:text-sm text-swar-muted leading-relaxed font-sans">
                A non-stop audio stream playing only authentic collaborative releases made by platform musicians. Zero commercial filler or copyrighted tracks.
              </p>
              <div className="pt-2">
                <Link to="/radio" className="text-xs font-bold text-swar-brass hover:underline flex items-center gap-1">
                  <span>Tune into Live Stream</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Bento Card 4: The Stage & Sprints (6 Cols) */}
            <div className="md:col-span-6 p-7 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors space-y-4">
              <div className="w-10 h-10 rounded-xl bg-swar-burgundy/25 border border-swar-burgundy/40 text-swar-brass flex items-center justify-center">
                <Trophy size={20} />
              </div>
              <h3 className="text-xl font-serif font-bold text-swar-text">
                The Stage & Prompt Sprints
              </h3>
              <p className="text-xs sm:text-sm text-swar-muted leading-relaxed font-sans">
                Compete in weekly production prompts with downloadable 24-bit stem packs. Earn community voting points, seasonal podium badges, and verified accolades.
              </p>
              <div className="pt-2">
                <Link to="/stage/challenges" className="text-xs font-bold text-swar-brass hover:underline flex items-center gap-1">
                  <span>View Live Challenges</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. MUSICIAN DISCOVERY SPOTLIGHT */}
      <section className="py-24 px-5 sm:px-8 lg:px-10 relative z-10">
        <div className="w-full space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-swar-border">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-swar-brass">
                The Network
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-swar-text">
                Discover Collaborators Across India.
              </h2>
              <p className="text-xs sm:text-sm text-swar-muted font-sans">
                Every musician profile reflects authentic instruments, sound DNA genres, and collaboration history.
              </p>
            </div>

            <Link
              to="/explore"
              className="btn-secondary px-5 py-2.5 rounded-full text-xs self-start md:self-auto flex items-center gap-1.5 cursor-pointer"
            >
              <span>Browse All Artists</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {FILTER_CHIPS.map(chip => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeFilter === chip.id
                    ? 'bg-swar-burgundy text-[#F0EADF] border border-swar-burgundy'
                    : 'bg-swar-surface border border-swar-border text-swar-muted hover:text-swar-text hover:border-swar-brass/50'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Artist Cards Grid */}
          {loadingArtists ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-64 rounded-2xl bg-swar-surface border border-swar-border animate-pulse" />
              ))}
            </div>
          ) : filteredArtists.length === 0 ? (
            <div className="py-16 text-left rounded-2xl bg-swar-surface border border-swar-border p-8 space-y-3">
              <Users size={36} className="text-swar-muted/50" />
              <h3 className="font-serif font-bold text-base text-swar-text">No artists found in this category</h3>
              <p className="text-xs text-swar-muted">Explore the full directory or clear your filter to find collaborators.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArtists.map(artist => {
                const initials = getInitials(artist.fullName, artist.username);
                return (
                  <div
                    key={artist.id}
                    className="p-6 rounded-2xl bg-swar-surface border border-swar-border hover:border-swar-brass/50 transition-colors flex flex-col justify-between space-y-5 group"
                  >
                    <div className="space-y-4">
                      {/* Avatar & Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {artist.avatarUrl ? (
                            <img
                              src={artist.avatarUrl}
                              alt={artist.fullName}
                              className="w-12 h-12 rounded-xl object-cover border border-swar-border"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-swar-burgundy text-[#F0EADF] font-bold flex items-center justify-center font-mono text-sm">
                              {initials}
                            </div>
                          )}
                          <div>
                            <Link 
                              to={`/explore/${artist.username}`}
                              className="font-serif font-bold text-sm text-swar-text hover:text-swar-brass transition-colors block truncate"
                            >
                              {artist.fullName}
                            </Link>
                            <span className="text-[11px] font-mono text-swar-brass block truncate">
                              @{artist.username}
                            </span>
                          </div>
                        </div>

                        {artist.availability === 'AVAILABLE' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-swar-surface-2 text-swar-brass border border-swar-brass/30">
                            Available
                          </span>
                        )}
                      </div>

                      {/* Craft & Bio */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-swar-text/90 block">
                          {artist.primaryProfession || 'Musician'}
                        </span>
                        <p className="text-xs text-swar-muted line-clamp-2 leading-relaxed">
                          {artist.bio || 'Exploring new collaborative horizons, cross-genre fusions, and acoustic productions.'}
                        </p>
                      </div>

                      {/* Genre Tags */}
                      <div className="flex flex-wrap gap-1.5">
                        {(artist.genres || ['Indie', 'Acoustic']).slice(0, 3).map((g, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-swar-bg border border-swar-border text-swar-muted"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="pt-4 border-t border-swar-border flex items-center justify-between gap-3">
                      <Link
                        to={`/explore/${artist.username}`}
                        className="text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors"
                      >
                        View Profile
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleOpenProposal(artist)}
                        className="btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span>Collaborate</span>
                        <ArrowUpRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 6. LIVE SPRINT & LEADERBOARD SPOTLIGHT */}
      {liveChallenge && (
        <section className="py-20 px-5 sm:px-8 lg:px-10 border-t border-swar-border bg-swar-bg-2 relative z-10">
          <div className="w-full space-y-10">
            <div className="p-8 sm:p-10 rounded-2xl bg-swar-surface border border-swar-border space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-swar-border">
                <div className="space-y-2 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-burgundy/25 border border-swar-burgundy/40 text-swar-brass text-xs font-mono font-bold">
                    <span className="w-2 h-2 rounded-full bg-swar-brass" />
                    <span>Live Stage Sprint</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-serif font-bold text-swar-text">
                    {liveChallenge.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-swar-muted font-sans leading-relaxed">
                    {liveChallenge.brief || liveChallenge.tagline}
                  </p>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                  <CountdownTimer 
                    targetDate={liveChallenge.endDate} 
                    label="Sprint Ends In" 
                  />
                  <Link
                    to={`/stage/challenges/${liveChallenge.id}`}
                    className="btn-primary mt-2 px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Audition & Submit Entry</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>

              {/* Challenge Perks & Leaderboard Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 text-xs">
                <div className="space-y-1">
                  <span className="font-mono text-swar-muted uppercase text-[10px] font-bold">Reward Pool</span>
                  <p className="text-swar-text font-bold text-sm">+{liveChallenge.reward.points} Community Points</p>
                </div>
                <div className="space-y-1">
                  <span className="font-mono text-swar-muted uppercase text-[10px] font-bold">Stem Pack Included</span>
                  <p className="text-swar-text font-bold text-sm">{liveChallenge.stemPackName || '24-Bit Multi-tracks'}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-mono text-swar-muted uppercase text-[10px] font-bold">Peer Voting</span>
                  <p className="text-swar-text font-bold text-sm">{liveChallenge.entriesCount} tracks competing</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. CALL TO ACTION BANNER */}
      <section className="py-24 px-5 sm:px-8 lg:px-10 border-t border-swar-border relative z-10 overflow-hidden">
        <div className="w-full relative rounded-2xl p-10 sm:p-14 bg-swar-surface border border-swar-brass/30 text-left space-y-8">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-swar-brass">
              Join The Collective
            </span>
            <h2 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-swar-text leading-tight">
              Your next breakthrough track starts with one collaborator.
            </h2>
            <p className="text-xs sm:text-sm text-swar-muted font-sans leading-relaxed">
              Create your free artist profile, set your root Sa, and start co-producing today.
            </p>
          </div>

          <form onSubmit={handleQuickSignup} className="max-w-md flex flex-col sm:flex-row items-center gap-3">
            <input
              type="email"
              placeholder="Enter your email address..."
              value={quickEmail}
              onChange={(e) => setQuickEmail(e.target.value)}
              className="w-full px-5 py-3.5 rounded-full bg-swar-bg border border-swar-border text-sm text-swar-text placeholder-swar-muted focus:outline-none focus:border-swar-brass transition-colors"
            />
            <button
              type="submit"
              className="btn-primary w-full sm:w-auto px-7 py-3.5 rounded-full text-sm font-bold shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </form>

          <p className="text-[11px] font-mono text-swar-muted">
            Free forever for independent creators • No credit card required
          </p>
        </div>
      </section>

      {/* Structured Proposal Modal */}
      <ProposalModal
        recipient={proposalRecipient}
        isOpen={isProposalOpen}
        onClose={() => setIsProposalOpen(false)}
        onSuccess={fetchArtists}
      />

      {/* Find Your Sa 10-Second Pitch Modal */}
      <FindYourSaModal
        isOpen={isFindSaOpen}
        onClose={() => setIsFindSaOpen(false)}
      />
    </div>
  );
};
