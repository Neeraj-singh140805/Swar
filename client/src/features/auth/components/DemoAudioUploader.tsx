import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileAudio,
  Music2,
  Trash2,
  Upload
} from 'lucide-react';
import { MusicianProfile, PortfolioItem } from '../../../../../shared/types';
import { api } from '../../../lib/api';

interface DemoAudioUploaderProps {
  initialGenre?: string;
  existingTrack?: PortfolioItem | null;
  submitLabel?: string;
  skipLabel?: string;
  onUploaded: (updatedProfile?: MusicianProfile) => void;
  onSkip: () => void;
  onBack?: () => void;
}

const formatDurationSec = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:30';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const DemoAudioUploader: React.FC<DemoAudioUploaderProps> = ({
  initialGenre = 'Indie',
  existingTrack,
  submitLabel = 'Upload Demo & Continue',
  skipLabel = 'Skip for now',
  onUploaded,
  onSkip,
  onBack
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [durationStr, setDurationStr] = useState<string>('00:30');
  const [title, setTitle] = useState<string>('');
  const [genre, setGenre] = useState<string>(initialGenre || 'Indie');
  const [isDragging, setIsDragging] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleAudioFile = (file: File) => {
    setError(null);

    const lowerName = file.name.toLowerCase();
    const hasAudioExt = /\.(mp3|wav|m4a|ogg|flac|aac|webm)$/i.test(lowerName);
    if (!file.type.startsWith('audio/') && !hasAudioExt) {
      setError('Please select a valid audio file (.mp3, .wav, .m4a, .ogg, .flac).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('Demo audio file must be under 15 MB.');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim());
    }

    // Extract actual duration from audio metadata
    const probe = new Audio(objectUrl);
    probe.addEventListener('loadedmetadata', () => {
      setDurationStr(formatDurationSec(probe.duration));
    });

    setReadingFile(true);
    const reader = new FileReader();
    reader.onload = () => {
      setAudioBase64(reader.result as string);
      setReadingFile(false);
    };
    reader.onerror = () => {
      setError('Could not read the selected audio file. Please try another file.');
      setReadingFile(false);
    };
    reader.readAsDataURL(file);
  };

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setAudioBase64(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleAudioFile(file);
  };

  const handleUploadAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // If user already has an existing track and didn't choose a new file, continue cleanly
    if (!selectedFile && existingTrack) {
      onSkip();
      return;
    }

    if (!audioBase64 || !selectedFile) {
      setError('Please choose an audio file first, or click Skip to continue.');
      return;
    }

    setUploading(true);
    try {
      const res = await api.uploadDemoAudio({
        title: title.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''),
        genre: genre.trim() || initialGenre || 'Indie',
        duration: durationStr,
        audioBase64,
        fileName: selectedFile.name
      });
      onUploaded(res.profile);
    } catch (err: any) {
      setError(err.message || 'Failed to upload demo audio file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleUploadAndContinue} className="space-y-4">
      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle size={15} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {existingTrack && !selectedFile && (
        <div className="p-3.5 rounded-xl bg-swar-surface/80 border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-swar-text truncate">
                  Current demo: {existingTrack.title}
                </p>
                <p className="text-[11px] text-swar-muted">
                  {existingTrack.genre || 'Music'} {existingTrack.duration ? `· ${existingTrack.duration}` : ''}
                </p>
              </div>
            </div>
          </div>
          {existingTrack.url && (
            <audio
              controls
              src={existingTrack.url}
              className="w-full h-8 accent-[var(--accent)]"
            />
          )}
        </div>
      )}

      {/* Dropzone / Picker */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-swar-marigold bg-swar-marigold/10'
            : selectedFile
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-swar-border bg-swar-surface hover:border-swar-marigold/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.webm"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleAudioFile(file);
          }}
        />

        {selectedFile ? (
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
              <FileAudio size={20} />
            </div>
            <p className="text-xs font-semibold text-swar-text truncate px-2">
              {selectedFile.name}
            </p>
            <p className="text-[11px] text-swar-muted">
              {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · {durationStr}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearSelection();
              }}
              className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Choose another file</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-full bg-swar-surface-2 text-swar-marigold flex items-center justify-center mx-auto border border-swar-border">
              <Upload size={18} />
            </div>
            <p className="text-xs font-semibold text-swar-text">
              {existingTrack ? 'Upload a new demo audio file (optional)' : 'Drop your demo audio file here, or click to browse'}
            </p>
            <p className="text-[11px] text-swar-muted">
              MP3, WAV, M4A, OGG, or FLAC up to 15 MB
            </p>
          </div>
        )}
      </div>

      {previewUrl && (
        <div className="p-3 rounded-xl bg-swar-surface border border-swar-border space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-swar-muted">
            <Music2 size={13} className="text-swar-marigold" />
            <span>Preview before uploading</span>
          </div>
          <audio controls src={previewUrl} className="w-full h-9" />
        </div>
      )}

      {selectedFile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-sans font-medium text-swar-muted mb-1">
              Demo Track Title
            </label>
            <input
              type="text"
              placeholder="e.g. Raag Yaman Vocal Sketch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-marigold transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-sans font-medium text-swar-muted mb-1">
              Genre / Style
            </label>
            <input
              type="text"
              placeholder="e.g. Sufi, Hindustani, Indie"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full px-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-marigold transition-colors"
            />
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="text-xs text-swar-muted hover:text-swar-text inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            disabled={uploading}
            className="text-xs font-medium text-swar-muted hover:text-swar-text transition-colors cursor-pointer"
          >
            {skipLabel}
          </button>
        </div>

        <button
          type="submit"
          disabled={uploading || readingFile || (!selectedFile && !existingTrack)}
          className="px-5 py-2.5 rounded-xl bg-swar-accent text-slate-950 font-bold text-xs hover:bg-swar-accent-hover transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <span>
            {readingFile
              ? 'Reading audio...'
              : uploading
                ? 'Uploading demo...'
                : selectedFile
                  ? submitLabel
                  : 'Continue to SWAR'}
          </span>
          <ArrowRight size={14} />
        </button>
      </div>
    </form>
  );
};
