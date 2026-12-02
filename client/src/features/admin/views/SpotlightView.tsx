import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Music, 
  CheckCircle2, 
  User, 
  Radio, 
  Play, 
  ExternalLink,
  Save,
  RefreshCw,
  Search
} from 'lucide-react';
import { api } from '../../../lib/api';
import { MusicianProfile, RadioTrack } from '../../../../../shared/types';
import { useToast } from '../../../components/common/Toast';

export const SpotlightView: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Real data lists
  const [musicians, setMusicians] = useState<MusicianProfile[]>([]);
  const [radioTracks, setRadioTracks] = useState<RadioTrack[]>([]);

  // Selected state
  const [selectedArtistId, setSelectedArtistId] = useState('');
  const [customBio, setCustomBio] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackArtistName, setTrackArtistName] = useState('');
  const [trackGenre, setTrackGenre] = useState('');
  const [trackAudioUrl, setTrackAudioUrl] = useState('');
  const [trackDescription, setTrackDescription] = useState('');
  const [weekLabel, setWeekLabel] = useState('Week of Nov 25');

  const [artistSearch, setArtistSearch] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [spotlightData, artists, playlist] = await Promise.all([
        api.engagementGetSpotlight(),
        api.getMusicians(),
        api.radioGetPlaylist()
      ]);

      setMusicians(Array.isArray(artists) ? artists : (artists as any).profiles || []);
      setRadioTracks(playlist);

      if (spotlightData) {
        if (spotlightData.spotlightArtist) {
          setSelectedArtistId(spotlightData.spotlightArtist.id);
          setCustomBio(spotlightData.spotlightArtist.bio || '');
        }
        if (spotlightData.trackOfTheWeek) {
          const t = spotlightData.trackOfTheWeek;
          setTrackTitle(t.title || '');
          setTrackArtistName(t.artistName || '');
          setTrackGenre(t.genre || '');
          setTrackAudioUrl(t.audioUrl || '');
          setTrackDescription(t.description || '');
          setWeekLabel(t.weekLabel || 'Week of Nov 25');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to load spotlight config', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.engagementAdminUpdateSpotlight({
        spotlightArtistId: selectedArtistId,
        spotlightCustomBio: customBio.trim(),
        trackOfTheWeek: {
          title: trackTitle.trim(),
          artistName: trackArtistName.trim(),
          genre: trackGenre.trim(),
          audioUrl: trackAudioUrl,
          description: trackDescription.trim(),
          weekLabel: weekLabel.trim()
        }
      });

      showToast('Spotlight Artist & Track of the Week updated successfully!', { type: 'success' });
    } catch (err: any) {
      showToast(err.message || 'Failed to update spotlight', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const selectedArtist = musicians.find((m) => m.id === selectedArtistId || m.userId === selectedArtistId);

  const filteredMusicians = musicians.filter(
    (m) =>
      m.fullName.toLowerCase().includes(artistSearch.toLowerCase()) ||
      m.username.toLowerCase().includes(artistSearch.toLowerCase()) ||
      m.city?.toLowerCase().includes(artistSearch.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
              Admin Editorial
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--text)]">
            Spotlight & Track of the Week
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Curate the featured platform artist and highlight a standout track across SWAR Landing & Discover.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 1: SPOTLIGHT ARTIST OF THE WEEK */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-[var(--text)]">Spotlight Artist</h3>
                <p className="text-xs text-[var(--muted)]">Featured master musician on landing stage</p>
              </div>
            </div>

            {/* Select Artist with Search */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                Select Musician from Real Members *
              </label>

              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-[var(--muted)]" />
                <input
                  type="text"
                  placeholder="Filter members by name, city or username..."
                  value={artistSearch}
                  onChange={(e) => setArtistSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)]">
                {filteredMusicians.map((m) => {
                  const isSelected = selectedArtistId === m.id || selectedArtistId === m.userId;
                  return (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSelectedArtistId(m.id);
                        if (!customBio) setCustomBio(m.bio || m.tagline || '');
                      }}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--accent)] text-black font-semibold'
                          : 'hover:bg-[var(--surface)] text-[var(--text)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-slate-800 shrink-0 overflow-hidden text-[10px] flex items-center justify-center font-bold">
                          {m.fullName?.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="truncate">
                          <span className="text-xs">{m.fullName}</span>
                          <span className="text-[10px] opacity-75 ml-1.5">(@{m.username} • {m.city})</span>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Editorial Quote / Bio */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                Editorial Blurb / Highlight Quote
              </label>
              <textarea
                rows={3}
                placeholder="Highlight their recent performance, technique, or why they inspire the collective..."
                value={customBio}
                onChange={(e) => setCustomBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
              />
            </div>

            {/* Live Card Preview */}
            {selectedArtist && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[var(--bg-2)] to-[var(--surface-2)] border border-[var(--accent)]/30 space-y-2">
                <span className="text-[10px] font-mono text-[var(--accent)] uppercase tracking-wider">
                  Live Preview: Spotlight Card
                </span>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden font-bold flex items-center justify-center text-amber-400">
                    {selectedArtist.fullName.slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-sm text-[var(--text)]">{selectedArtist.fullName}</h4>
                    <p className="text-[11px] text-[var(--muted)]">{selectedArtist.primaryProfession} • {selectedArtist.city}</p>
                  </div>
                </div>
                {customBio && (
                  <p className="text-xs text-[var(--text)] italic pt-1">
                    "{customBio}"
                  </p>
                )}
              </div>
            )}
          </div>

          {/* SECTION 2: TRACK OF THE WEEK */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
              <div className="w-8 h-8 rounded-lg bg-[var(--blue)]/15 text-[var(--blue)] flex items-center justify-center">
                <Music className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-[var(--text)]">Track of the Week</h3>
                <p className="text-xs text-[var(--muted)]">Featured community audio release</p>
              </div>
            </div>

            {/* Quick Pick from Radio Playlist */}
            {radioTracks.length > 0 && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Quick Select from Radio Rotation
                </label>
                <div className="max-h-36 overflow-y-auto space-y-1 p-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)]">
                  {radioTracks.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => {
                        setTrackTitle(t.title);
                        setTrackArtistName(t.artistName);
                        setTrackGenre(t.genre);
                        setTrackAudioUrl(t.audioUrl || '');
                        setTrackDescription(`Hand-picked from ${t.artistName}'s original recordings.`);
                      }}
                      className="w-full text-left p-1.5 rounded-lg hover:bg-[var(--surface)] text-xs text-[var(--text)] flex items-center justify-between group transition-colors"
                    >
                      <div className="truncate">
                        <span className="font-semibold">{t.title}</span>
                        <span className="text-[10px] text-[var(--muted)] ml-2">by {t.artistName}</span>
                      </div>
                      <span className="text-[10px] text-[var(--accent)] opacity-0 group-hover:opacity-100 font-mono">
                        Select
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Track Title *
                </label>
                <input
                  type="text"
                  required
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Artist Name *
                </label>
                <input
                  type="text"
                  required
                  value={trackArtistName}
                  onChange={(e) => setTrackArtistName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Genre
                </label>
                <input
                  type="text"
                  value={trackGenre}
                  onChange={(e) => setTrackGenre(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                  Week Label
                </label>
                <input
                  type="text"
                  value={weekLabel}
                  onChange={(e) => setWeekLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                Curator Description
              </label>
              <textarea
                rows={2}
                value={trackDescription}
                onChange={(e) => setTrackDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 transition-all shadow-md shadow-[var(--accent)]/20"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save & Publish Spotlight'}
          </button>
        </div>
      </form>
    </div>
  );
};
export default SpotlightView;