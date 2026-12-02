import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, ExternalLink, Send, MapPin, Music } from 'lucide-react';
import { MatchedArtistCard } from '../types';

interface SetuArtistCardProps {
  artist: MatchedArtistCard;
  onDraftProposal: (username: string) => void;
}

export const SetuArtistCard: React.FC<SetuArtistCardProps> = ({ artist, onDraftProposal }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!artist.audioPreview) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(artist.audioPreview);
      audioRef.current.onended = () => setIsPlaying(false);
      audioRef.current.onerror = () => setIsPlaying(false);
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  return (
    <div className="bg-[#292723] border border-[#F0EADF]/12 rounded-xl p-3.5 text-[#F0EADF] hover:border-[#B18A50]/50 transition-colors">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative shrink-0">
          <img
            src={artist.avatarUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120'}
            alt={artist.fullName}
            className="w-11 h-11 rounded-full object-cover border border-[#F0EADF]/14"
          />
          {artist.audioPreview && (
            <button
              onClick={togglePlay}
              className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center transition-transform ${
                isPlaying ? 'bg-[#713D48] text-[#F0EADF] scale-110' : 'bg-[#B18A50] text-[#171614] hover:scale-105'
              }`}
              title={isPlaying ? 'Pause audio demo' : 'Play audio demo'}
            >
              {isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 ml-0.5" />}
            </button>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <Link
              to={`/explore/${artist.username}`}
              className="font-serif font-bold text-sm text-[#F0EADF] hover:text-[#B18A50] truncate hover:underline"
            >
              {artist.fullName}
            </Link>
            <span className="text-[11px] font-mono text-[#8C8981] shrink-0">
              @{artist.username}
            </span>
          </div>

          <div className="text-xs text-[#B18A50] font-medium mt-0.5 flex items-center gap-1.5">
            <span>{artist.primaryProfession}</span>
            {artist.city && (
              <span className="text-[#8C8981] text-[11px] flex items-center gap-0.5">
                • <MapPin className="w-2.5 h-2.5 inline" /> {artist.city}
              </span>
            )}
          </div>

          {/* Genres */}
          {artist.genres && artist.genres.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {artist.genres.slice(0, 3).map((g, idx) => (
                <span
                  key={idx}
                  className="px-1.5 py-0.5 bg-[#171614] text-[#F0EADF]/80 rounded text-[10px] border border-[#F0EADF]/10"
                >
                  {g}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-3 pt-2.5 border-t border-[#F0EADF]/10 flex items-center justify-between gap-2">
        <Link
          to={`/explore/${artist.username}`}
          className="text-xs text-[#8C8981] hover:text-[#F0EADF] inline-flex items-center gap-1 transition-colors"
        >
          <span>View Profile</span>
          <ExternalLink className="w-3 h-3" />
        </Link>

        <button
          onClick={() => onDraftProposal(artist.username)}
          className="px-3 py-1.5 bg-[#F0EADF] hover:bg-[#E2DACB] text-[#171614] rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Send className="w-3 h-3" />
          <span>Draft Proposal</span>
        </button>
      </div>
    </div>
  );
};
