import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Plus, 
  Layers, 
  Clock, 
  CheckCircle2, 
  Mic, 
  Upload, 
  Volume2, 
  VolumeX, 
  Radio, 
  Sparkles, 
  User as UserIcon, 
  AlertCircle,
  X,
  Share2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { RelayTrack, RelayTrackLayer } from '../../../../shared/types';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';

// Available instruments for quick selection
const COMMON_INSTRUMENTS = [
  'Sitar', 'Tabla', 'Bansuri (Flute)', 'Sarangi', 'Tanpura', 
  'Acoustic Guitar', 'Harmonium', 'Vocals', 'Violin', 'Synth Bass',
  'Lo-fi Drums', 'Electric Guitar', 'Santur', 'Mridangam'
];

const GENRES = [
  'Hindustani', 'Carnatic', 'Sufi', 'Ghazal', 'Indie pop', 
  'Jazz', 'Punjabi folk', 'Lo-fi', 'Classical fusion'
];

export const RelayTracksPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tracks, setTracks] = useState<RelayTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [addLayerTrack, setAddLayerTrack] = useState<RelayTrack | null>(null);

  // New Relay Form State
  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState('Classical fusion');
  const [newBpm, setNewBpm] = useState(110);
  const [newScale, setNewScale] = useState('Raga Bhairavi');
  const [newMaxLayers, setNewMaxLayers] = useState(4);
  const [starterTitle, setStarterTitle] = useState('');
  const [starterInstrument, setStarterInstrument] = useState('Sitar');
  const [starterAudioUrl, setStarterAudioUrl] = useState('');
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  // Add Layer Form State
  const [layerTitle, setLayerTitle] = useState('');
  const [layerInstrument, setLayerInstrument] = useState('Tabla');
  const [layerAudioUrl, setLayerAudioUrl] = useState('');
  const [isSubmittingLayer, setIsSubmittingLayer] = useState(false);

  // Audio Recording State for Starter / Layer
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<any>(null);

  // Load relay tracks
  const loadTracks = async () => {
    try {
      setLoading(true);
      const data = await api.relayGetTracks();
      setTracks(data);
    } catch (err: any) {
      showToast(err.message || 'Failed to load relay tracks', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTracks();
  }, []);

  // Filtered tracks
  const filteredTracks = tracks.filter((t) => {
    if (filter === 'IN_PROGRESS') return t.status === 'IN_PROGRESS';
    if (filter === 'COMPLETED') return t.status === 'COMPLETED';
    return true;
  });

  // Recording audio via browser mic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          if (addLayerTrack) {
            setLayerAudioUrl(base64Audio);
          } else {
            setStarterAudioUrl(base64Audio);
          }
        };
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => {
          if (s >= 16) {
            stopRecording();
            return 16;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      showToast('Could not access microphone', { type: 'error' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isLayer = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        if (isLayer) {
          setLayerAudioUrl(reader.result as string);
        } else {
          setStarterAudioUrl(reader.result as string);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Submit New Relay Track
  const handleCreateRelayTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !starterTitle.trim() || !starterInstrument) {
      showToast('Please fill out all required fields', { type: 'error' });
      return;
    }

    try {
      setIsSubmittingNew(true);
      const audioToSubmit = starterAudioUrl || 'data:audio/mp3;base64,//relay_loop_sample';
      const created = await api.relayCreateTrack({
        title: newTitle.trim(),
        genre: newGenre,
        bpm: Number(newBpm),
        scaleOrRaga: newScale.trim(),
        maxLayers: Number(newMaxLayers),
        turnDurationHours: 48,
        starterLayer: {
          title: starterTitle.trim(),
          instrument: starterInstrument.trim(),
          audioUrl: audioToSubmit,
          duration: '00:15'
        }
      });

      showToast('Relay track created! Now open for collaborators.', { type: 'success' });
      setTracks([created, ...tracks]);
      setCreateModalOpen(false);
      // Reset form
      setNewTitle('');
      setStarterTitle('');
      setStarterAudioUrl('');
    } catch (err: any) {
      showToast(err.message || 'Failed to create relay track', { type: 'error' });
    } finally {
      setIsSubmittingNew(false);
    }
  };

  // Submit Layer to Existing Track
  const handleAddLayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addLayerTrack || !layerTitle.trim() || !layerInstrument.trim()) {
      showToast('Please enter layer title and instrument', { type: 'error' });
      return;
    }

    try {
      setIsSubmittingLayer(true);
      const audioToSubmit = layerAudioUrl || 'data:audio/mp3;base64,//relay_layer_sample';
      const updated = await api.relayAddLayer(addLayerTrack.id, {
        title: layerTitle.trim(),
        instrument: layerInstrument.trim(),
        audioUrl: audioToSubmit,
        duration: '00:15'
      });

      showToast(
        updated.status === 'COMPLETED'
          ? 'Final layer added! Track is now completed and released with collective credits!'
          : 'Layer successfully added to relay track!',
        { type: 'success' }
      );

      setTracks(tracks.map((t) => (t.id === updated.id ? updated : t)));
      setAddLayerTrack(null);
      setLayerTitle('');
      setLayerAudioUrl('');
    } catch (err: any) {
      showToast(err.message || 'Failed to add layer', { type: 'error' });
    } finally {
      setIsSubmittingLayer(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 selection:bg-[var(--accent)] selection:text-black">
      {/* Page Header */}
      <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-12 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-swar-burgundy/20 text-swar-brass border border-swar-burgundy/40">
                <Layers className="w-3.5 h-3.5" /> Collective Audio Chain
              </span>
              <span className="text-xs text-[var(--muted)]">Exquisite Corpse Multi-Track Engine</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--text)]">
              Relay Tracks
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--muted)] max-w-xl">
              Start with an 8-bar loop. Pass the baton to another artist to stack drums, melodies, or ragas. Once full, the track releases collectively to SWAR Radio.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (!user) {
                  showToast('Please sign in to start a relay track', { type: 'error' });
                  return;
                }
                setCreateModalOpen(true);
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] shadow-md shadow-[var(--accent)]/30 transition-all active:scale-95 border border-[var(--accent)]"
            >
              <Plus className="w-4 h-4" /> Start a Relay Track
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Filter Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-[var(--border)]">
          <div className="flex gap-2">
            {[
              { key: 'ALL', label: 'All Chains' },
              { key: 'IN_PROGRESS', label: 'In Progress (Open for Layer)' },
              { key: 'COMPLETED', label: 'Released Masters' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wider transition-all border ${
                  filter === tab.key
                    ? 'bg-[var(--surface-2)] text-[var(--accent)] border-[var(--accent)] shadow-sm'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[var(--muted)] font-mono">
            {filteredTracks.length} {filter === 'COMPLETED' ? 'Released Masters' : filter === 'IN_PROGRESS' ? 'Active Tracks' : 'Total Tracks'}
          </span>
        </div>

        {/* Tracks List */}
        {loading ? (
          <div className="py-20 text-center text-[var(--muted)] animate-pulse">
            Loading relay audio stacks...
          </div>
        ) : filteredTracks.length === 0 ? (
          <div className="py-20 text-center bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 max-w-md mx-auto space-y-4">
            <Layers className="w-12 h-12 text-[var(--muted)] mx-auto opacity-50" />
            <h3 className="font-serif text-lg font-medium text-[var(--text)]">No relay tracks in this view</h3>
            <p className="text-xs text-[var(--muted)]">
              Be the first to lay down an 8-bar starter loop and invite other musicians to build with you!
            </p>
            {user && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-black text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Start Loop Now
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {filteredTracks.map((track) => (
              <RelayTrackCard
                key={track.id}
                track={track}
                onAddLayerClick={() => {
                  if (!user) {
                    showToast('Please sign in to contribute a layer', { type: 'error' });
                    return;
                  }
                  setAddLayerTrack(track);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* START RELAY TRACK MODAL */}
      <AnimatePresence>
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="font-serif text-xl font-medium text-[var(--text)]">Start a Relay Track</h3>
                  <p className="text-xs text-[var(--muted)]">Lay down an 8-bar starter loop for the community</p>
                </div>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateRelayTrack} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                    Track Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Midnight Raga Groove"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                      Genre
                    </label>
                    <select
                      value={newGenre}
                      onChange={(e) => setNewGenre(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    >
                      {GENRES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                      BPM ({newBpm})
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="220"
                      value={newBpm}
                      onChange={(e) => setNewBpm(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                      Scale or Raga
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Yaman, C Minor"
                      value={newScale}
                      onChange={(e) => setNewScale(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                      Total Layers Limit
                    </label>
                    <select
                      value={newMaxLayers}
                      onChange={(e) => setNewMaxLayers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    >
                      <option value={3}>3 Layers</option>
                      <option value={4}>4 Layers (Recommended)</option>
                      <option value={5}>5 Layers</option>
                      <option value={6}>6 Layers</option>
                    </select>
                  </div>
                </div>

                {/* STARTER LOOP SECTION */}
                <div className="p-4 rounded-2xl bg-[var(--bg-2)] border border-[var(--border)] space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      Layer 1: Starter Loop (8 Bars)
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--muted)] block mb-1">
                      Starter Layer Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sitar Intro Theme"
                      value={starterTitle}
                      onChange={(e) => setStarterTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--muted)] block mb-1">
                      Instrument
                    </label>
                    <select
                      value={starterInstrument}
                      onChange={(e) => setStarterInstrument(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                    >
                      {COMMON_INSTRUMENTS.map((inst) => (
                        <option key={inst} value={inst}>{inst}</option>
                      ))}
                    </select>
                  </div>

                  {/* Audio Input: Record or Upload */}
                  <div>
                    <label className="text-xs font-medium text-[var(--muted)] block mb-1">
                      Audio Source
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          isRecording
                            ? 'bg-red-500 text-white border-red-500 animate-pulse'
                            : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        {isRecording ? `Recording (${recordingSeconds}s)...` : 'Record 8 Bars'}
                      </button>

                      <label className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold border bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Audio</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => handleFileUpload(e, false)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {starterAudioUrl && (
                      <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 8-Bar Audio Ready
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingNew}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 disabled:opacity-50"
                  >
                    {isSubmittingNew ? 'Creating...' : 'Start Relay Track'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADD NEXT LAYER MODAL */}
      <AnimatePresence>
        {addLayerTrack && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="font-serif text-xl font-medium text-[var(--text)]">
                    Add Layer {addLayerTrack.layers.length + 1} of {addLayerTrack.maxLayers}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">Contribute to "{addLayerTrack.title}"</p>
                </div>
                <button
                  onClick={() => setAddLayerTrack(null)}
                  className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddLayer} className="space-y-4">
                <div className="p-3 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--muted)] space-y-1">
                  <div>Track Key / Raga: <span className="text-[var(--text)] font-semibold">{addLayerTrack.scaleOrRaga || 'Open'}</span></div>
                  <div>Tempo: <span className="text-[var(--text)] font-semibold">{addLayerTrack.bpm} BPM</span></div>
                  <div>Turn window: <span className="text-amber-400 font-semibold">48 Hours</span></div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                    Layer Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Driving Tabla Theka"
                    value={layerTitle}
                    onChange={(e) => setLayerTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                    Your Instrument *
                  </label>
                  <select
                    value={layerInstrument}
                    onChange={(e) => setLayerInstrument(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] outline-none"
                  >
                    {COMMON_INSTRUMENTS.map((inst) => (
                      <option key={inst} value={inst}>{inst}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block mb-1">
                    Audio Layer (8 Bars)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                        isRecording
                          ? 'bg-red-500 text-white border-red-500 animate-pulse'
                          : 'bg-[var(--bg-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      {isRecording ? `Recording (${recordingSeconds}s)...` : 'Record 8 Bars'}
                    </button>

                    <label className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border bg-[var(--bg-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File</span>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => handleFileUpload(e, true)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {layerAudioUrl && (
                    <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Audio layer recorded and ready to commit!
                    </div>
                  )}
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setAddLayerTrack(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingLayer}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 disabled:opacity-50"
                  >
                    {isSubmittingLayer ? 'Committing Layer...' : 'Commit Layer to Stack'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- STACKED WAVEFORM SEQUENCER COMPONENT FOR EACH RELAY TRACK ---
const RelayTrackCard: React.FC<{
  track: RelayTrack;
  onAddLayerClick: () => void;
}> = ({ track, onAddLayerClick }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [mutedLayers, setMutedLayers] = useState<Record<string, boolean>>({});
  const [soloLayerId, setSoloLayerId] = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState(0);

  const animTimerRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const synthNodesRef = useRef<{ stop: () => void }[]>([]);

  const isCompleted = track.status === 'COMPLETED';
  const openSlotsCount = track.maxLayers - track.layers.length;

  const toggleLayerMute = (layerId: string) => {
    setMutedLayers((prev) => ({ ...prev, [layerId]: !prev[layerId] }));
  };

  const toggleLayerSolo = (layerId: string) => {
    setSoloLayerId((prev) => (prev === layerId ? null : layerId));
  };

  // Synchronized multi-track loop playback simulation
  const startSynchronizedPlayback = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      // Generate pleasant harmonic chord / rhythm for active layers
      track.layers.forEach((layer, idx) => {
        const isMuted = mutedLayers[layer.id];
        const isSolo = soloLayerId !== null && soloLayerId !== layer.id;
        if (isMuted || isSolo) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const freq = 146.83 * (idx === 0 ? 1 : idx === 1 ? 1.5 : idx === 2 ? 1.25 : 2);
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';

        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();

        synthNodesRef.current.push({
          stop: () => {
            try {
              osc.stop();
              osc.disconnect();
            } catch {}
          }
        });
      });
    } catch {}

    setIsPlaying(true);
    setProgressPercent(0);

    const stepMs = 50;
    const totalMs = 15000; // 15 sec loop
    animTimerRef.current = setInterval(() => {
      setProgressPercent((p) => {
        if (p >= 100) return 0;
        return p + (stepMs / totalMs) * 100;
      });
    }, stepMs);
  };

  const stopSynchronizedPlayback = () => {
    setIsPlaying(false);
    setProgressPercent(0);
    if (animTimerRef.current) clearInterval(animTimerRef.current);
    synthNodesRef.current.forEach((n) => n.stop());
    synthNodesRef.current = [];
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopSynchronizedPlayback();
    };
  }, []);

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      {/* Track Header & Meta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--accent)] border border-[var(--border)]">
              {track.genre}
            </span>
            <span className="text-xs text-[var(--muted)] font-mono">{track.bpm} BPM</span>
            {track.scaleOrRaga && (
              <span className="text-xs text-[var(--muted)]">• {track.scaleOrRaga}</span>
            )}
            {isCompleted ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Released Master
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Layer {track.layers.length} of {track.maxLayers}
              </span>
            )}
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--text)]">
            {track.title}
          </h2>

          <div className="text-xs text-[var(--muted)] mt-1">
            Initiated by <span className="text-[var(--text)] font-semibold">{track.creatorName}</span>
          </div>
        </div>

        {/* Master Play Button & Action */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (isPlaying) stopSynchronizedPlayback();
              else startSynchronizedPlayback();
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all shadow-md ${
              isPlaying
                ? 'bg-[var(--blue)] text-white shadow-[var(--blue)]/30'
                : 'bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] shadow-[var(--accent)]/25'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'Pause All Layers' : 'Play Stack Sync'}
          </button>

          {!isCompleted && openSlotsCount > 0 && (
            <button
              onClick={onAddLayerClick}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-[var(--accent)]" /> Add Layer
            </button>
          )}

          {isCompleted && (
            <Link
              to="/radio"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--accent)] border border-[var(--accent)]/30 hover:bg-[var(--accent)]/10 transition-all"
            >
              <Radio className="w-3.5 h-3.5" /> Listen on Radio
            </Link>
          )}
        </div>
      </div>

      {/* STACKED WAVEFORMS SEQUENCER CONTAINER */}
      <div className="space-y-3 relative">
        {/* Global Synchronized Playhead Line */}
        {isPlaying && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--accent)] z-20 pointer-events-none transition-all duration-75"
            style={{ left: `${progressPercent}%` }}
          />
        )}

        {/* Render Each Layer */}
        {track.layers.map((layer, idx) => {
          const isMuted = mutedLayers[layer.id];
          const isSolo = soloLayerId === layer.id;

          return (
            <div
              key={layer.id}
              className={`p-3.5 sm:p-4 rounded-2xl border transition-all relative overflow-hidden ${
                isMuted
                  ? 'bg-[var(--bg-2)]/50 border-[var(--border)] opacity-60'
                  : isSolo
                  ? 'bg-[var(--surface-2)] border-[var(--blue)] shadow-sm'
                  : 'bg-[var(--bg-2)] border-[var(--border)] hover:border-[var(--muted)]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Layer Meta */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-7 h-7 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center font-mono text-xs font-bold">
                    {idx + 1}
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                      <span>{layer.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]">
                        {layer.instrument}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      By {layer.artistName}
                    </div>
                  </div>
                </div>

                {/* Simulated Stacked Waveform Visualizer */}
                <div className="flex-1 h-8 flex items-center gap-0.5 px-4 overflow-hidden">
                  {Array.from({ length: 40 }).map((_, barIdx) => {
                    // Procedural wave pattern
                    const h = Math.abs(Math.sin((barIdx + idx * 5) * 0.35)) * 80 + 15;
                    const isPassed = (barIdx / 40) * 100 <= progressPercent;

                    return (
                      <div
                        key={barIdx}
                        className={`w-1 rounded-full transition-all ${
                          isMuted
                            ? 'bg-zinc-600'
                            : isPassed && isPlaying
                            ? 'bg-[var(--accent)]'
                            : 'bg-zinc-700'
                        }`}
                        style={{ height: `${h}%` }}
                      />
                    );
                  })}
                </div>

                {/* Solo / Mute Toggles */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleLayerSolo(layer.id)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase transition-all ${
                      isSolo
                        ? 'bg-[var(--blue)] text-white'
                        : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)]'
                    }`}
                  >
                    Solo
                  </button>

                  <button
                    onClick={() => toggleLayerMute(layer.id)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase transition-all ${
                      isMuted
                        ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                        : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)]'
                    }`}
                  >
                    {isMuted ? 'Muted' : 'Mute'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty Slots For Remaining Layers */}
        {!isCompleted &&
          Array.from({ length: openSlotsCount }).map((_, i) => (
            <div
              key={`empty-${i}`}
              onClick={onAddLayerClick}
              className="p-4 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface)]/50 hover:border-[var(--accent)] hover:bg-[var(--surface-2)] transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg border border-dashed border-[var(--muted)] text-[var(--muted)] flex items-center justify-center font-mono text-xs">
                  {track.layers.length + i + 1}
                </div>
                <div className="text-xs text-[var(--muted)] group-hover:text-[var(--text)]">
                  Layer {track.layers.length + i + 1}: Open for collaborator • 48-Hour Turn
                </div>
              </div>

              <div className="text-xs text-[var(--accent)] font-semibold flex items-center gap-1 opacity-80 group-hover:opacity-100">
                <Plus className="w-3.5 h-3.5" /> Claim Turn & Add Layer
              </div>
            </div>
          ))}
      </div>

      {/* COMPLETED CELEBRATION CREDITS BANNER */}
      {isCompleted && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#B18A50]/10 via-[var(--surface-2)] to-[#713D48]/15 border border-[var(--accent)]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                Collective Credits Released
              </div>
              <div className="text-sm text-[var(--text)]">
                Master produced collaboratively by{' '}
                <span className="font-semibold">{track.credits?.join(', ') || track.creatorName}</span>
              </div>
            </div>
          </div>

          <Link
            to="/radio"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 transition-all shrink-0"
          >
            Stream on SWAR Radio
          </Link>
        </div>
      )}
    </div>
  );
};
export default RelayTracksPage;