import React, { useState, useEffect } from 'react';
import { 
  Megaphone, 
  Send, 
  Users, 
  Bell, 
  CheckCircle2, 
  Clock, 
  Search,
  Filter,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';

export const AnnouncementsView: React.FC = () => {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('ALL');
  const [channel, setChannel] = useState<'NOTIFICATION' | 'BANNER' | 'BOTH'>('BOTH');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetAnnouncements();
      setAnnouncements(data || []);
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    setIsSubmitting(true);
    try {
      await api.adminCreateAnnouncement({
        title: title.trim(),
        body: body.trim(),
        audience,
        channel
      });
      setStatusMsg({ type: 'success', text: 'Announcement successfully broadcast to artists!' });
      setTitle('');
      setBody('');
      loadAnnouncements();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to dispatch announcement' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in-50">
      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs font-semibold ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' 
            : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
        }`}>
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Two Column Layout: Composer & History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Composer Card */}
        <div className="lg:col-span-1 rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-swar-border">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                <Megaphone size={18} />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-swar-text">
                  Compose Broadcast
                </h3>
                <p className="text-xs text-swar-muted">
                  Send system alerts and notices to artists
                </p>
              </div>
            </div>

            <form onSubmit={handleSend} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">
                  Headline / Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Stage Season 2 Launches This Friday"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-swar-muted mb-1.5">
                  Message Body *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detail changes, stem pack downloads, or community events..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1.5">Target Audience</label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-medium focus:outline-none focus:border-swar-marigold"
                  >
                    <option value="ALL">All Musicians</option>
                    <option value="CLASSICAL">Classical Artists</option>
                    <option value="INDIE">Indie Musicians</option>
                    <option value="CHALLENGE_PARTICIPANTS">Challenge Entrants</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-swar-muted mb-1.5">Delivery Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as any)}
                    className="w-full px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-medium focus:outline-none focus:border-swar-marigold"
                  >
                    <option value="BOTH">Banner & In-App</option>
                    <option value="NOTIFICATION">In-App Notification</option>
                    <option value="BANNER">Top Site Banner</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-swar-accent text-slate-950 rounded-xl text-xs font-bold hover:bg-swar-accent-hover flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                <Send size={14} />
                <span>{isSubmitting ? 'Dispatching...' : 'Broadcast Announcement'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* History Table */}
        <div className="lg:col-span-2 rounded-2xl bg-swar-card border border-swar-border p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-swar-border">
              <div>
                <h3 className="font-serif font-bold text-base text-swar-text">
                  Broadcast History
                </h3>
                <p className="text-xs text-swar-muted">
                  Log of previously dispatched notifications and site banners
                </p>
              </div>
              <span className="text-xs font-mono text-swar-muted font-bold">
                {announcements.length} sent
              </span>
            </div>

            <div className="divide-y divide-swar-border/60">
              {loading ? (
                <p className="py-12 text-center text-xs text-swar-muted">Loading history...</p>
              ) : announcements.length === 0 ? (
                <p className="py-12 text-center text-xs text-swar-muted">No announcements broadcast yet.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-swar-text">{a.title}</span>
                      <span className="text-[10px] font-mono text-swar-muted">
                        {new Date(a.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-swar-muted line-clamp-2">{a.body}</p>
                    <div className="flex items-center gap-2 pt-1 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-swar-surface border border-swar-border text-swar-muted">
                        Audience: {a.audience}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-swar-surface border border-swar-border text-swar-marigold font-bold">
                        Channel: {a.channel}
                      </span>
                      <span className="text-swar-muted ml-auto">
                        <strong>{a.readCount || 0}</strong> read
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
