import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  SlidersHorizontal, 
  X, 
  Sparkles, 
  RotateCcw, 
  Music2, 
  Globe, 
  Languages,
  MapPin, 
  Heart,
  ChevronLeft,
  ChevronRight,
  Briefcase
} from 'lucide-react';
import { MusicianProfile } from '../../../../shared/types';
import { ArtistCard } from '../../components/cards/ArtistCard';
import { NearYouSection } from '../../components/engagement/NearYouSection';
import { ActivityFeed } from '../../components/engagement/ActivityFeed';
import { OpportunitiesBoard } from './OpportunitiesBoard';
import { api } from '../../lib/api';

const PROFESSIONS = [
  'ALL',
  'Singer & Vocalist',
  'Lyricist',
  'Songwriter',
  'Guitarist',
  'Music Producer',
  'Composer',
  'Drummer & Percussionist',
  'Pianist & Keyboardist',
  'Violinist',
  'Beat Maker',
  'Mixing & Mastering Engineer',
  'Bassist'
];

const GENRES = [
  'ALL',
  'Indie',
  'Hindustani',
  'Carnatic',
  'Sufi',
  'Bollywood',
  'Folk',
  'Electronic',
  'Hip-Hop',
  'Classical',
  'Rock',
  'Pop',
  'Jazz',
  'Ambient',
  'R&B'
];

const EXPERIENCES = ['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL', 'MASTER'];

const AVAILABILITY_OPTIONS = [
  { value: 'ALL', label: 'All Availability' },
  { value: 'AVAILABLE', label: 'Available Now' },
  { value: 'OPEN_TO_COLLAB', label: 'Open to Collab' },
  { value: 'WEEKENDS_ONLY', label: 'Weekend Sessions' },
  { value: 'CURRENTLY_BUSY', label: 'Currently Busy' },
  { value: 'BUSY', label: 'In the Studio / Busy' }
];

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Most Relevant' },
  { value: 'activity', label: 'Recently Active' },
  { value: 'followers', label: 'Most Followed' },
  { value: 'experience', label: 'Years of Experience' }
];

const ITEMS_PER_PAGE = 9;

