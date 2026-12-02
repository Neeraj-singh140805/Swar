import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Sparkles, 
  AlertCircle, 
  ArrowRight, 
  ArrowLeft,
  Check, 
  Mic, 
  Music2, 
  Radio, 
  Sliders, 
  Disc3, 
  Feather, 
  Layers 
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { DemoAudioUploader } from './components/DemoAudioUploader';

const CRAFT_OPTIONS = [
  { id: 'Vocals', label: 'Singer & Vocalist', icon: Mic },
  { id: 'Lyrics', label: 'Lyricist & Songwriter', icon: Feather },
  { id: 'Producer', label: 'Music Producer', icon: Sliders },
  { id: 'Beats', label: 'Beat Maker', icon: Disc3 },
  { id: 'Tabla', label: 'Tabla & Percussion', icon: Radio },
  { id: 'Sitar', label: 'Sitar & Strings', icon: Music2 },
  { id: 'Sarod', label: 'Sarod & Classical', icon: Music2 },
  { id: 'Guitar', label: 'Guitarist', icon: Music2 },
  { id: 'Violin', label: 'Violinist & Arranger', icon: Music2 },
  { id: 'Flute', label: 'Bansuri & Flute', icon: Music2 },
  { id: 'Keys', label: 'Pianist & Keyboardist', icon: Music2 },
  { id: 'Mixing', label: 'Audio & Mixing Engineer', icon: Layers }
];

const GENRE_OPTIONS = [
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
];

const AVAILABILITY_OPTIONS = [
  { id: 'AVAILABLE', label: 'Open to collaborate', desc: 'Actively taking on new tracks and relay sessions' },
  { id: 'WEEKENDS_ONLY', label: 'Weekend sessions', desc: 'Available for focused jams on Saturdays & Sundays' },
  { id: 'BUSY', label: 'In the studio', desc: 'Currently heads-down on solo releases' }
];

const GOAL_PRESETS = [
  'Looking for a producer to craft my indie fusion track',
  'Want to lay down vocals or classical alaaps for beats',
  'Searching for a sitar/sarod instrumentalist for lo-fi projects',
  'Eager to collaborate on relay tracks and stage challenges'
];

