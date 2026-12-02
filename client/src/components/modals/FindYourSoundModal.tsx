import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  X, 
  Sparkles, 
  Sliders, 
  Music2, 
  Mic, 
  Check, 
  ArrowRight, 
  ArrowLeft,
  Compass,
  Radio,
  Disc3,
  Feather,
  Layers,
  HeartHandshake
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

interface FindYourSoundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const DISCIPLINES = [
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

const GENRES = [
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

const LOOKING_FOR_PRESETS = [
  'A music producer for my Hindi ballad',
  'A classical vocalist for an ambient electronic track',
  'A beat maker for Punjabi folk fusion',
  'A lyricist for contemporary Sufi project',
  'A sitar or sarod instrumentalist for downtempo Lo-Fi',
  'Just jamming & exploring new sonic ideas'
];

export const FindYourSoundModal: React.FC<FindYourSoundModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user, profile, refreshUser } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form State
  const [selectedDisciplines, setSelectedDisciplines] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [lookingFor, setLookingFor] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize with user profile if already present
  useEffect(() => {
    if (profile) {
      if (profile.professions && profile.professions.length > 0) {
        setSelectedDisciplines(profile.professions);
      } else if (profile.primaryProfession) {
        setSelectedDisciplines([profile.primaryProfession]);
      }

      if (profile.favoriteGenres && profile.favoriteGenres.length > 0) {
        setSelectedGenres(profile.favoriteGenres.slice(0, 3));
      } else if (profile.genres && profile.genres.length > 0) {
        setSelectedGenres(profile.genres.slice(0, 3));
      }

      if (profile.lookingFor) {
        setLookingFor(profile.lookingFor);
      }
    }
  }, [profile, isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleDiscipline = (label: string) => {
    setError(null);
    if (selectedDisciplines.includes(label)) {
      if (selectedDisciplines.length === 1) {
        setError('Please keep at least one musical discipline selected.');
        return;
      }
      setSelectedDisciplines(prev => prev.filter(d => d !== label));
    } else {
      setSelectedDisciplines(prev => [...prev, label]);
    }
  };

  const toggleGenre = (genre: string) => {
    setError(null);
    if (selectedGenres.includes(genre)) {
      if (selectedGenres.length === 1) {
        setError('Please keep at least 1 favourite genre selected.');
        return;
      }
      setSelectedGenres(prev => prev.filter(g => g !== genre));
    } else {
      if (selectedGenres.length >= 3) {
        setError('You can select up to 3 favourite genres.');
        return;
      }
      setSelectedGenres(prev => [...prev, genre]);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (selectedDisciplines.length === 0) {
        setError('Please select at least one craft or discipline.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (selectedGenres.length === 0) {
        setError('Please choose between 1 and 3 genres.');
        return;
      }
      setStep(3);
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!lookingFor.trim()) {
      setError('Please select or describe what you are looking for right now.');
      return;
    }

    setLoading(true);
    try {
      await api.updateProfile({
        primaryProfession: selectedDisciplines[0] || 'Musician',
        professions: selectedDisciplines,
        favoriteGenres: selectedGenres,
        genres: selectedGenres,
        lookingFor: lookingFor.trim()
      });

      // Refresh cached user in AuthContext
      await refreshUser();

      // Trigger celebration confetti
      confetti({
        particleCount: 75,
        spread: 80,
        origin: { y: 0.6 }
      });

      // Warm/refresh matches
      await api.refreshCollabMatches().catch(() => {});

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save sound preferences');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
      />

      {/* Modal Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        className="relative w-full max-w-xl bg-swar-card border border-swar-border rounded-3xl shadow-2xl overflow-hidden z-10 text-swar-text flex flex-col max-h-[90vh]"
      >
        {/* Top Header */}
        <div className="p-6 border-b border-swar-border/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-swar-accent/15 border border-swar-accent/30 text-swar-accent flex items-center justify-center">
              <Compass size={20} />
            </div>
            <div>
              <h2 className="font-serif font-black text-xl text-swar-text">
                Find Your Sound
              </h2>
              <p className="text-xs text-swar-muted font-sans">
                Step {step} of 3 • Customise your artist signature & weekly pairings
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Step Progress Indicators */}
        <div className="grid grid-cols-3 gap-2 px-6 pt-4">
          <div className={`h-1.5 rounded-full transition-all ${step >= 1 ? 'bg-swar-accent' : 'bg-swar-surface'}`} />
          <div className={`h-1.5 rounded-full transition-all ${step >= 2 ? 'bg-swar-accent' : 'bg-swar-surface'}`} />
          <div className={`h-1.5 rounded-full transition-all ${step >= 3 ? 'bg-swar-accent' : 'bg-swar-surface'}`} />
        </div>

        {/* Error Feedback */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-sans">
            {error}
          </div>
        )}

        {/* Body Area */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <AnimatePresence mode="wait">
            {/* STEP 1: Disciplines */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-serif font-bold text-lg text-swar-text">
                    What are your musical crafts & disciplines?
                  </h3>
                  <p className="text-xs text-swar-muted font-sans mt-1">
                    Select all that apply. Your primary choice will lead your artist profile.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {DISCIPLINES.map(item => {
                    const isSelected = selectedDisciplines.includes(item.label);
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleDiscipline(item.label)}
                        className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-swar-accent/15 border-swar-accent text-swar-text shadow-xs'
                            : 'bg-swar-surface/40 border-swar-border/70 text-swar-muted hover:border-swar-blue hover:text-swar-text'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon size={16} className={isSelected ? 'text-swar-accent' : 'text-swar-muted'} />
                          <span className="text-xs font-sans font-semibold truncate">{item.label}</span>
                        </div>
                        <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-swar-accent border-swar-accent text-slate-950 font-bold'
                            : 'border-swar-border/60 bg-transparent'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 2: Genres */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-swar-text">
                      Pick 1 to 3 favourite genres
                    </h3>
                    <p className="text-xs text-swar-muted font-sans mt-1">
                      Used to curate your weekly sound pairings & daily AI challenge prompts.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-swar-surface border border-swar-border font-mono text-xs font-bold text-swar-accent">
                    {selectedGenres.length}/3
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                  {GENRES.map(genre => {
                    const isSelected = selectedGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer font-sans text-xs font-semibold ${
                          isSelected
                            ? 'bg-swar-accent text-slate-950 border-swar-accent font-bold shadow-md'
                            : 'bg-swar-surface/40 border-swar-border text-swar-muted hover:border-swar-blue hover:text-swar-text'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 3: What are you looking for right now? */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-serif font-bold text-lg text-swar-text">
                    What are you looking for right now?
                  </h3>
                  <p className="text-xs text-swar-muted font-sans mt-1">
                    Pick a project need or write your exact collaborative vision.
                  </p>
                </div>

                {/* Preset Chips */}
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-swar-muted font-bold block">
                    Quick Presets
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {LOOKING_FOR_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setLookingFor(preset);
                          setError(null);
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all cursor-pointer text-left ${
                          lookingFor === preset
                            ? 'bg-swar-accent text-slate-950 font-bold shadow-xs'
                            : 'bg-swar-surface border border-swar-border text-swar-muted hover:text-swar-text hover:border-swar-blue'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Vision Textarea */}
                <div className="space-y-1.5 pt-2">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-swar-muted font-bold block">
                    Custom Project Goal
                  </label>
                  <textarea
                    rows={3}
                    value={lookingFor}
                    onChange={(e) => {
                      setLookingFor(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. Seeking a Sarod or Violin player to lay down melancholic alaaps over a 120 BPM deep house groove..."
                    className="w-full px-4 py-3 rounded-2xl bg-swar-surface/60 border border-swar-border text-swar-text placeholder-swar-muted/60 text-xs font-sans focus:outline-none focus:border-swar-accent leading-relaxed"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-swar-border/60 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as any)}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-swar-border text-swar-muted hover:text-swar-text text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
            >
              <span>Continue</span>
              <ArrowRight size={13} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
            >
              <Sparkles size={14} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? 'Finding Pairings...' : 'Save & Find Matches'}</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