export const DiscoverPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [profession, setProfession] = useState(searchParams.get('profession') || 'ALL');
  const [genre, setGenre] = useState(searchParams.get('genre') || 'ALL');
  const [experience, setExperience] = useState(searchParams.get('experience') || 'ALL');
  const [location, setLocation] = useState(searchParams.get('location') || 'ALL');
  const [language, setLanguage] = useState(searchParams.get('language') || 'ALL');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'ALL');
  const [remoteOnly, setRemoteOnly] = useState(searchParams.get('remote') === 'true');
  const [sortBy, setSortBy] = useState<'relevance' | 'activity' | 'followers' | 'experience'>('relevance');
  const [showFavouritesOnly, setShowFavouritesOnly] = useState(searchParams.get('favourites') === 'true');

  const [currentPage, setCurrentPage] = useState(1);
  const [filterOptions, setFilterOptions] = useState<{ locations: string[]; languages: string[] }>({
    locations: [],
    languages: []
  });

  const [profiles, setProfiles] = useState<MusicianProfile[]>([]);
  const [featuredSuggestions, setFeaturedSuggestions] = useState<MusicianProfile[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const activeTab = searchParams.get('tab') === 'opportunities' ? 'opportunities' : 'artists';

  // Sync state with search params changes from navigation (e.g. clicking Favourites link in header)
  useEffect(() => {
    const fav = searchParams.get('favourites') === 'true';
    const prof = searchParams.get('profession') || 'ALL';
    const gen = searchParams.get('genre') || 'ALL';
    const q = searchParams.get('q') || '';
    setShowFavouritesOnly(fav);
    setProfession(prof);
    setGenre(gen);
    setQuery(q);
    setDebouncedQuery(q);
  }, [searchParams]);

  // Load available dynamic filter options (Locations & Languages) on mount
  useEffect(() => {
    api.getFilterOptions().then(opts => {
      setFilterOptions(opts);
    }).catch(err => console.error('Failed to load filter options', err));
  }, []);

  // Debounce search query input (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [query]);

  const fetchMusicians = async () => {
    setLoading(true);
    try {
      if (showFavouritesOnly) {
        const favs = await api.getFavourites();
        setProfiles(favs);
        setTotalCount(favs.length);
        if (favs.length === 0) {
          api.getMusicians().then((res) => {
            setFeaturedSuggestions((res.profiles || []).slice(0, 3));
          }).catch(() => {});
        }
      } else {
        const res = await api.getMusicians({
          query: debouncedQuery.trim() || undefined,
          profession: profession !== 'ALL' ? profession : undefined,
          genre: genre !== 'ALL' ? genre : undefined,
          experience: experience !== 'ALL' ? experience : undefined,
          location: location !== 'ALL' ? location : undefined,
          language: language !== 'ALL' ? language : undefined,
          availability: availability !== 'ALL' ? availability : undefined,
          remoteOnly,
          sortBy
        });
        setProfiles(res.profiles);
        setTotalCount(res.total);
      }
    } catch (err: any) {
      console.error('Failed to load musicians', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMusicians();
  }, [debouncedQuery, profession, genre, experience, location, language, availability, remoteOnly, sortBy, showFavouritesOnly]);

  const clearAllFilters = () => {
    setQuery('');
    setDebouncedQuery('');
    setProfession('ALL');
    setGenre('ALL');
    setExperience('ALL');
    setLocation('ALL');
    setLanguage('ALL');
    setAvailability('ALL');
    setRemoteOnly(false);
    setShowFavouritesOnly(false);
    setSortBy('relevance');
    setCurrentPage(1);
    setSearchParams({});
  };

  const hasActiveFilters = 
    query !== '' || 
    profession !== 'ALL' || 
    genre !== 'ALL' || 
    experience !== 'ALL' || 
    location !== 'ALL' ||
    language !== 'ALL' || 
    availability !== 'ALL' || 
    remoteOnly || 
    showFavouritesOnly;

  // Authentic statistics calculated from actual loaded dataset
  const availableCount = profiles.filter(p => p.availability === 'AVAILABLE').length;
  const verifiedCount = profiles.filter(p => p.isVerified).length;

  // Pagination calculation
  const totalPages = Math.ceil(profiles.length / ITEMS_PER_PAGE) || 1;
  const paginatedProfiles = profiles.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-swar-bg pb-20 text-swar-text transition-colors duration-300">
      {/* Editorial Header Banner */}
      <section className="bg-swar-bg-2 border-b border-swar-border py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-swar-surface border border-swar-border text-swar-brass text-xs font-mono font-medium">
                <Sparkles size={13} className="text-swar-brass" />
                <span>Ecosystem Discovery &middot; Creative Collective</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-swar-text tracking-tight">
                Find Your Sound. Assemble Your Collective.
              </h1>
              <p className="text-sm sm:text-base text-swar-muted max-w-2xl leading-relaxed font-sans">
                Connect directly with independent vocalists, lyricists, producers, and instrumentalists. Listen to verified studio stems, explore artistic statements, and launch collaborative releases.
              </p>
            </div>

            {/* Dynamic, Authentic Statistics Counter */}
            <div className="flex items-center gap-4 bg-swar-card p-3.5 rounded-xl border border-swar-border shadow-studio-sm flex-shrink-0">
              <div className="px-3 border-r border-swar-border">
                <div className="text-xl font-serif font-bold text-swar-text">{profiles.length}</div>
                <div className="text-[11px] font-sans text-swar-muted">Showing</div>
              </div>
              <div className="px-3 border-r border-swar-border">
                <div className="text-xl font-serif font-bold text-swar-brass">{availableCount}</div>
                <div className="text-[11px] font-sans text-swar-muted">Available Now</div>
              </div>
              <div className="px-2">
                <div className="text-xl font-serif font-bold text-swar-text">{verifiedCount}</div>
                <div className="text-[11px] font-sans text-swar-muted">Masters</div>
              </div>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="mt-8 flex items-center gap-2 border-b border-swar-border pb-3">
            <button
              type="button"
              onClick={() => {
                searchParams.delete('tab');
                setSearchParams(searchParams);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-sans font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'artists'
                  ? 'btn-primary'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text border border-swar-border'
              }`}
            >
              <Music2 size={14} />
              <span>Musicians Directory</span>
            </button>

            <button
              type="button"
              onClick={() => {
                searchParams.set('tab', 'opportunities');
                setSearchParams(searchParams);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-sans font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'opportunities'
                  ? 'btn-primary'
                  : 'bg-swar-surface text-swar-muted hover:text-swar-text border border-swar-border'
              }`}
            >
              <Briefcase size={14} />
              <span>Opportunities Board</span>
            </button>
          </div>

          {activeTab === 'artists' && (
            <>
              {/* Search Input Bar with Instant Debounce */}
              <div className="mt-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-swar-muted" />
                  <input
                    type="text"
                    placeholder="Search by artist name, skill, instrument, city or keyword (e.g. Sufi, Alaap, Prophet, DADGAD)..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full pl-11 pr-10 py-3.5 bg-swar-surface border border-swar-border rounded-xl text-sm text-swar-text placeholder-swar-muted focus:outline-none focus:border-swar-brass transition-all"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => { setQuery(''); setDebouncedQuery(''); }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-swar-muted hover:text-swar-text cursor-pointer"
                      title="Clear search"
                      aria-label="Clear search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(!filterDrawerOpen)}
                  className={`px-5 py-3.5 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    filterDrawerOpen || hasActiveFilters
                      ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy font-bold'
                      : 'bg-swar-surface text-swar-text border-swar-border hover:border-swar-brass/50'
                  }`}
                >
                  <SlidersHorizontal size={16} />
                  <span>Filters {hasActiveFilters && `(Active)`}</span>
                  {hasActiveFilters && (
                    <span className="w-2 h-2 rounded-full bg-swar-brass" />
                  )}
                </button>
              </div>

              {/* Quick Profession Pill Carousel */}
              <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {PROFESSIONS.map((prof) => (
                  <button
                    key={prof}
                    onClick={() => {
                      setProfession(prof);
                      setShowFavouritesOnly(false);
                      setCurrentPage(1);
                    }}
                    className={`px-4 py-1.5 rounded-full text-xs font-sans font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      profession === prof && !showFavouritesOnly
                        ? 'bg-swar-burgundy text-[#F0EADF] font-bold border border-swar-burgundy'
                        : 'bg-swar-surface text-swar-muted border border-swar-border hover:border-swar-brass/50 hover:text-swar-text'
                    }`}
                  >
                    {prof === 'ALL' ? 'All Professions' : prof}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === 'opportunities' ? (
          <OpportunitiesBoard />
        ) : (
          <>
        {/* Expanded Multi-Facet Filters Drawer */}
        <AnimatePresence>
          {filterDrawerOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="overflow-hidden mb-8"
            >
              <div className="p-6 bg-swar-card border border-swar-border rounded-2xl shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-swar-border mb-5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-swar-blue" />
                <h3 className="font-serif font-bold text-base text-swar-text">Multi-Facet Filters</h3>
              </div>
              <button
                onClick={clearAllFilters}
                className="text-xs font-semibold text-swar-marigold hover:underline flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset All Filters</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {/* Genre Filter */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Music Genre
                </label>
                <select
                  value={genre}
                  onChange={(e) => { setGenre(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>{g === 'ALL' ? 'All Genres' : g}</option>
                  ))}
                </select>
              </div>

              {/* Experience Level */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Experience Level
                </label>
                <select
                  value={experience}
                  onChange={(e) => { setExperience(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                >
                  {EXPERIENCES.map((exp) => (
                    <option key={exp} value={exp}>{exp === 'ALL' ? 'All Levels' : exp}</option>
                  ))}
                </select>
              </div>

              {/* Location Filter */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5 flex items-center gap-1">
                  <MapPin size={12} className="text-swar-marigold" />
                  <span>Location</span>
                </label>
                <select
                  value={location}
                  onChange={(e) => { setLocation(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                >
                  <option value="ALL">All Locations</option>
                  {filterOptions.locations.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              {/* Language Filter */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5 flex items-center gap-1">
                  <Languages size={12} className="text-swar-blue" />
                  <span>Language</span>
                </label>
                <select
                  value={language}
                  onChange={(e) => { setLanguage(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                >
                  <option value="ALL">All Languages</option>
                  {filterOptions.languages.map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>

              {/* Availability */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Availability
                </label>
                <select
                  value={availability}
                  onChange={(e) => { setAvailability(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                >
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              {/* Remote Toggle */}
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Collaboration Mode
                </label>
                <button
                  type="button"
                  onClick={() => { setRemoteOnly(!remoteOnly); setCurrentPage(1); }}
                  className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    remoteOnly 
                      ? 'bg-swar-blue text-white border-swar-blue font-semibold'
                      : 'bg-swar-surface text-swar-text border-swar-border hover:bg-swar-card'
                  }`}
                >
                  <span>Remote Only</span>
                  <Globe size={13} />
                </button>
              </div>
            </div>
          </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toolbar: Filter tags, Sorting */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-swar-border mb-6">
          {/* Active Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-sans text-swar-muted">
              Showing <strong>{profiles.length > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}–{Math.min(currentPage * ITEMS_PER_PAGE, profiles.length)}</strong> of <strong>{profiles.length}</strong> {profiles.length === 1 ? 'musician' : 'musicians'}
            </span>

            {profession !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-blue/15 text-swar-blue text-xs rounded-full font-medium">
                {profession}
                <button onClick={() => { setProfession('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {genre !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-accent/15 text-swar-accent text-xs rounded-full font-medium">
                Genre: {genre}
                <button onClick={() => { setGenre('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {location !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-surface-2 text-swar-text border border-swar-border text-xs rounded-full font-medium">
                Location: {location}
                <button onClick={() => { setLocation('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {language !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-burgundy/20 text-swar-text border border-swar-burgundy/40 text-xs rounded-full font-medium">
                Language: {language}
                <button onClick={() => { setLanguage('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {experience !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-surface-2 text-swar-text border border-swar-border text-xs rounded-full font-medium">
                Level: {experience}
                <button onClick={() => { setExperience('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {availability !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs rounded-full font-medium">
                Status: {availability}
                <button onClick={() => { setAvailability('ALL'); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {remoteOnly && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-swar-blue/15 text-swar-blue text-xs rounded-full font-medium">
                Remote Only
                <button onClick={() => { setRemoteOnly(false); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {showFavouritesOnly && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-600 border border-rose-200 text-xs rounded-full font-medium">
                <Heart size={12} fill="currentColor" />
                Saved Favourites
                <button onClick={() => { setShowFavouritesOnly(false); setSearchParams({}); setCurrentPage(1); }}><X size={12} /></button>
              </span>
            )}

            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-swar-orange hover:text-swar-orange-light font-semibold underline ml-2"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Sorting Control */}
          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-swar-muted font-sans hidden sm:inline">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as any); setCurrentPage(1); }}
                className="px-3 py-1.5 bg-swar-card border border-swar-border rounded-lg text-xs font-semibold text-swar-text focus:outline-none focus:border-swar-marigold"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Profiles Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div 
                key={n} 
                className="bg-swar-card rounded-2xl border border-swar-border overflow-hidden h-[450px] flex flex-col justify-between shadow-xs animate-pulse"
              >
                <div>
                  {/* Banner Skeleton */}
                  <div className="h-36 bg-swar-surface relative">
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-swar-border/50" />
                    <div className="absolute top-3 left-3 w-24 h-6 rounded-full bg-swar-border/50" />
                    <div className="absolute -bottom-7 left-5 w-16 h-16 rounded-full bg-swar-card border-2 border-swar-border shadow-md" />
                  </div>
                  {/* Body Skeleton */}
                  <div className="pt-9 p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1.5 w-2/3">
                        <div className="h-4 bg-swar-surface rounded w-3/4" />
                        <div className="h-3 bg-swar-surface rounded w-1/2" />
                      </div>
                      <div className="h-7 w-16 bg-swar-surface rounded-full" />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <div className="h-5 w-24 bg-swar-surface rounded-md" />
                      <div className="h-5 w-20 bg-swar-surface rounded-md" />
                    </div>
                    <div className="h-3 bg-swar-surface rounded w-full" />
                    <div className="h-3 bg-swar-surface rounded w-4/5" />
                    <div className="flex gap-1.5 pt-2">
                      <div className="h-5 w-14 bg-swar-surface rounded" />
                      <div className="h-5 w-14 bg-swar-surface rounded" />
                      <div className="h-5 w-14 bg-swar-surface rounded" />
                    </div>
                  </div>
                </div>
                {/* Footer Skeleton */}
                <div className="p-5 pt-3 border-t border-swar-border flex items-center justify-between">
                  <div className="h-3 w-20 bg-swar-surface rounded" />
                  <div className="flex gap-2">
                    <div className="h-7 w-16 bg-swar-surface rounded-lg" />
                    <div className="h-7 w-14 bg-swar-surface rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="py-20 text-center bg-swar-card rounded-3xl border border-swar-border p-10 space-y-5 shadow-xs max-w-2xl mx-auto">
            {showFavouritesOnly ? (
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-rose-500/10 border border-rose-500/20" />
                <motion.div
                  animate={{ scale: [1, 1.14, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10"
                >
                  <Heart size={44} fill="#F43F5E" className="text-rose-500 drop-shadow-md" />
                </motion.div>
                <div className="absolute -inset-3 rounded-full border border-rose-200/50 animate-ping opacity-30" />
              </div>
            ) : (
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-swar-marigold/10 border border-swar-marigold/20" />
                <motion.div
                  animate={{ rotate: [0, 8, -8, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10"
                >
                  <Music2 size={42} className="text-swar-marigold drop-shadow-xs" />
                </motion.div>
                <div className="absolute -inset-2.5 rounded-full border border-swar-marigold/30 animate-pulse" />
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-swar-text tracking-tight">
                {showFavouritesOnly 
                  ? 'No Saved Favourites Yet' 
                  : !query && !hasActiveFilters
                  ? 'Be the first musician in your city. Create your profile'
                  : 'No Musicians Match Criteria'}
              </h3>
              <p className="text-sm text-swar-muted max-w-md mx-auto leading-relaxed font-sans">
                {showFavouritesOnly 
                  ? "You haven't saved any artists to your favourites yet. Tap the heart icon on any musician card to curate your go-to collaborators here."
                  : query 
                  ? `No artists found matching "${query}". Try searching for specific vocal traditions (e.g. Sufi, Alaap), instruments (e.g. Sarangi, Prophet), or reset active filters.`
                  : hasActiveFilters
                  ? 'No artists matched the selected combination of genre, experience, and location filters. Try broadening your criteria.'
                  : 'No musicians registered yet in this circle. Join now, showcase your craft, and let creators collaborate with you!'
                }
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-3">
              {hasActiveFilters || query || showFavouritesOnly ? (
                <button
                  onClick={clearAllFilters}
                  className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>{showFavouritesOnly ? 'Explore All Musicians' : 'Reset All Filters'}</span>
                </button>
              ) : (
                <a
                  href="/signup"
                  className="px-6 py-2.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-md cursor-pointer"
                >
                  Create Your Profile
                </a>
              )}
            </div>

            {/* Featured Suggestions Shelf when Favourites is empty */}
            {showFavouritesOnly && featuredSuggestions.length > 0 && (
              <div className="pt-8 border-t border-swar-border text-left space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-serif font-bold text-base text-swar-text">
                      Featured Musicians in the Collective
                    </h4>
                    <p className="text-xs text-swar-muted">
                      Verified artists to add to your favourites
                    </p>
                  </div>
                  <button
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-swar-marigold hover:underline cursor-pointer"
                  >
                    View All Musicians →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {featuredSuggestions.map((artist) => (
                    <ArtistCard
                      key={artist.id}
                      profile={artist}
                      onUpdate={fetchMusicians}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <motion.div 
              layout 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              <AnimatePresence mode="popLayout">
                {paginatedProfiles.map((profile) => (
                  <motion.div
                    key={profile.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                  >
                    <ArtistCard
                      profile={profile}
                      onUpdate={fetchMusicians}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 rounded-lg border border-swar-border bg-swar-card text-xs font-semibold text-swar-text hover:bg-swar-surface disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1 px-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => setCurrentPage(num)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        currentPage === num
                          ? 'bg-swar-marigold text-white shadow-xs'
                          : 'bg-swar-card border border-swar-border text-swar-text hover:bg-swar-surface'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 rounded-lg border border-swar-border bg-swar-card text-xs font-semibold text-swar-text hover:bg-swar-surface disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            {/* Phase 6: Musicians Near You by City */}
            <div className="mt-16">
              <NearYouSection />
            </div>

            {/* Phase 6: Live Activity Feed */}
            <div className="mt-8">
              <ActivityFeed limit={8} />
            </div>
          </>
        )}
        </>
      )}
      </div>
    </div>
  );
};
