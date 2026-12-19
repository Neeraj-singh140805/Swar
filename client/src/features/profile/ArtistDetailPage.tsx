import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  UserPlus, 
  UserCheck, 
  MapPin, 
  Globe, 
  Send, 
  Share2, 
  Flag, 
  Music, 
  Video, 
  Award, 
  Sparkles, 
  CheckCircle,
  CheckCircle2, 
  Radio, 
  Layers, 
  Headphones,
  ExternalLink,
  MessageSquare,
  AlertTriangle,
  FileText,
  Sliders,
  DollarSign,
  Calendar,
  Download,
  Copy,
  Check,
  Camera,
  Upload,
  Compass,
  Plus,
  X,
  Disc,
  Volume2,
  FolderGit2,
  ShieldCheck
} from 'lucide-react';
import { MusicianProfile, PortfolioItem, PublicStem, CollaborationRequest, AvailabilityStatus } from '../../../../shared/types';
import { WaveformPlayer } from '../../components/audio/WaveformPlayer';
import { AudioHookPlayer } from '../../components/audio/AudioHookPlayer';
import { CollabRequestModal } from '../collaborations/CollabRequestModal';
import { BadgePill } from '../stage/components/BadgePill';
import { Trophy } from 'lucide-react';
import { api, tokenStorage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { FindYourSoundModal } from '../../components/modals/FindYourSoundModal';
import { FindYourSaModal } from '../../components/audio/FindYourSaModal';
import { SoundDnaChart } from '../../components/audio/SoundDnaChart';
import { useToast } from '../../components/common/Toast';

function getInitials(name?: string, username?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (username && username.trim()) {
    return username.trim().slice(0, 2).toUpperCase();
  }
  return 'U';
}

type PortfolioTab = 'ALL' | 'AUDIO' | 'STEMS' | 'VIDEO' | 'LYRICS' | 'PRODUCTION' | 'TERMS';

export const ArtistDetailPage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<MusicianProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [isFavourited, setIsFavourited] = useState(false);
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [isFindSaOpen, setIsFindSaOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedLyricsId, setCopiedLyricsId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PortfolioTab>('ALL');

  // Phase 4 states: Audio hook, Gear, Influences, Availability, Stems, Collab History
  const [newGearInput, setNewGearInput] = useState('');
  const [newInfluenceInput, setNewInfluenceInput] = useState('');
  const [availabilityDropdownOpen, setAvailabilityDropdownOpen] = useState(false);
  const [collabHistory, setCollabHistory] = useState<CollaborationRequest[]>([]);
  const [isStemModalOpen, setIsStemModalOpen] = useState(false);
  const [newStemTitle, setNewStemTitle] = useState('');
  const [newStemInstrument, setNewStemInstrument] = useState('');
  const [newStemKey, setNewStemKey] = useState('');
  const [newStemBpm, setNewStemBpm] = useState('120');
  const [stemFileUploading, setStemFileUploading] = useState(false);
  const [stemAudioBase64, setStemAudioBase64] = useState<string | null>(null);

  const { user: authUser, refreshUser } = useAuth();
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const stemFileInputRef = React.useRef<HTMLInputElement>(null);
  const [imgError, setImgError] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [isSoundModalOpen, setIsSoundModalOpen] = useState(false);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Avatar image must be under 5MB');
      return;
    }

    setAvatarUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result as string;
        await api.updateProfile({ avatarUrl: base64 });
        if (profile) {
          setProfile({ ...profile, avatarUrl: base64 });
        }
        setImgError(false);
        if (refreshUser) refreshUser();
      } catch (err: any) {
        alert(err.message || 'Avatar upload failed');
      } finally {
        setAvatarUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAudioHook = async (url: string, duration: number) => {
    try {
      await api.updateProfile({ audioHookUrl: url, audioHookDuration: duration });
      if (profile) {
        setProfile({ ...profile, audioHookUrl: url, audioHookDuration: duration });
      }
      if (refreshUser) refreshUser();
    } catch (err: any) {
      alert(err.message || 'Failed to save audio hook');
    }
  };

  const handleRemoveAudioHook = async () => {
    try {
      await api.updateProfile({ audioHookUrl: '', audioHookDuration: 15 });
      if (profile) {
        setProfile({ ...profile, audioHookUrl: undefined });
      }
      if (refreshUser) refreshUser();
    } catch (err: any) {
      alert(err.message || 'Failed to remove audio hook');
    }
  };

  const handleChangeAvailability = async (newStatus: AvailabilityStatus) => {
    try {
      await api.updateProfile({ availability: newStatus });
      if (profile) {
        setProfile({ ...profile, availability: newStatus });
      }
      setAvailabilityDropdownOpen(false);
      if (refreshUser) refreshUser();
    } catch (err: any) {
      alert(err.message || 'Failed to update availability status');
    }
  };

  const handleAddGear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newGearInput.trim()) return;
    const updated = [...(profile.equipmentList || []), newGearInput.trim()];
    try {
      await api.updateProfile({ equipmentList: updated });
      setProfile({ ...profile, equipmentList: updated });
      setNewGearInput('');
    } catch (err: any) {
      alert(err.message || 'Failed to add gear item');
    }
  };

  const handleRemoveGear = async (index: number) => {
    if (!profile || !profile.equipmentList) return;
    const updated = profile.equipmentList.filter((_, i) => i !== index);
    try {
      await api.updateProfile({ equipmentList: updated });
      setProfile({ ...profile, equipmentList: updated });
    } catch (err: any) {
      alert(err.message || 'Failed to remove gear item');
    }
  };

  const handleAddInfluence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newInfluenceInput.trim()) return;
    const updated = [...(profile.musicalInfluences || []), newInfluenceInput.trim()];
    try {
      await api.updateProfile({ musicalInfluences: updated });
      setProfile({ ...profile, musicalInfluences: updated });
      setNewInfluenceInput('');
    } catch (err: any) {
      alert(err.message || 'Failed to add musical influence');
    }
  };

  const handleRemoveInfluence = async (index: number) => {
    if (!profile || !profile.musicalInfluences) return;
    const updated = profile.musicalInfluences.filter((_, i) => i !== index);
    try {
      await api.updateProfile({ musicalInfluences: updated });
      setProfile({ ...profile, musicalInfluences: updated });
    } catch (err: any) {
      alert(err.message || 'Failed to remove influence');
    }
  };

  const handleStemFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Stem audio file must be under 20MB');
      return;
    }
    setStemFileUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setStemAudioBase64(reader.result as string);
      setStemFileUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddPublicStem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newStemTitle.trim() || !newStemInstrument.trim() || !stemAudioBase64) {
      alert('Please provide stem title, instrument, and upload an audio file');
      return;
    }
    const newStem: PublicStem = {
      id: `stem-${Date.now()}`,
      title: newStemTitle.trim(),
      instrument: newStemInstrument.trim(),
      keyOrRaga: newStemKey.trim() || undefined,
      bpm: parseInt(newStemBpm, 10) || 120,
      url: stemAudioBase64,
      duration: '00:30',
      downloadsCount: 0
    };
    const updatedStems = [...(profile.publicStems || []), newStem];
    try {
      await api.updateProfile({ publicStems: updatedStems });
      setProfile({ ...profile, publicStems: updatedStems });
      setIsStemModalOpen(false);
      setNewStemTitle('');
      setNewStemInstrument('');
      setNewStemKey('');
      setStemAudioBase64(null);
    } catch (err: any) {
      alert(err.message || 'Failed to add public stem');
    }
  };

  const fetchProfile = async () => {
    if (!username) return;
    setLoading(true);
    try {
      const data = await api.getMusicianByUsername(username);
      setProfile(data);
      setIsFollowing(data.isFollowing || false);
      setFollowersCount(data.followersCount);
      setIsFavourited(data.isFavourited || false);

      if (tokenStorage.get()) {
        api.getCollaborationRequests().then(res => {
          if (res) {
            const all = [...(res.sent || []), ...(res.received || [])];
            const relevant = all.filter(c => 
              c.senderId === data.userId || c.recipientId === data.userId
            );
            setCollabHistory(relevant);
          }
        }).catch(() => {});
      }
    } catch (err: any) {
      setError(err.message || 'Musician profile not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.toggleFollow(profile.userId);
      setIsFollowing(res.isFollowing);
      setFollowersCount(res.newFollowerCount);
    } catch (err: any) {
      alert(err.message || 'Follow action failed');
    }
  };

  const handleFavouriteToggle = async () => {
    if (!profile) return;
    if (!tokenStorage.get()) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.toggleFavourite(profile.userId);
      setIsFavourited(res.isFavourited);
    } catch (err: any) {
      alert(err.message || 'Favourite action failed');
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyLyrics = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLyricsId(id);
    setTimeout(() => setCopiedLyricsId(null), 2500);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !reportReason.trim()) return;
    try {
      await api.reportMusician(profile.userId, reportReason);
      setReportSuccess(true);
      setTimeout(() => {
        setReportModalOpen(false);
        setReportSuccess(false);
        setReportReason('');
      }, 2000);
    } catch (err: any) {
      alert(err.message || 'Report submission failed');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-swar-bg flex items-center justify-center p-8">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-full border-3 border-swar-accent border-t-transparent animate-spin mx-auto" />
          <p className="font-serif text-lg text-swar-text">Loading Artist Portfolio...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-swar-bg py-24 px-4 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <h2 className="font-serif text-3xl font-bold text-swar-text">Artist Not Found</h2>
          <p className="text-sm text-swar-muted">{error || "The requested musician profile could not be found."}</p>
          <Link
            to="/explore"
            className="inline-block mt-4 px-6 py-2.5 rounded-lg bg-swar-accent text-slate-950 text-sm font-bold hover:bg-swar-accent-hover transition-all"
          >
            Back to Musician Discovery
          </Link>
        </div>
      </div>
    );
  }

  const availabilityBadge = {
    AVAILABLE: { label: 'Available for Projects', dot: 'bg-emerald-400', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
    OPEN_TO_COLLAB: { label: 'Open to Collaboration', dot: 'bg-amber-400', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
    WEEKENDS_ONLY: { label: 'Weekend Sessions', dot: 'bg-amber-400', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
    CURRENTLY_BUSY: { label: 'Currently Busy', dot: 'bg-slate-400', color: 'text-slate-400 bg-slate-500/10 border-slate-500/30' },
    BUSY: { label: 'In the Studio', dot: 'bg-slate-400', color: 'text-slate-400 bg-slate-500/10 border-slate-500/30' }
  }[profile.availability] || { label: 'Open to Collab', dot: 'bg-amber-400', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };

  const getCompensationLabel = (pref?: string) => {
    switch (pref) {
      case 'PAID':
        return { label: 'Paid Engagements Only', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'ROYALTY_SPLIT':
        return { label: 'Royalty & Master Split', bg: 'bg-swar-burgundy/20 text-swar-text border-swar-burgundy/40' };
      case 'UNPAID_PASSION':
        return { label: 'Passion & Pro-Bono Projects', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      default:
        return { label: 'Open to Terms', bg: 'bg-swar-surface text-swar-muted border-swar-border' };
    }
  };

  const compBadge = getCompensationLabel(profile.compensationPreference);

  const audioItems = profile.portfolio.filter(p => p.type === 'AUDIO');
  const videoItems = profile.portfolio.filter(p => p.type === 'VIDEO');
  const lyricsItems = profile.portfolio.filter(p => p.type === 'LYRICS');
  const productionItems = profile.portfolio.filter(p => p.type === 'PRODUCTION');

  const filteredPortfolio = profile.portfolio.filter(p => {
    if (activeTab === 'ALL') return true;
    return p.type === activeTab;
  });

  const isSelf = authUser?.id === profile.userId || authUser?.username === profile.username;

  return (
    <div className="min-h-screen bg-swar-bg pb-24 text-swar-text">
      {/* Cover Banner */}
      <div className="relative h-64 sm:h-80 lg:h-96 w-full bg-gradient-to-br from-[#171614] via-[#292723] to-[#3A2227] overflow-hidden">
        {profile.coverUrl && !profile.coverUrl.includes('photo-1511671782779-c97d3d27a1d4') ? (
          <img
            src={profile.coverUrl}
            alt={profile.fullName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 overflow-hidden flex flex-col justify-end">
            <svg 
              className="w-full h-48 overflow-visible" 
              viewBox="0 0 1000 200" 
              preserveAspectRatio="none"
            >
              <path
                d="M0 120 Q 200 60, 400 110 T 800 90 T 1000 130 L 1000 200 L 0 200 Z"
                fill="rgba(177, 138, 80, 0.14)"
              />
              <path
                d="M0 120 Q 200 60, 400 110 T 800 90 T 1000 130"
                fill="none"
                stroke="rgba(177, 138, 80, 0.55)"
                strokeWidth="2"
              />
              <path
                d="M0 150 Q 300 100, 600 140 T 1000 130"
                fill="none"
                stroke="rgba(240, 234, 223, 0.2)"
                strokeWidth="1.25"
                strokeDasharray="6 6"
              />
            </svg>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#171614]/90 via-[#171614]/35 to-[#171614]/15" />

        {/* Top actions on banner */}
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <button
            onClick={handleShare}
            className="px-3.5 py-1.5 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 transition-all border border-white/10 cursor-pointer"
          >
            <Share2 size={13} />
            <span>{copiedLink ? 'Copied Link!' : 'Share Profile'}</span>
          </button>
          <button
            onClick={() => setReportModalOpen(true)}
            className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white/80 hover:text-white flex items-center justify-center transition-all border border-white/10 cursor-pointer"
            title="Report profile"
          >
            <Flag size={13} />
          </button>
        </div>
      </div>

      {/* Main Profile Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 sm:-mt-28 relative z-10">
        <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 shadow-studio-lg">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            {/* Avatar & Identifiers */}
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="hidden"
              />

              <div className="relative group/avatar">
                {profile.avatarUrl && !imgError ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    onError={() => setImgError(true)}
                    className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover border-4 border-swar-card ring-1 ring-swar-brass/40 shadow-studio-md -mt-16 sm:-mt-20 bg-swar-bg"
                  />
                ) : (
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-swar-surface-2 border-4 border-swar-card ring-1 ring-swar-brass/40 shadow-studio-md -mt-16 sm:-mt-20 flex items-center justify-center font-serif font-bold text-3xl sm:text-4xl text-swar-brass">
                    {getInitials(profile.fullName, profile.username)}
                  </div>
                )}

                {isSelf && (
                  <button
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={avatarUploading}
                    className="absolute inset-0 -mt-16 sm:-mt-20 rounded-2xl bg-black/65 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex flex-col items-center justify-center text-[#F0EADF] text-xs font-semibold gap-1 cursor-pointer"
                    title="Change profile avatar"
                  >
                    <Camera size={20} className={avatarUploading ? 'animate-spin' : ''} />
                    <span>{avatarUploading ? 'Saving...' : 'Upload Avatar'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-swar-text">
                    {profile.fullName}
                  </h1>

                  {/* Authenticity Verification Badge */}
                  {profile.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-swar-brass/10 text-swar-brass border border-swar-brass/30" title="Verified Professional Artist">
                      <CheckCircle2 size={12} className="text-swar-brass" />
                      <span>Verified</span>
                    </span>
                  ) : null}

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold bg-swar-burgundy/20 text-swar-text border border-swar-burgundy/40">
                    Collective Artist
                  </span>

                  <span className="text-xs font-mono text-swar-muted px-2 py-0.5 bg-swar-surface rounded-md border border-swar-border">
                    @{profile.username}
                  </span>
                </div>

                {/* Real Stage Badges */}
                {profile.badges && profile.badges.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-xs font-sans text-swar-muted mr-1 font-semibold">Stage Badges:</span>
                    {profile.badges.map(b => (
                      <BadgePill key={b.id} badge={b} size="sm" showPoints={false} />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-swar-brass">
                  <span>{profile.primaryProfession}</span>
                  <span className="text-swar-muted font-normal">&middot;</span>
                  <span className="text-swar-muted font-normal text-xs">{profile.experienceLevel} ({profile.yearsOfExperience} yrs exp)</span>
                  <span className="text-swar-muted font-normal">&middot;</span>
                  {isSelf ? (
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => setAvailabilityDropdownOpen(!availabilityDropdownOpen)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border cursor-pointer hover:brightness-110 transition-all ${availabilityBadge.color}`}
                        title="Click to toggle your availability"
                      >
                        <span className={`w-2 h-2 rounded-full ${availabilityBadge.dot}`} />
                        <span>{availabilityBadge.label}</span>
                        <span className="text-[9px] opacity-70">▼</span>
                      </button>

                      {availabilityDropdownOpen && (
                        <div className="absolute top-full left-0 mt-1.5 w-52 bg-swar-card border border-swar-border rounded-xl shadow-studio-lg p-1.5 z-50">
                          <button
                            type="button"
                            onClick={() => handleChangeAvailability('AVAILABLE')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold rounded-lg hover:bg-emerald-500/10 text-emerald-400 flex items-center gap-2 cursor-pointer"
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span>Available for Projects</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeAvailability('OPEN_TO_COLLAB')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold rounded-lg hover:bg-amber-500/10 text-amber-400 flex items-center gap-2 cursor-pointer"
                          >
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            <span>Open to Collaboration</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeAvailability('WEEKENDS_ONLY')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold rounded-lg hover:bg-amber-500/10 text-amber-400 flex items-center gap-2 cursor-pointer"
                          >
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            <span>Weekend Sessions</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeAvailability('CURRENTLY_BUSY')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold rounded-lg hover:bg-white/[0.05] text-slate-400 flex items-center gap-2 cursor-pointer"
                          >
                            <span className="w-2 h-2 rounded-full bg-slate-400" />
                            <span>Currently Busy</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeAvailability('BUSY')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold rounded-lg hover:bg-white/[0.05] text-slate-400 flex items-center gap-2 cursor-pointer"
                          >
                            <span className="w-2 h-2 rounded-full bg-slate-400" />
                            <span>In the Studio</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${availabilityBadge.color}`}>
                      <span className={`w-2 h-2 rounded-full ${availabilityBadge.dot} animate-pulse`} />
                      {availabilityBadge.label}
                    </span>
                  )}
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${compBadge.bg}`}>
                    <DollarSign size={11} />
                    <span>{compBadge.label}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-swar-muted font-mono pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-swar-brass" />
                    {profile.city}, {profile.country}
                  </span>
                  <span>&middot;</span>
                  <span>Languages: {profile.languages.join(', ')}</span>
                  {profile.remoteAvailable && (
                    <>
                      <span>&middot;</span>
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <Globe size={12} /> Remote Ready
                      </span>
                    </>
                  )}
                </div>
                {profile.lookingFor && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border text-xs text-swar-text mt-1">
                    <Sparkles size={12} className="text-swar-brass shrink-0" />
                    <span className="font-semibold text-swar-brass font-mono text-[10px] uppercase tracking-wider">Seeking Right Now:</span>
                    <span className="italic">{profile.lookingFor}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2 lg:pt-0 w-full lg:w-auto">
              {isSelf ? (
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setIsSoundModalOpen(true)}
                    className="btn-primary flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sliders size={14} />
                    <span>Edit Profile</span>
                  </motion.button>

                  <button
                    onClick={() => setIsFindSaOpen(true)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-swar-brass/10 border border-swar-brass/35 text-swar-brass hover:bg-swar-brass/20 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="font-serif">सा</span>
                    <span>{profile.rootSa ? `Sa: ${profile.rootSa}` : 'Find Your Sa'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(window.location.href);
                        showToast('Profile link copied to clipboard!', { type: 'success' });
                      }
                    }}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-swar-surface border border-swar-border text-swar-text hover:border-swar-brass/50 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 size={14} />
                    <span>Share</span>
                  </button>
                </div>
              ) : (
                <>
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    onClick={handleFavouriteToggle}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isFavourited
                        ? 'bg-swar-burgundy text-[#F0EADF] border-swar-burgundy'
                        : 'bg-swar-surface border-swar-border text-swar-muted hover:text-swar-text'
                    }`}
                    title={isFavourited ? 'Remove from favourites' : 'Save to favourites'}
                  >
                    <Heart size={18} fill={isFavourited ? 'currentColor' : 'none'} />
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleFollowToggle}
                    className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      isFollowing
                        ? 'bg-swar-surface-2 text-swar-text border border-swar-border hover:border-swar-burgundy'
                        : 'bg-swar-surface border border-swar-border text-swar-text hover:border-swar-brass/50'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck size={15} />
                        <span>Following ({followersCount})</span>
                      </>
                    ) : (
                      <>
                        <UserPlus size={15} />
                        <span>Follow ({followersCount})</span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setCollabModalOpen(true)}
                    className="btn-primary w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send size={14} />
                    <span>Send Collaboration Request</span>
                  </motion.button>
                </>
              )}
            </div>
          </div>

          {/* Social Links Bar */}
          <div className="mt-6 pt-5 border-t border-swar-border flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-swar-muted mr-1">Genres:</span>
              {profile.genres.map((g) => (
                <span key={g} className="px-2.5 py-0.5 rounded-full bg-swar-surface border border-swar-border text-swar-text text-xs font-semibold">
                  {g}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-swar-muted">
              {profile.socialLinks.spotify && (
                <a href={profile.socialLinks.spotify} target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1">
                  <span>Spotify</span> <ExternalLink size={11} />
                </a>
              )}
              {profile.socialLinks.youtube && (
                <a href={profile.socialLinks.youtube} target="_blank" rel="noreferrer" className="hover:text-swar-text flex items-center gap-1">
                  <span>YouTube</span> <ExternalLink size={11} />
                </a>
              )}
              {profile.socialLinks.instagram && (
                <a href={profile.socialLinks.instagram} target="_blank" rel="noreferrer" className="hover:text-swar-text flex items-center gap-1">
                  <span>Instagram</span> <ExternalLink size={11} />
                </a>
              )}
              {profile.socialLinks.soundcloud && (
                <a href={profile.socialLinks.soundcloud} target="_blank" rel="noreferrer" className="hover:text-swar-text flex items-center gap-1">
                  <span>SoundCloud</span> <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* 15-Second Audio Hook Player */}
        <div className="mt-8">
          <AudioHookPlayer
            audioHookUrl={profile.audioHookUrl}
            audioHookDuration={profile.audioHookDuration}
            artistName={profile.fullName}
            primaryProfession={profile.primaryProfession}
            isSelf={isSelf}
            onSaveHook={handleSaveAudioHook}
            onRemoveHook={handleRemoveAudioHook}
          />
        </div>

        {/* Sound DNA Spectrum Chart */}
        <div className="mt-8">
          <SoundDnaChart profile={profile} />
        </div>

        {/* Structured Portfolio Navigation Tabs */}
        <div className="mt-8">
          <div className="border-b border-swar-border overflow-x-auto pb-px">
            <div className="flex items-center gap-2 min-w-max">
              <button
                onClick={() => setActiveTab('ALL')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                  activeTab === 'ALL'
                    ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                    : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                }`}
              >
                <Layers size={14} />
                <span>All Works</span>
                <span className="px-1.5 py-0.2 rounded-full bg-swar-surface text-[10px] font-mono">
                  {profile.portfolio.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('AUDIO')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                  activeTab === 'AUDIO'
                    ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                    : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                }`}
              >
                <Headphones size={14} />
                <span>Audio Tracks & Demos</span>
                <span className="px-1.5 py-0.2 rounded-full bg-swar-surface text-[10px] font-mono">
                  {audioItems.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('STEMS')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                  activeTab === 'STEMS'
                    ? 'border-swar-accent text-swar-accent bg-swar-card shadow-sm'
                    : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                }`}
              >
                <Disc size={14} />
                <span>Public Stems</span>
                <span className="px-1.5 py-0.2 rounded-full bg-swar-accent/15 text-swar-accent text-[10px] font-mono font-bold">
                  {(profile.publicStems || []).length}
                </span>
              </button>

              {videoItems.length > 0 && (
                <button
                  onClick={() => setActiveTab('VIDEO')}
                  className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                    activeTab === 'VIDEO'
                      ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                      : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                  }`}
                >
                  <Video size={14} />
                  <span>Video Sessions</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-swar-surface text-[10px] font-mono">
                    {videoItems.length}
                  </span>
                </button>
              )}

              {lyricsItems.length > 0 && (
                <button
                  onClick={() => setActiveTab('LYRICS')}
                  className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                    activeTab === 'LYRICS'
                      ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                      : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                  }`}
                >
                  <FileText size={14} />
                  <span>Lyrics & Poetry</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-swar-marigold/15 text-swar-marigold text-[10px] font-mono font-bold">
                    {lyricsItems.length}
                  </span>
                </button>
              )}

              {productionItems.length > 0 && (
                <button
                  onClick={() => setActiveTab('PRODUCTION')}
                  className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                    activeTab === 'PRODUCTION'
                      ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                      : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                  }`}
                >
                  <Sliders size={14} />
                  <span>Stems & Production</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-swar-blue/15 text-swar-blue text-[10px] font-sans font-bold">
                    {productionItems.length}
                  </span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('TERMS')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                  activeTab === 'TERMS'
                    ? 'border-swar-blue text-swar-blue bg-swar-card shadow-sm'
                    : 'border-transparent text-swar-muted hover:text-swar-text hover:bg-swar-surface/50'
                }`}
              >
                <DollarSign size={14} />
                <span>Collaboration Terms & Preferences</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Portfolio Content based on Active Tab */}
          <div className="lg:col-span-2 space-y-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                {/* Artistic Statement & Bio (visible on ALL or first view) */}
                <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-4 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Music size={18} className="text-swar-blue" />
                    <h3 className="font-serif text-lg font-bold text-swar-text">Artistic Statement & Bio</h3>
                  </div>
                  <p className="font-serif text-base italic text-swar-text/90 leading-relaxed border-l-3 border-swar-marigold pl-4 py-1">
                    "{profile.tagline || profile.bio}"
                  </p>
                  <p className="text-sm text-swar-text/80 leading-relaxed whitespace-pre-line">
                    {profile.bio}
                  </p>
                </div>

                {/* TAB: Audio Tracks */}
                {(activeTab === 'ALL' || activeTab === 'AUDIO') && audioItems.length > 0 && (
                  <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Headphones size={18} className="text-swar-blue" />
                        <h3 className="font-serif text-lg font-bold text-swar-text">Audio Portfolio & Demos</h3>
                      </div>
                      <span className="text-xs font-mono text-swar-muted">
                        {audioItems.length} Mastered Tracks
                      </span>
                    </div>

                    <div className="space-y-4">
                      {audioItems.map((track) => (
                        <WaveformPlayer
                          key={track.id}
                          trackId={track.id}
                          title={track.title}
                          genre={track.genre}
                          duration={track.duration}
                          audioKey={track.audioKey}
                          url={track.url}
                          variant="expanded"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB: Public Stems */}
                {(activeTab === 'ALL' || activeTab === 'STEMS') && (
                  <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Disc size={18} className="text-swar-accent" />
                        <div>
                          <h3 className="font-serif text-lg font-bold text-swar-text">Public Stems & Sound Packs</h3>
                          <p className="text-xs text-swar-muted">Audition and download dry stems shared by {profile.fullName}</p>
                        </div>
                      </div>

                      {isSelf && (
                        <button
                          type="button"
                          onClick={() => setIsStemModalOpen(true)}
                          className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 self-start sm:self-auto"
                        >
                          <Plus size={14} />
                          <span>Share New Stem</span>
                        </button>
                      )}
                    </div>

                    {(!profile.publicStems || profile.publicStems.length === 0) ? (
                      <div className="py-8 text-center rounded-xl bg-swar-surface/40 border border-dashed border-swar-border/60 p-6 space-y-2">
                        <Disc size={28} className="mx-auto text-swar-muted opacity-60" />
                        <p className="text-xs font-semibold text-swar-text">No public stems published yet</p>
                        <p className="text-[11px] text-swar-muted max-w-sm mx-auto">
                          {isSelf 
                            ? 'Upload dry instrumental stems, vocal hooks, or tanpura loops so other creators can build tracks with your sound.'
                            : `${profile.fullName} has not published public stems yet.`}
                        </p>
                        {isSelf && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => setIsStemModalOpen(true)}
                              className="px-4 py-2 rounded-xl bg-swar-surface-2 hover:bg-swar-surface border border-swar-border text-xs font-bold text-swar-accent cursor-pointer"
                            >
                              Share Your First Stem
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profile.publicStems.map((stem) => (
                          <div key={stem.id} className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-3 hover:border-swar-accent/40 transition-colors">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-serif font-bold text-sm text-swar-text">{stem.title}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="px-2 py-0.5 rounded-md bg-swar-accent/15 text-swar-accent text-[10px] font-mono font-bold">
                                    {stem.instrument}
                                  </span>
                                  {stem.keyOrRaga && (
                                    <span className="text-[10px] font-mono text-swar-muted">
                                      {stem.keyOrRaga}
                                    </span>
                                  )}
                                  {stem.bpm && (
                                    <span className="text-[10px] font-mono text-swar-muted">
                                      &middot; {stem.bpm} BPM
                                    </span>
                                  )}
                                </div>
                              </div>

                              <a
                                href={stem.url}
                                download={`${stem.title.toLowerCase().replace(/\s+/g, '-')}-stem.wav`}
                                className="p-2 rounded-lg bg-swar-surface-2 hover:bg-swar-accent hover:text-slate-950 text-swar-text border border-swar-border transition-colors cursor-pointer"
                                title="Download stem"
                              >
                                <Download size={14} />
                              </a>
                            </div>

                            <WaveformPlayer
                              trackId={stem.id}
                              title={stem.title}
                              genre={stem.instrument}
                              duration={stem.duration || '00:30'}
                              audioKey={stem.instrument.toLowerCase().includes('tabla') ? 'tabla_solo' : 'acoustic_guitar_fingerstyle'}
                              variant="card"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

            {/* TAB: Lyrics & Poetry */}
            {(activeTab === 'ALL' || activeTab === 'LYRICS') && lyricsItems.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <FileText size={18} className="text-swar-marigold" />
                    <h3 className="font-serif text-xl font-bold text-swar-text">Lyrics, Poetry & Meter Compositions</h3>
                  </div>
                  <span className="text-xs font-mono text-swar-muted">
                    {lyricsItems.length} Written Works
                  </span>
                </div>

                {lyricsItems.map((item) => (
                  <div key={item.id} className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-swar-border">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h4 className="font-serif text-xl font-bold text-swar-text">{item.title}</h4>
                          <span className="px-2.5 py-0.5 rounded-full bg-swar-marigold/15 text-swar-marigold text-xs font-semibold">
                            {item.genre}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-swar-muted mt-1">{item.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {item.lyricsText && (
                          <button
                            onClick={() => handleCopyLyrics(item.id, item.lyricsText || '')}
                            className="px-3 py-1.5 rounded-lg border border-swar-border hover:bg-swar-surface text-xs font-semibold text-swar-text flex items-center gap-1.5 transition-colors"
                          >
                            {copiedLyricsId === item.id ? (
                              <>
                                <Check size={13} className="text-emerald-600" />
                                <span>Copied Lyrics</span>
                              </>
                            ) : (
                              <>
                                <Copy size={13} />
                                <span>Copy Verses</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setCollabModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-swar-accent text-slate-950 font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5"
                        >
                          <Send size={12} />
                          <span>Collaborate on Lyrics</span>
                        </button>
                      </div>
                    </div>

                    {/* Meter Notes if present */}
                    {item.meterNotes && (
                      <div className="px-3.5 py-2 rounded-xl bg-swar-surface/70 border border-swar-border flex items-center gap-2 text-xs font-mono text-swar-blue">
                        <Sparkles size={13} className="text-swar-marigold" />
                        <span><strong>Prosody & Meter:</strong> {item.meterNotes}</span>
                      </div>
                    )}

                    {/* Formatted Lyrics Text */}
                    {item.lyricsText && (
                      <div className="p-6 rounded-2xl bg-swar-bg border border-swar-border font-serif text-base sm:text-lg text-swar-text leading-relaxed whitespace-pre-line tracking-wide shadow-inner">
                        {item.lyricsText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB: Production Samples & Stems */}
            {(activeTab === 'ALL' || activeTab === 'PRODUCTION') && productionItems.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <Sliders size={18} className="text-swar-blue" />
                    <h3 className="font-serif text-xl font-bold text-swar-text">Production Packs & Multitrack Stems</h3>
                  </div>
                  <span className="text-xs font-mono text-swar-muted">
                    {productionItems.length} Production Kits
                  </span>
                </div>

                {productionItems.map((item) => (
                  <div key={item.id} className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-serif text-xl font-bold text-swar-text">{item.title}</h4>
                          <span className="px-2.5 py-0.5 rounded-full bg-swar-blue/15 text-swar-blue text-xs font-semibold">
                            {item.genre}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-swar-muted mt-1 leading-relaxed">{item.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCollabModalOpen(true)}
                          className="px-4 py-2 rounded-xl bg-swar-accent text-slate-950 font-bold hover:bg-swar-accent-hover transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <Send size={12} />
                          <span>Request Stems for Collab</span>
                        </button>
                      </div>
                    </div>

                    {/* Technical Production Attributes */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {item.productionBpm && (
                        <div className="px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border text-xs font-mono flex items-center gap-1.5">
                          <span className="text-swar-muted uppercase text-[10px]">Tempo:</span>
                          <span className="font-bold text-swar-text">{item.productionBpm} BPM</span>
                        </div>
                      )}

                      {item.productionKey && (
                        <div className="px-3 py-1.5 rounded-xl bg-swar-surface border border-swar-border text-xs font-mono flex items-center gap-1.5">
                          <span className="text-swar-muted uppercase text-[10px]">Key:</span>
                          <span className="font-bold text-swar-text">{item.productionKey}</span>
                        </div>
                      )}

                      {item.stemsIncluded && (
                        <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          <span>Multitrack WAV Stems Available</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: Video Portfolio */}
            {(activeTab === 'ALL' || activeTab === 'VIDEO') && videoItems.length > 0 && (
              <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Video size={18} className="text-swar-blue" />
                  <h3 className="font-serif text-lg font-bold text-swar-text">Live Performance & Studio Jam</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {videoItems.map((vid) => (
                    <div key={vid.id} className="rounded-xl border border-swar-border overflow-hidden bg-swar-surface p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-swar-text">{vid.title}</span>
                        <span className="font-mono text-swar-muted">{vid.duration}</span>
                      </div>
                      <p className="text-xs text-swar-muted">{vid.description}</p>
                      <a
                        href={vid.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-swar-accent hover:underline pt-2"
                      >
                        <span>Watch Studio Recording</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: Collaboration Terms Detail */}
            {activeTab === 'TERMS' && (
              <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <DollarSign size={20} className="text-swar-marigold" />
                  <h3 className="font-serif text-xl font-bold text-swar-text">Collaboration Policies & Compensation</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-swar-bg border border-swar-border space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-swar-muted block font-semibold">Compensation Preference</span>
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${compBadge.bg}`}>
                      {compBadge.label}
                    </span>
                    <p className="text-xs text-swar-muted pt-1">
                      {profile.compensationPreference === 'PAID'
                        ? 'Artist accepts contract/work-for-hire and professional paid commissions.'
                        : profile.compensationPreference === 'ROYALTY_SPLIT'
                        ? 'Open to collaborative master and publishing royalty splits registered via ISRC/PRO.'
                        : 'Open to passionate indie experiments and non-commercial collective releases.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-swar-bg border border-swar-border space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-swar-muted block font-semibold">Remote Collaboration Mode</span>
                    <span className="text-sm font-bold text-swar-text flex items-center gap-1.5">
                      <Globe size={14} className="text-emerald-600" />
                      {profile.remoteAvailable ? 'Fully Remote Equipped' : 'In-Person Studio Sessions Only'}
                    </span>
                    <p className="text-xs text-swar-muted pt-1">
                      Equipped with high-speed fiber stems transfer and professional microphone chain.
                    </p>
                  </div>
                </div>

                {profile.collaborationPreferences && (
                  <div className="p-5 rounded-xl bg-swar-bg border border-swar-border space-y-4">
                    <div>
                      <span className="text-xs font-mono uppercase text-swar-muted font-bold block mb-2">Seeking Disciplines for Next Projects:</span>
                      <div className="flex flex-wrap gap-2">
                        {profile.collaborationPreferences.seekingProfessions.map(sp => (
                          <span key={sp} className="px-3 py-1 rounded-lg bg-swar-card border border-swar-border text-xs font-bold text-swar-text">
                            +{sp}
                          </span>
                        ))}
                      </div>
                    </div>

                    {profile.collaborationPreferences.preferredDAW && (
                      <div className="pt-3 border-t border-swar-border">
                        <span className="text-xs font-mono uppercase text-swar-muted font-bold block mb-1">DAW & Monitoring Environment:</span>
                        <span className="text-xs font-semibold text-swar-text">{profile.collaborationPreferences.preferredDAW}</span>
                      </div>
                    )}

                    {profile.collaborationPreferences.workingStyle && (
                      <div className="pt-3 border-t border-swar-border">
                        <span className="text-xs font-mono uppercase text-swar-muted font-bold block mb-1">Creative Workflow & Ethos:</span>
                        <p className="text-xs text-swar-text leading-relaxed">{profile.collaborationPreferences.workingStyle}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    onClick={() => setCollabModalOpen(true)}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-swar-accent text-slate-950 font-bold hover:bg-swar-accent-hover transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Send size={14} />
                    <span>Send Collaboration Proposal</span>
                  </button>
                </div>
              </div>
            )}

            {/* Peer Endorsements */}
            {profile.endorsements && profile.endorsements.length > 0 && (
              <div className="bg-swar-card rounded-2xl border border-swar-border p-6 sm:p-8 space-y-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <MessageSquare size={18} className="text-swar-blue" />
                  <h3 className="font-serif text-lg font-bold text-swar-text">Peer Endorsements</h3>
                </div>
                <div className="space-y-4">
                  {profile.endorsements.map((end) => (
                    <div key={end.id} className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-3">
                      <p className="text-sm italic text-swar-text/90">"{end.quote}"</p>
                      <div className="flex items-center gap-3 pt-1">
                        <img src={end.endorserAvatar} alt={end.endorserName} className="w-8 h-8 rounded-full object-cover" />
                        <div>
                          <div className="text-xs font-bold text-swar-text">{end.endorserName}</div>
                          <div className="text-[11px] text-swar-muted font-mono">{end.endorserProfession} &middot; Project: {end.projectTitle}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: Skills, Collab Preferences, Achievements */}
          <div className="space-y-6">
            {/* Profile Completeness Indicator */}
            <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-serif font-bold text-sm text-swar-text">Profile Completeness</span>
                <span className="font-mono text-xs font-bold text-swar-accent px-2 py-0.5 bg-swar-accent/15 rounded-full">
                  {Math.min(100, (profile.avatarUrl ? 15 : 0) + (profile.bio ? 15 : 0) + (audioItems.length > 0 ? 20 : 0) + (profile.skills.length > 0 ? 15 : 0) + ((profile.musicalInfluences?.length || 0) > 0 ? 15 : 0) + (profile.collaborationPreferences ? 20 : 0))}%
                </span>
              </div>
              <div className="w-full bg-swar-surface rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-swar-accent h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (profile.avatarUrl ? 15 : 0) + (profile.bio ? 15 : 0) + (audioItems.length > 0 ? 20 : 0) + (profile.skills.length > 0 ? 15 : 0) + ((profile.musicalInfluences?.length || 0) > 0 ? 15 : 0) + (profile.collaborationPreferences ? 20 : 0))}%`
                  }}
                />
              </div>
              <div className="space-y-1.5 pt-1 text-[11px] text-swar-muted">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  <span>Artistic Statement & Verified Identity</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={12} className={audioItems.length > 0 ? 'text-emerald-600' : 'text-gray-300'} />
                  <span>Studio Demos & Stems ({audioItems.length} uploaded)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  <span>Technical Gear & Collaboration Wishlist</span>
                </div>
              </div>
            </div>

            {/* Collaboration Wishlist */}
            <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Send size={16} className="text-swar-marigold" />
                <h4 className="font-serif font-bold text-base text-swar-text">Collaboration Wishlist</h4>
              </div>

              {profile.collaborationPreferences && (
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="font-mono text-swar-muted uppercase text-[10px] block mb-1">Looking to connect with:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.collaborationPreferences.seekingProfessions.map(sp => (
                        <span key={sp} className="px-2.5 py-1 rounded-md bg-swar-marigold/15 text-swar-marigold font-semibold">
                          +{sp}
                        </span>
                      ))}
                    </div>
                  </div>

                  {profile.collaborationPreferences.preferredDAW && (
                    <div className="pt-2 border-t border-swar-border">
                      <span className="font-mono text-swar-muted uppercase text-[10px] block mb-1">Primary DAW / Setup:</span>
                      <span className="font-semibold text-swar-text">{profile.collaborationPreferences.preferredDAW}</span>
                    </div>
                  )}

                  {profile.collaborationPreferences.workingStyle && (
                    <div className="pt-2 border-t border-swar-border">
                      <span className="font-mono text-swar-muted uppercase text-[10px] block mb-1">Working Style:</span>
                      <p className="text-swar-text/80 leading-relaxed">{profile.collaborationPreferences.workingStyle}</p>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={() => setCollabModalOpen(true)}
                className="w-full mt-2 py-2.5 rounded-xl bg-swar-accent text-slate-950 font-bold hover:bg-swar-accent-hover transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <Send size={13} />
                <span>Propose Collaboration Project</span>
              </button>
            </div>

            {/* Musical Influences */}
            {(isSelf || (profile.musicalInfluences && profile.musicalInfluences.length > 0)) && (
              <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music size={16} className="text-swar-blue" />
                    <h4 className="font-serif font-bold text-base text-swar-text">Musical Influences</h4>
                  </div>
                  {isSelf && (
                    <span className="text-[10px] font-mono text-swar-muted">
                      {(profile.musicalInfluences || []).length} artists
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(profile.musicalInfluences || []).map((inf, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-swar-blue/15 text-swar-blue text-xs font-semibold"
                    >
                      <span>{inf}</span>
                      {isSelf && (
                        <button
                          type="button"
                          onClick={() => handleRemoveInfluence(i)}
                          className="hover:text-rose-400 p-0.5 rounded cursor-pointer transition-colors"
                          title="Remove influence"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {isSelf && (
                  <form onSubmit={handleAddInfluence} className="flex items-center gap-2 pt-2 border-t border-swar-border/60">
                    <input
                      type="text"
                      placeholder="Add artist or maestro..."
                      value={newInfluenceInput}
                      onChange={(e) => setNewInfluenceInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                    />
                    <button
                      type="submit"
                      disabled={!newInfluenceInput.trim()}
                      className="px-3 py-1.5 rounded-xl bg-swar-blue text-white text-xs font-bold hover:bg-swar-blue/90 disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
                    >
                      <Plus size={13} />
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Skills & Instruments */}
            <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-swar-blue" />
                <h4 className="font-serif font-bold text-base text-swar-text">Skills & Instruments</h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span key={skill} className="px-3 py-1 rounded-lg bg-swar-surface text-swar-text text-xs font-medium border border-swar-border">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Studio Equipment & Signal Chain */}
            {(isSelf || (profile.equipmentList && profile.equipmentList.length > 0)) && (
              <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders size={16} className="text-swar-marigold" />
                    <h4 className="font-serif font-bold text-base text-swar-text">Studio Gear & Equipment</h4>
                  </div>
                  {isSelf && (
                    <span className="text-[10px] font-mono text-swar-muted">
                      {(profile.equipmentList || []).length} items
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {(profile.equipmentList || []).map((eq, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 text-xs text-swar-text font-medium py-0.5">
                      <div className="flex items-center gap-2 min-w-0 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-swar-marigold flex-shrink-0" />
                        <span className="truncate">{eq}</span>
                      </div>
                      {isSelf && (
                        <button
                          type="button"
                          onClick={() => handleRemoveGear(i)}
                          className="hover:text-rose-400 p-0.5 rounded cursor-pointer transition-colors shrink-0 text-swar-muted"
                          title="Remove gear item"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {isSelf && (
                  <form onSubmit={handleAddGear} className="flex items-center gap-2 pt-2 border-t border-swar-border/60">
                    <input
                      type="text"
                      placeholder="Add microphone, DAW, or gear..."
                      value={newGearInput}
                      onChange={(e) => setNewGearInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                    />
                    <button
                      type="submit"
                      disabled={!newGearInput.trim()}
                      className="px-3 py-1.5 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
                    >
                      <Plus size={13} />
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Verified Credit Portfolio Timeline */}
            <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-swar-border">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-emerald-400" />
                  <div>
                    <h4 className="font-serif font-bold text-base text-swar-text">Verified Credit Portfolio</h4>
                    <p className="text-[11px] text-swar-muted">Collaborations confirmed and sealed by both artists</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                  {collabHistory.length} Verified
                </span>
              </div>

              {collabHistory.length === 0 ? (
                <div className="p-6 rounded-xl bg-swar-surface/40 border border-dashed border-swar-border/60 text-center space-y-2">
                  <ShieldCheck size={32} className="mx-auto text-swar-muted opacity-40" />
                  <p className="text-xs font-semibold text-swar-text">Ready for First Verified Release</p>
                  <p className="text-[11px] text-swar-muted max-w-xs mx-auto">
                    Collaborate on SWAR, execute your split sheet, and your mutual verified release credits will be certified here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-swar-border">
                  {collabHistory.map((collab) => {
                    const isSender = collab.senderId === profile.userId;
                    const partner = isSender ? collab.recipient : collab.sender;
                    const partnerName = partner?.fullName || 'Collaborating Artist';
                    const partnerUsername = partner?.username || '';
                    return (
                      <div key={collab.id} className="relative pl-6 space-y-1.5">
                        <span className="absolute left-1 top-2 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-swar-card" />
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            to={`/release/${collab.id}`}
                            className="text-xs font-serif font-bold text-swar-text hover:text-swar-accent transition-colors flex items-center gap-1 group/title"
                          >
                            <span>{collab.projectTitle}</span>
                            <ExternalLink size={11} className="opacity-60 group-hover/title:opacity-100" />
                          </Link>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                            <CheckCircle2 size={10} />
                            Confirmed
                          </span>
                        </div>
                        <p className="text-[11px] text-swar-muted flex items-center gap-1.5">
                          <span>Confirmed by</span>
                          {partnerUsername ? (
                            <Link to={`/explore/${partnerUsername}`} className="text-swar-text font-medium hover:underline">
                              {partnerName} (@{partnerUsername})
                            </Link>
                          ) : (
                            <span className="text-swar-text font-medium">{partnerName}</span>
                          )}
                          <span>&middot;</span>
                          <span className="font-mono text-swar-accent">50/50 Split</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Achievements & Badges */}
            <div className="bg-swar-card rounded-2xl border border-swar-border p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Award size={16} className="text-swar-marigold" />
                <h4 className="font-serif font-bold text-base text-swar-text">Verified Achievements</h4>
              </div>
              <div className="space-y-2.5">
                {profile.achievements.map((ach, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <Sparkles size={14} className="text-swar-marigold flex-shrink-0 mt-0.5" />
                    <span className="text-swar-text font-medium">{ach}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Stats */}
            <div className="bg-swar-surface rounded-2xl border border-swar-border p-6 space-y-3">
              <h4 className="font-sans text-xs text-swar-muted font-semibold">Platform Stats</h4>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-swar-card p-3 rounded-xl border border-swar-border">
                  <div className="text-xl font-serif font-bold text-swar-accent">{profile.completedCollaborationsCount}</div>
                  <div className="text-xs font-sans text-swar-muted">Completed Collabs</div>
                </div>
                <div className="bg-swar-card p-3 rounded-xl border border-swar-border">
                  <div className="text-xl font-serif font-bold text-swar-accent">{followersCount}</div>
                  <div className="text-xs font-sans text-swar-muted">Followers</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Collaboration Modal */}
      <CollabRequestModal
        recipient={profile}
        isOpen={collabModalOpen}
        onClose={() => setCollabModalOpen(false)}
        onSuccess={() => fetchProfile()}
      />

      {/* Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-swar-card text-swar-text w-full max-w-md rounded-2xl border border-swar-border p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="font-serif font-bold text-lg text-swar-text">Report Artist</h3>
            </div>
            {reportSuccess ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle size={32} className="text-emerald-600 mx-auto" />
                <p className="text-sm font-semibold text-swar-text">Report Received</p>
                <p className="text-xs text-swar-muted">Our community moderation team has received your report.</p>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <p className="text-xs text-swar-muted">
                  Please describe the issue or reason for reporting @{profile.username}. SWAR adheres to strict standards against impersonation, spam, or copyright violations.
                </p>
                <textarea
                  required
                  rows={3}
                  placeholder="Reason for report..."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-bg border border-swar-border rounded-lg text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                />
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-4 py-2 rounded-lg border text-xs font-semibold text-swar-muted hover:text-swar-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Find Your Sound Modal */}
      <FindYourSoundModal
        isOpen={isSoundModalOpen}
        onClose={() => setIsSoundModalOpen(false)}
        onSuccess={() => {
          if (username) {
            api.getMusicianByUsername(username).then(p => {
              if (p) setProfile(p);
            });
          }
        }}
      />

      {/* Share Public Stem Modal */}
      {isStemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-swar-card text-swar-text w-full max-w-md rounded-2xl border border-swar-border p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Disc size={20} className="text-swar-accent" />
                <h3 className="font-serif font-bold text-lg text-swar-text">Share Public Stem</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsStemModalOpen(false)}
                className="p-1 rounded-lg hover:bg-swar-surface text-swar-muted hover:text-swar-text cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddPublicStem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">Stem Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Yaman Sitar Alaap Dry"
                  value={newStemTitle}
                  onChange={(e) => setNewStemTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1">Instrument / Role</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sitar, Tabla, Vocals"
                    value={newStemInstrument}
                    onChange={(e) => setNewStemInstrument(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-swar-text mb-1">Key / Raga (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. C# Yaman, D Minor"
                    value={newStemKey}
                    onChange={(e) => setNewStemKey(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">Tempo (BPM)</label>
                <input
                  type="number"
                  min="40"
                  max="240"
                  value={newStemBpm}
                  onChange={(e) => setNewStemBpm(e.target.value)}
                  className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-swar-text mb-1">Audio File (.wav, .mp3)</label>
                <input
                  ref={stemFileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleStemFileUpload}
                  className="w-full text-xs text-swar-muted file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-swar-surface-2 file:text-swar-text hover:file:bg-swar-surface cursor-pointer"
                />
                {stemFileUploading && (
                  <p className="text-[11px] text-swar-accent mt-1">Reading audio file...</p>
                )}
                {stemAudioBase64 && (
                  <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Audio loaded successfully
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-swar-border">
                <button
                  type="button"
                  onClick={() => setIsStemModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-swar-border text-xs font-semibold text-swar-muted hover:text-swar-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!stemAudioBase64 || stemFileUploading}
                  className="px-5 py-2 rounded-xl bg-swar-accent text-slate-950 text-xs font-bold hover:bg-swar-accent-hover transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  Publish Stem
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Find Your Sa Modal */}
      <FindYourSaModal
        isOpen={isFindSaOpen}
        onClose={() => setIsFindSaOpen(false)}
        onSaved={(sa, range) => {
          setProfile(p => p ? { ...p, rootSa: sa, vocalRange: range } : null);
        }}
      />
    </div>
  );
};
