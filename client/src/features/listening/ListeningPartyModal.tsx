import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Play, 
  Pause, 
  Radio, 
  MessageSquare, 
  Send, 
  Clock, 
  Users, 
  Sparkles, 
  Bell, 
  Check, 
  Calendar,
  Volume2
} from 'lucide-react';
import { ListeningParty } from '../../../../shared/types';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { soundFx } from '../../lib/soundFx';

interface ListeningPartyModalProps {
  partyId?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  x: number;
  y: number;
}

export const ListeningPartyModal: React.FC<ListeningPartyModalProps> = ({
  partyId,
  isOpen,
  onClose
}) => {
  const { user } = useAuth();
  const [party, setParty] = useState<ListeningParty | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [progressSec, setProgressSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(185); // 3m 05s
  const [chatInput, setChatInput] = useState<string>('');
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [rateLimitTimer, setRateLimitTimer] = useState<number>(0);
  const [hasSetReminder, setHasSetReminder] = useState<boolean>(false);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const pollTimerRef = useRef<any>(null);

  const fetchParty = async () => {
    try {
      const parties = await api.getListeningParties();
      if (parties && parties.length > 0) {
        const found = partyId ? parties.find(p => p.id === partyId) : parties[0];
        setParty(found || parties[0]);
      } else {
        // Fallback sample party if no active parties
        setParty({
          id: 'party-01',
          hostId: 'admin-01',
          hostName: 'SWAR Collective',
          title: 'Monsoon Classical Master Listening Session',
          trackTitle: 'Bhairavi Dawn (Master 24-Bit Release)',
          trackAudioUrl: 'https://cdn.freesound.org/previews/612/612610_5674468-lq.mp3',
          scheduledAt: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
          status: 'LIVE',
          attendeesCount: 24,
          reactions: [
            { id: 'r1', emoji: '👏', count: 42 },
            { id: 'r2', emoji: '🔥', count: 38 },
            { id: 'r3', emoji: '❤️', count: 56 },
            { id: 'r4', emoji: '🎵', count: 29 },
            { id: 'r5', emoji: '✨', count: 47 },
            { id: 'r6', emoji: '🙏', count: 34 }
          ],
          chatMessages: [
            { id: 'm1', userId: 'u1', username: 'arjun_sen', text: 'Listen to the transition at 1:12 into the sitar alaap!', sentAt: new Date(Date.now() - 1000 * 60 * 2).toISOString() },
            { id: 'm2', userId: 'u2', username: 'kavita_carnatic', text: 'The low tanpura resonance creates so much space for the vocals.', sentAt: new Date(Date.now() - 1000 * 45).toISOString() },
            { id: 'm3', userId: 'u3', username: 'beat_artisan', text: 'Flawless master mix. 50/50 split well deserved 🙏', sentAt: new Date(Date.now() - 1000 * 10).toISOString() }
          ]
        });
      }
    } catch (err: any) {
      console.warn('Could not load listening party:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchParty();
      // Poll party updates every 4 seconds
      pollTimerRef.current = setInterval(fetchParty, 4000);
    }
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [isOpen, partyId]);

  // Audio sync playback simulation
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setProgressSec(prev => {
          if (prev >= durationSec) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, durationSec]);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [party?.chatMessages]);

  const handleTogglePlay = () => {
    soundFx.playClick();
    setIsPlaying(!isPlaying);
  };

  const handleSendReaction = async (emoji: string) => {
    if (!party) return;
    soundFx.playClick();

    // Spawn floating emoji
    const newEmoji: FloatingEmoji = {
      id: `${Date.now()}-${Math.random()}`,
      emoji,
      x: 30 + Math.random() * 40,
      y: 70
    };
    setFloatingEmojis(prev => [...prev, newEmoji]);
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== newEmoji.id));
    }, 1800);

    // Optimistic reaction update
    setParty(prev => {
      if (!prev) return null;
      const reactions = prev.reactions.map(r => r.emoji === emoji ? { ...r, count: r.count + 1 } : r);
      return { ...prev, reactions };
    });

    try {
      await api.sendListeningPartyReaction(party.id, emoji);
    } catch (err) {
      // Ignore background reaction sync errors
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!party || !chatInput.trim() || !user || rateLimitTimer > 0) return;

    const text = chatInput.trim();
    setChatInput('');
    setIsSendingChat(true);

    // Optimistic chat update
    const newMsg = {
      id: `local-${Date.now()}`,
      userId: user.id,
      username: user.username,
      text,
      sentAt: new Date().toISOString()
    };
    setParty(prev => prev ? { ...prev, chatMessages: [...prev.chatMessages, newMsg] } : null);

    // 3-second rate limit
    setRateLimitTimer(3);
    const rl = setInterval(() => {
      setRateLimitTimer(prev => {
        if (prev <= 1) {
          clearInterval(rl);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      await api.sendListeningPartyChat(party.id, text);
    } catch (err: any) {
      console.warn('Chat send error:', err);
    } finally {
      setIsSendingChat(false);
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div 
        className="relative w-full max-w-2xl rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        role="dialog"
        aria-labelledby="listening-party-title"
      >
        {/* Floating Animated Emojis */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
          <AnimatePresence>
            {floatingEmojis.map(item => (
              <motion.div
                key={item.id}
                initial={{ opacity: 1, scale: 0.8, x: `${item.x}%`, y: `${item.y}%` }}
                animate={{ opacity: 0, scale: 1.8, y: '15%' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.6, ease: 'easeOut' }}
                className="absolute text-3xl select-none"
              >
                {item.emoji}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Top Header */}
        <div className="p-6 border-b border-[var(--border)] flex items-center justify-between gap-4 bg-[var(--card)]/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Radio size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold uppercase animate-pulse">
                  Live Sync
                </span>
                <span className="text-xs text-[var(--muted)] flex items-center gap-1 font-mono">
                  <Users size={12} /> {party?.attendeesCount || 24} listening
                </span>
              </div>
              <h3 id="listening-party-title" className="font-serif font-bold text-base text-[var(--text)] mt-0.5">
                {party?.title || 'Community Listening Party'}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sync Player Bar */}
        <div className="p-6 bg-[var(--card)] border-b border-[var(--border)] space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono text-[var(--muted)] uppercase font-bold">Now Playing</span>
              <h4 className="font-serif font-bold text-sm text-[var(--text)] truncate max-w-md">
                {party?.trackTitle || 'Master Release Stream'}
              </h4>
              <p className="text-xs text-[var(--accent)] font-semibold mt-0.5">Hosted by {party?.hostName}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-slate-950 font-bold flex items-center justify-center hover:bg-[var(--accent-hover)] transition-all cursor-pointer shadow-md active:scale-95"
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} className="fill-current" />}
              </button>
            </div>
          </div>

          {/* Scrubber progress */}
          <div className="space-y-1">
            <div className="w-full h-2 rounded-full bg-[var(--surface)] overflow-hidden border border-[var(--border)]">
              <div 
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${(progressSec / durationSec) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-[var(--muted)]">
              <span>{formatSec(progressSec)}</span>
              <span>{formatSec(durationSec)}</span>
            </div>
          </div>

          {/* Reaction Bursts Bar */}
          <div className="flex items-center justify-between gap-1.5 pt-1 overflow-x-auto">
            {party?.reactions.map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSendReaction(r.emoji)}
                className="px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-90"
              >
                <span>{r.emoji}</span>
                <span className="text-[10px] text-[var(--muted)]">{r.count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Chat Stream (Rate-Limited, Text Only) */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3 min-h-[220px] max-h-[300px]">
          {party?.chatMessages.map(msg => {
            const isMe = user?.id === msg.userId;
            return (
              <div key={msg.id} className={`flex items-start gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-3 rounded-2xl max-w-sm text-xs leading-relaxed space-y-1 ${
                  isMe ? 'bg-[var(--accent)] text-slate-950 font-medium' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--text)]'
                }`}>
                  <div className="flex items-center justify-between gap-3 text-[10px] font-mono opacity-80">
                    <span className="font-bold">@{msg.username}</span>
                    <span>{new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p>{msg.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={chatBottomRef} />
        </div>

        {/* Chat Composer */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--card)]/50">
          {!user ? (
            <p className="text-xs text-[var(--muted)] text-center">
              Please sign in to react and chat with the listening party collective.
            </p>
          ) : (
            <form onSubmit={handleSendChat} className="flex items-center gap-2">
              <input
                type="text"
                placeholder={rateLimitTimer > 0 ? `Please wait ${rateLimitTimer}s...` : "Say something about this release..."}
                disabled={rateLimitTimer > 0}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-[var(--surface)] border border-[var(--border)] rounded-xl text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || rateLimitTimer > 0 || isSendingChat}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-slate-950 font-bold text-xs hover:bg-[var(--accent-hover)] transition-all cursor-pointer disabled:opacity-40"
              >
                <Send size={14} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
