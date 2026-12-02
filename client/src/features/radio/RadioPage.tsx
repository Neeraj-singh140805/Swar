import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Radio as RadioIcon, 
  Music, 
  Disc, 
  ListMusic, 
  Sparkles,
  ExternalLink,
  Layers,
  Heart,
  Share2
} from 'lucide-react';
import { useRadio } from './RadioContext';
import { RadioTrack } from '../../../../shared/types';

export const RadioPage: React.FC = () => {
  const {
    playlist,
    currentIndex,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    visualizerBars,
    togglePlay,
    nextTrack,
    prevTrack,
    playTrack,
    seek,
    setVolume,
    toggleMute
  } = useRadio();

  const [genreFilter, setGenreFilter] = useState<string>('ALL');
  const [copiedLink, setCopiedLink] = useState(false);

  // Extract unique genres for filtering
  const genres = ['ALL', ...Array.from(new Set(playlist.map((t) => t.genre).filter(Boolean)))];

  const filteredPlaylist = genreFilter === 'ALL'
    ? playlist
    : playlist.filter((t) => t.genre.toLowerCase() === genreFilter.toLowerCase());

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 selection:bg-[var(--accent)] selection:text-black">
      {/* Radio Header */}
      <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg-2)] to-transparent pt-12 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30">
                <RadioIcon className="w-3.5 h-3.5 animate-pulse" /> Live Community Broadcast
              </span>
              <span className="text-xs text-[var(--muted)]">24/7 Continuous Music Stream</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--text)]">
              Collective Radio
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--muted)] max-w-xl">
              A continuous, uninterrupted sonic journey through verified member productions, stage competition winners, and finished relay collectives.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              {copiedLink ? 'Link Copied!' : 'Share Radio'}
            </button>
            <div className="px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--muted)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{playlist.length} Tracks in Rotation</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {playlist.length === 0 ? (
          <div className="py-20 text-center bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 max-w-lg mx-auto space-y-5 shadow-lg">
            <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center mx-auto">
              <RadioIcon className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="font-serif text-2xl font-medium text-[var(--text)]">Radio is waiting for member tracks</h3>
              <p className="text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                SWAR Radio broadcasts only original member releases, completed relay master tracks, and stage winners. Collaborate or start a chain to enter the rotation!
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <Link
                to="/stage/relay"
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-[var(--accent)] text-black hover:bg-[var(--accent-hover)] transition-all shadow-md"
              >
                Start a Relay Track
              </Link>
              <Link
                to="/studio"
                className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all"
              >
                Open Studio
              </Link>
            </div>
          </div>
        ) : (
          <>
        {/* HERO SHOWCASE: Vinyl Turntable & Now Playing Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden">
          
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--blue)]/10 rounded-full blur-3xl pointer-events-none" />

          {/* LEFT: Vinyl Record Turntable Animation (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
              {/* Outer Turntable Platter Base */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-zinc-950 via-[#0a1226] to-zinc-900 border-4 border-amber-500/20 shadow-2xl flex items-center justify-center" />

              {/* Spinning Vinyl Disc */}
              <motion.div
                animate={{ rotate: isPlaying ? 360 : 0 }}
                transition={{ repeat: Infinity, duration: 6, ease: 'linear' }}
                className="w-[92%] h-[92%] rounded-full bg-[#171614] border border-swar-brass/40 relative flex items-center justify-center shadow-inner"
                style={{
                  backgroundImage: 'radial-gradient(circle, #171614 35%, #292723 65%, #171614 100%)'
                }}
              >
                {/* Vinyl Grooves concentric rings */}
                <div className="absolute inset-4 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-8 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-14 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-20 rounded-full border border-white/5 pointer-events-none" />

                {/* Center Spindle Label */}
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-600 via-yellow-500 to-amber-700 p-1 flex items-center justify-center shadow-md">
                  <div className="w-full h-full rounded-full bg-black/90 flex flex-col items-center justify-center text-center p-2">
                    <Disc className="w-5 h-5 text-[var(--accent)]" />
                    <span className="font-serif text-[9px] uppercase tracking-wider text-amber-300 font-bold mt-0.5 truncate max-w-[70px]">
                      SWAR
                    </span>
                    <span className="text-[7px] text-[var(--muted)] truncate max-w-[65px]">
                      {currentTrack?.genre || 'Collective'}
                    </span>
                  </div>
                </div>

                {/* Center Spindle Hole */}
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-800 border-2 border-zinc-900 absolute" />
              </motion.div>
            </div>

            {/* Equalizer Waveform Bars Below Turntable */}
            <div className="flex items-end justify-center gap-1.5 h-10 w-64 mt-6">
              {visualizerBars.map((height, i) => (
                <motion.div
                  key={i}
                  animate={{ height: `${height}%` }}
                  transition={{ duration: 0.1 }}
                  className="w-2 rounded-t-full bg-gradient-to-t from-[var(--blue)] to-[var(--accent)]"
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Now Playing Metadata & Controls (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              {/* Badge & Source */}
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--surface-2)] text-[var(--accent)] border border-[var(--border)]">
                  {currentTrack?.genre || 'Indian Classical'}
                </span>

                {currentTrack?.source === 'RELAY' && (
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-swar-burgundy/20 text-swar-brass border border-swar-burgundy/40 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Relay Collective
                  </span>
                )}
                {currentTrack?.source === 'STAGE_WINNER' && (
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Stage Winner
                  </span>
                )}
                {currentTrack?.source === 'COMMUNITY' && (
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--blue)]/10 text-[var(--ice)] border border-[var(--blue)]/20">
                    Community Original
                  </span>
                )}
              </div>

              {/* Title & Artist */}
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-[var(--text)] tracking-tight">
                {currentTrack?.title || 'Waiting for broadcast...'}
              </h2>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm text-[var(--muted)]">By</span>
                {currentTrack?.artistUsername ? (
                  <Link
                    to={`/explore/${currentTrack.artistUsername}`}
                    className="text-sm sm:text-base font-semibold text-[var(--text)] hover:text-[var(--accent)] flex items-center gap-1 transition-colors"
                  >
                    {currentTrack.artistName}
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </Link>
                ) : (
                  <span className="text-sm sm:text-base font-semibold text-[var(--text)]">
                    {currentTrack?.artistName || 'SWAR Artists'}
                  </span>
                )}
              </div>
            </div>

            {/* Scrubber Timeline */}
            <div className="space-y-1.5">
              <input
                type="range"
                min="0"
                max={duration || 180}
                value={currentTime}
                onChange={(e) => seek(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
              <div className="flex justify-between text-xs font-mono text-[var(--muted)]">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Playback Controls & Volume */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-2">
              <div className="flex items-center gap-4">
                {/* Prev */}
                <button
                  onClick={prevTrack}
                  className="p-3 rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all"
                  title="Previous Track"
                >
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>

                {/* Big Play / Pause Marigold Button */}
                <button
                  onClick={togglePlay}
                  className="w-16 h-16 rounded-full bg-[var(--accent)] text-black hover:opacity-90 flex items-center justify-center shadow-lg shadow-[var(--accent)]/30 transition-transform active:scale-95"
                  title={isPlaying ? 'Pause Radio' : 'Play Radio'}
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-1" />
                  )}
                </button>

                {/* Next */}
                <button
                  onClick={nextTrack}
                  className="p-3 rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all"
                  title="Next Track"
                >
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-3 w-full sm:w-44">
                <button
                  onClick={toggleMute}
                  className="text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-red-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[var(--text)]" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* BROADCAST QUEUE & PLAYLIST SECTION */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 flex items-center justify-center text-[var(--accent)]">
                <ListMusic className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-[var(--text)]">Broadcast Queue</h3>
                <p className="text-xs text-[var(--muted)]">Curated rotation of real artist releases</p>
              </div>
            </div>

            {/* Genre Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {genres.map((g) => (
                <button
                  key={g}
                  onClick={() => setGenreFilter(g)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
                    genreFilter === g
                      ? 'bg-[var(--accent)] text-black border-[var(--accent)] font-semibold'
                      : 'bg-[var(--bg-2)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Track List */}
          {filteredPlaylist.length === 0 ? (
            <div className="text-center py-12 text-[var(--muted)] text-sm">
              No tracks found matching the selected genre.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filteredPlaylist.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track)}
                    className={`flex items-center justify-between py-3.5 px-3 rounded-xl cursor-pointer transition-all ${
                      isCurrent
                        ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-medium'
                        : 'hover:bg-[var(--surface-2)] text-[var(--text)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-8 flex items-center justify-center text-xs font-mono text-[var(--muted)]">
                        {isCurrent && isPlaying ? (
                          <div className="flex items-end gap-0.5 h-3">
                            <span className="w-1 h-full bg-[var(--accent)] animate-bounce" />
                            <span className="w-1 h-2/3 bg-[var(--accent)] animate-bounce delay-75" />
                            <span className="w-1 h-1/2 bg-[var(--accent)] animate-bounce delay-150" />
                          </div>
                        ) : (
                          <span>{(idx + 1).toString().padStart(2, '0')}</span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate flex items-center gap-2">
                          <span className={isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text)]'}>
                            {track.title}
                          </span>
                          {track.source === 'RELAY' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-swar-burgundy/25 text-swar-brass font-mono">
                              RELAY
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--muted)] truncate">
                          {track.artistName} • {track.genre}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono text-[var(--muted)] shrink-0">
                      <span>{track.duration}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCurrent) togglePlay();
                          else playTrack(track);
                        }}
                        className={`p-2 rounded-full border transition-all ${
                          isCurrent
                            ? 'bg-[var(--accent)] text-black border-[var(--accent)]'
                            : 'border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)]'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
          </>
        )}
      </div>
    </div>
  );
};
export default RadioPage;