type OnboardingStage = 'CREDENTIALS' | 'CRAFT' | 'GENRES' | 'GOALS' | 'DEMO_AUDIO';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register: authRegister, refreshUser } = useAuth();

  const queryEmail = searchParams.get('email') || '';

  // Credentials State
  const [stage, setStage] = useState<OnboardingStage>('CREDENTIALS');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(queryEmail);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Find Your Sound Wizard State (Nothing pre-selected)
  const [primaryCraft, setPrimaryCraft] = useState<string>('');
  const [secondaryCrafts, setSecondaryCrafts] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [goalText, setGoalText] = useState('');
  const [availability, setAvailability] = useState('AVAILABLE');

  // Handle Account Creation
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setError('Please fill in all account fields.');
      return;
    }

    setLoading(true);
    try {
      await authRegister({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim(),
        password
      });
      // Immediately progress into Find Your Sound wizard
      setStage('CRAFT');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSecondaryCraft = (craft: string) => {
    if (craft === primaryCraft) return;
    if (secondaryCrafts.includes(craft)) {
      setSecondaryCrafts(secondaryCrafts.filter(c => c !== craft));
    } else {
      if (secondaryCrafts.length >= 2) return;
      setSecondaryCrafts([...secondaryCrafts, craft]);
    }
  };

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genre));
    } else {
      if (selectedGenres.length >= 3) return;
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const saveProfileAndContinueToDemo = async () => {
    setLoading(true);
    try {
      const allProfessions = primaryCraft 
        ? [primaryCraft, ...secondaryCrafts] 
        : secondaryCrafts;

      await api.updateProfile({
        primaryProfession: primaryCraft || undefined,
        professions: allProfessions.length > 0 ? allProfessions : undefined,
        genres: selectedGenres.length > 0 ? selectedGenres : undefined,
        favoriteGenres: selectedGenres.length > 0 ? selectedGenres : undefined,
        lookingFor: goalText.trim() || undefined,
        availability: availability as any
      });
      if (refreshUser) await refreshUser();
    } catch (err) {
      console.warn('Failed to save onboarding sound profile:', err);
    } finally {
      setLoading(false);
      setStage('DEMO_AUDIO');
    }
  };

  const finishOnboarding = async () => {
    if (refreshUser) await refreshUser();
    navigate('/home');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4 py-12 transition-colors duration-300">
      <div className="w-full max-w-xl space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-swar-surface border border-swar-brass/40 text-swar-brass flex items-center justify-center font-devanagari font-black text-2xl shadow-studio-sm group-hover:scale-105 transition-transform">
              स्वर
            </div>
            <span className="font-serif text-2xl font-black text-[var(--text)] tracking-wide">SWAR</span>
          </Link>
          <h2 className="font-serif text-3xl font-bold text-[var(--text)] tracking-tight">
            {stage === 'CREDENTIALS' && 'Join the Artist Collective'}
            {stage === 'CRAFT' && 'Find Your Sound (1/4): Craft'}
            {stage === 'GENRES' && 'Find Your Sound (2/4): Genres'}
            {stage === 'GOALS' && 'Find Your Sound (3/4): Goals'}
            {stage === 'DEMO_AUDIO' && 'Find Your Sound (4/4): Demo Audio'}
          </h2>
          <p className="text-xs text-[var(--muted)] font-sans">
            {stage === 'CREDENTIALS' && 'Create your account to start making and releasing tracks together.'}
            {stage === 'CRAFT' && 'Select your primary instrument or discipline, and up to two secondary crafts.'}
            {stage === 'GENRES' && 'Choose up to 3 genres that represent your musical style.'}
            {stage === 'GOALS' && 'Tell the community what you are looking to build and when you are free.'}
            {stage === 'DEMO_AUDIO' && 'Upload a real demo audio file (.mp3, .wav, .m4a) so musicians can hear your sound.'}
          </p>
        </div>

        {/* Wizard Card */}
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--border)] p-6 sm:p-8 shadow-xl space-y-6">
          
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STAGE 0: CREDENTIALS */}
          {stage === 'CREDENTIALS' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-sans font-medium text-[var(--muted)] mb-1.5">
                    Full Name <span className="text-[var(--accent)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Meera Raman"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-sans font-medium text-[var(--muted)] mb-1.5">
                    Username <span className="text-[var(--accent)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. meera_vocals"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-sans font-medium text-[var(--muted)] mb-1.5">
                    Email Address <span className="text-[var(--accent)]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-sans font-medium text-[var(--muted)] mb-1.5">
                    Password <span className="text-[var(--accent)]">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {loading ? <span>Creating Account...</span> : <span>Create Account & Continue</span>}
                <ArrowRight size={14} />
              </button>

              <div className="pt-2 text-center text-xs text-[var(--muted)] font-sans">
                Already have an account?{' '}
                <Link to="/login" className="text-[var(--accent)] font-bold hover:underline">
                  Sign In
                </Link>
              </div>
            </form>
          )}

          {/* STAGE 1: CRAFT (Pick 1 Primary, Up to 2 Secondary) */}
          {stage === 'CRAFT' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider block mb-2">
                  1. Pick Your Primary Craft <span className="text-[var(--accent)]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CRAFT_OPTIONS.map((craft) => {
                    const Icon = craft.icon;
                    const isSelected = primaryCraft === craft.label;
                    return (
                      <button
                        key={`primary-${craft.id}`}
                        type="button"
                        onClick={() => {
                          setPrimaryCraft(craft.label);
                          if (secondaryCrafts.includes(craft.label)) {
                            setSecondaryCrafts(secondaryCrafts.filter(c => c !== craft.label));
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy font-bold'
                            : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-swar-brass/60'
                        }`}
                      >
                        <Icon size={16} className={isSelected ? 'text-[#F0EADF]' : 'text-swar-brass'} />
                        <span className="text-xs truncate">{craft.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {primaryCraft && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider block">
                      2. Secondary Crafts (Optional, up to 2)
                    </label>
                    <span className="text-[11px] font-mono text-[var(--muted)]">{secondaryCrafts.length}/2</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CRAFT_OPTIONS.filter(c => c.label !== primaryCraft).map((craft) => {
                      const isSelected = secondaryCrafts.includes(craft.label);
                      return (
                        <button
                          key={`sec-${craft.id}`}
                          type="button"
                          onClick={() => toggleSecondaryCraft(craft.label)}
                          className={`p-2.5 rounded-xl border text-left transition-all text-xs flex items-center justify-between ${
                            isSelected
                              ? 'bg-[var(--surface-2)] border-[var(--accent)] text-[var(--accent)] font-semibold'
                              : 'bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <span className="truncate">{craft.label}</span>
                          {isSelected && <Check size={13} className="text-[var(--accent)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-between border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setStage('GENRES')}
                  className="text-xs text-[var(--muted)] hover:text-[var(--text)] font-medium transition-colors"
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  onClick={() => setStage('GENRES')}
                  className="btn-primary px-6 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Next: Genres</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: GENRES (Up to 3, Nothing pre-selected) */}
          {stage === 'GENRES' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider block">
                  Select Up to 3 Genres
                </label>
                <span className="text-[11px] font-mono text-[var(--muted)]">{selectedGenres.length}/3 selected</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GENRE_OPTIONS.map((genre) => {
                  const isSelected = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`p-3 rounded-xl border text-center text-xs font-medium transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy font-bold'
                          : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-swar-brass/60'
                      }`}
                    >
                      <span>{genre}</span>
                      {isSelected && <Check size={14} className="text-[#F0EADF]" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setStage('CRAFT')}
                  className="text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1"
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStage('GOALS')}
                    className="text-xs text-[var(--muted)] hover:text-[var(--text)] font-medium transition-colors"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage('GOALS')}
                    className="btn-primary px-6 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5"
                  >
                    <span>Next: Goals</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3: GOALS & AVAILABILITY */}
          {stage === 'GOALS' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider block mb-2">
                  What are you looking to create on SWAR?
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Seeking a beat producer for a fusion EP, or open to singing alaaps on relay tracks..."
                  value={goalText}
                  onChange={(e) => setGoalText(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl text-xs text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none focus:border-[var(--accent)] transition-colors"
                />

                {/* Preset Chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGoalText(preset)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] text-[var(--muted)] hover:text-[var(--text)] transition-colors text-left"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider block mb-2">
                  Your Availability
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvailability(opt.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        availability === opt.id
                          ? 'bg-[var(--surface-2)] border-[var(--accent)] text-[var(--text)] shadow-sm'
                          : 'bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <div className="font-semibold text-xs text-[var(--text)]">{opt.label}</div>
                      <div className="text-[10px] text-[var(--muted)] mt-0.5 leading-tight">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setStage('GENRES')}
                  className="text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1"
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={saveProfileAndContinueToDemo}
                    className="text-xs text-[var(--muted)] hover:text-[var(--text)] font-medium transition-colors"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={saveProfileAndContinueToDemo}
                    className="btn-primary px-6 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Sparkles size={14} />
                    <span>{loading ? 'Saving...' : 'Next: Demo Audio'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: DEMO AUDIO FILE */}
          {stage === 'DEMO_AUDIO' && (
            <DemoAudioUploader
              initialGenre={selectedGenres[0] || 'Indie'}
              submitLabel="Upload Demo & Enter SWAR"
              skipLabel="Skip & Enter SWAR"
              onBack={() => setStage('GOALS')}
              onUploaded={finishOnboarding}
              onSkip={finishOnboarding}
            />
          )}

        </div>
      </div>
    </div>
  );
};
export default SignupPage;
