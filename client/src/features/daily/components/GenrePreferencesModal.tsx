import React, { useState } from 'react';
import { X, Check, Music2, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

const ALL_GENRES = [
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

interface GenrePreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (genres: string[]) => void;
}

export const GenrePreferencesModal: React.FC<GenrePreferencesModalProps> = ({ isOpen, onClose, onUpdated }) => {
  const { user, profile, updateFavoriteGenres } = useAuth();
  const current = (user?.favoriteGenres && user.favoriteGenres.length > 0)
    ? user.favoriteGenres
    : (profile?.favoriteGenres && profile.favoriteGenres.length > 0)
    ? profile.favoriteGenres
    : ['Hindustani', 'Indie pop'];

  const [selected, setSelected] = useState<string[]>(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggle = (genre: string) => {
    setError(null);
    if (selected.includes(genre)) {
      if (selected.length === 1) {
        setError('Please keep at least 1 favourite genre selected.');
        return;
      }
      setSelected(selected.filter(g => g !== genre));
    } else {
      if (selected.length >= 3) {
        setError('You can select a maximum of 3 favourite genres.');
        return;
      }
      setSelected([...selected, genre]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateFavoriteGenres(selected);
      if (onUpdated) onUpdated(selected);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-swar-card border border-swar-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-swar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-swar-marigold/15 text-swar-marigold flex items-center justify-center">
              <Music2 size={16} />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-swar-text">Personalize Daily Content</h3>
              <p className="text-xs text-swar-muted font-sans">Pick 1 to 3 genres for your daily quizzes & prompts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-surface transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle size={15} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-swar-muted">
            <span>Select between 1 and 3 disciplines</span>
            <span className="font-mono text-swar-marigold font-bold">{selected.length} / 3 chosen</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ALL_GENRES.map(genre => {
              const isChosen = selected.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggle(genre)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer text-left ${
                    isChosen
                      ? 'bg-swar-marigold text-black border-swar-marigold font-bold shadow-xs'
                      : 'bg-swar-surface text-swar-text border-swar-border hover:border-swar-marigold/50'
                  }`}
                >
                  <span>{genre}</span>
                  {isChosen && <Check size={14} className="stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-swar-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-swar-muted hover:text-swar-text transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || selected.length === 0}
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-swar-marigold text-black text-xs font-bold hover:bg-swar-marigold-light transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <span>Saving...</span> : <span>Save Preferences</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
