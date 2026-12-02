import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Sparkles, UserPlus, Music, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { MusicianProfile } from '../../../../shared/types';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const POPULAR_CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Kolkata', 'Pune', 'Chennai', 'Jaipur', 'Hyderabad'];

export const NearYouSection: React.FC<{ defaultCity?: string; className?: string }> = ({
  defaultCity,
  className = ''
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedCity, setSelectedCity] = useState<string>(
    defaultCity || user?.city || 'Mumbai'
  );
  const [musicians, setMusicians] = useState<MusicianProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    api.engagementGetNearYou(selectedCity).then((res) => {
      if (isMounted) {
        setMusicians(res.data);
        setLoading(false);
      }
    }).catch(() => {
      if (isMounted) setLoading(false);
    });
    return () => { isMounted = false; };
  }, [selectedCity]);

  return (
    <div className={`bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 ${className}`}>
      {/* Header & City Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-medium bg-[var(--blue)]/10 text-[var(--ice)] border border-[var(--blue)]/30">
              <MapPin className="w-3.5 h-3.5" /> Local Acoustic Scene
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--text)] tracking-tight">
            Musicians Near You in {selectedCity}
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Connect and collaborate with verified artists based in your physical vicinity.
          </p>
        </div>

        {/* City Filter Pills */}
        <div className="flex flex-wrap gap-1.5 sm:max-w-md">
          {POPULAR_CITIES.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCity(c)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
                selectedCity.toLowerCase() === c.toLowerCase()
                  ? 'bg-[var(--accent)] text-black border-[var(--accent)] font-semibold shadow-xs'
                  : 'bg-[var(--bg-2)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Nearby Musicians */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[var(--muted)] animate-pulse">
          Searching for nearby artists in {selectedCity}...
        </div>
      ) : musicians.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--muted)] bg-[var(--bg-2)] rounded-2xl border border-[var(--border)]">
          No musicians currently registered in {selectedCity}. Be the pioneer from your city or browse all artists on Discover!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {musicians.map((m) => (
            <div
              key={m.id}
              className="bg-[var(--bg-2)] border border-[var(--border)] hover:border-[var(--accent)]/50 rounded-2xl p-4 transition-all group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-[var(--border)]">
                  {m.avatarUrl ? (
                    <img src={m.avatarUrl} alt={m.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-sm text-amber-400 bg-slate-900">
                      {m.fullName?.slice(0, 2).toUpperCase() || 'SW'}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/explore/${m.username}`}
                    className="font-semibold text-sm text-[var(--text)] hover:text-[var(--accent)] truncate block transition-colors"
                  >
                    {m.fullName}
                  </Link>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {m.primaryProfession || 'Musician'} • {m.city}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {(m.genres || []).slice(0, 2).map((g) => (
                      <span
                        key={g}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
                <span className="text-[11px] text-[var(--muted)]">
                  {m.yearsOfExperience ? `${m.yearsOfExperience} yrs exp` : 'Active'}
                </span>

                <button
                  onClick={() => navigate(`/explore/${m.username}?action=collab`)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[var(--accent)]" /> Collab
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default NearYouSection;