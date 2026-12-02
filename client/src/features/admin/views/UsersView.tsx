import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  CheckCircle2, 
  ShieldAlert, 
  UserCheck, 
  UserX, 
  Trash2, 
  RotateCcw, 
  Download, 
  MessageSquare, 
  ExternalLink,
  ChevronRight,
  Clock,
  Sparkles,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';
import { RightDrawer } from '../components/RightDrawer';

export const UsersView: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [disciplineFilter, setDisciplineFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // User Detail Drawer
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userDetail, setUserDetail] = useState<any | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [newAdminNote, setNewAdminNote] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetUsers({
        query: searchQuery || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        discipline: disciplineFilter === 'ALL' ? undefined : disciplineFilter
      });
      setUsers(Array.isArray(data) ? data : data.users || []);
    } catch (err: any) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, disciplineFilter]);

  const handleOpenDetail = async (userRecord: any) => {
    const user = userRecord.user || userRecord;
    setSelectedUser(user);
    setIsDetailLoading(true);
    try {
      const detail = await api.adminGetUserDetail(user.id);
      setUserDetail(detail);
    } catch (err) {
      console.error('Failed to get user detail:', err);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleToggleVerify = async (userId: string) => {
    try {
      const res = await api.adminToggleVerifyUser(userId);
      setStatusMsg({ type: 'success', text: `Verified artist status ${res.verified ? 'granted' : 'revoked'}.` });
      loadUsers();
      if (selectedUser?.id === userId) {
        handleOpenDetail({ user: { ...selectedUser, isVerified: res.verified } });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  const handleToggleSuspend = async (userId: string) => {
    try {
      const res = await api.adminSuspendUser(userId);
      setStatusMsg({ type: 'success', text: `Account has been ${res.suspended ? 'suspended' : 'reactivated'}.` });
      loadUsers();
      if (selectedUser?.id === userId) {
        handleOpenDetail({ user: { ...selectedUser, isSuspended: res.suspended } });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  const handleResetProfile = async (userId: string) => {
    if (!window.confirm('Reset this user profile bio and custom fields to default?')) return;
    try {
      await api.adminResetUser(userId);
      setStatusMsg({ type: 'success', text: 'Profile content has been reset.' });
      loadUsers();
      if (selectedUser?.id === userId) {
        handleOpenDetail({ user: selectedUser });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!window.confirm(`Permanently delete @${username}? This action cannot be undone.`)) return;
    try {
      await api.adminDeleteUser(userId);
      setStatusMsg({ type: 'success', text: `Account @${username} deleted permanently.` });
      setSelectedUser(null);
      loadUsers();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Action failed' });
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminNote.trim() || !selectedUser) return;
    try {
      await api.adminAddUserNote(selectedUser.id, newAdminNote.trim());
      setNewAdminNote('');
      setStatusMsg({ type: 'success', text: 'Internal admin note recorded.' });
      handleOpenDetail({ user: selectedUser });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save note' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50">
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

      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-swar-card border border-swar-border rounded-2xl">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-swar-muted" />
          <input
            type="text"
            placeholder="Search artists by name, username, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text font-medium focus:outline-none focus:border-swar-marigold cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>

          <button
            type="button"
            onClick={() => api.adminExportCsv('users')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-swar-surface border border-swar-border text-xs font-medium text-swar-text hover:border-swar-marigold/50 transition-colors cursor-pointer"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-swar-card border border-swar-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-swar-text">
            <thead className="bg-swar-surface/60 border-b border-swar-border font-mono text-[11px] text-swar-muted uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Musician</th>
                <th className="px-4 py-3.5">Discipline / City</th>
                <th className="px-4 py-3.5">Points & Tier</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-swar-border/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    Loading artists...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-swar-muted">
                    No musicians found matching the query.
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const u = item.user || item;
                  const prof = item.profile || {};
                  return (
                    <tr key={u.id} className="hover:bg-swar-surface/40 transition-colors">
                      <td className="px-5 py-4 min-w-[200px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-swar-surface border border-swar-border flex items-center justify-center font-bold text-xs text-swar-marigold shrink-0">
                            {(u.fullName || u.username || 'U').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-swar-text truncate">{u.fullName || u.username}</span>
                              {u.isVerified && (
                                <CheckCircle2 size={13} className="text-emerald-500 fill-emerald-500/20 shrink-0" />
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-swar-muted block truncate">@{u.username}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-medium">{prof.profession || prof.discipline || 'Artist'}</span>
                        <span className="text-[11px] text-swar-muted block">{prof.location || 'India'}</span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap font-mono text-xs">
                        <span className="text-swar-marigold font-bold">{prof.points || u.points || 0} pts</span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        {u.isSuspended ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                            SUSPENDED
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            ACTIVE
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap font-mono text-[11px] text-swar-muted">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Recent'}
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(item)}
                            className="px-2.5 py-1 rounded-lg bg-swar-surface border border-swar-border text-swar-text hover:border-swar-marigold/50 text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <span>Profile</span>
                            <ChevronRight size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Detail Slide-over Drawer */}
      <RightDrawer
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.fullName || selectedUser?.username || 'Artist Profile'}
        description={`@${selectedUser?.username} • ${selectedUser?.email || ''}`}
        width="max-w-xl"
      >
        {isDetailLoading ? (
          <div className="py-16 text-center text-xs text-swar-muted">
            Loading artist file...
          </div>
        ) : (
          <div className="space-y-6 text-xs text-swar-text">
            {/* Action Badges Row */}
            <div className="p-4 rounded-xl bg-swar-surface border border-swar-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleVerify(selectedUser.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    selectedUser?.isVerified
                      ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                      : 'bg-swar-card border border-swar-border text-swar-muted hover:text-swar-text'
                  }`}
                >
                  <CheckCircle2 size={14} />
                  <span>{selectedUser?.isVerified ? 'Verified Artist' : 'Grant Verified Badge'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSuspend(selectedUser.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    selectedUser?.isSuspended
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-500/15 text-rose-500 border border-rose-500/30 hover:bg-rose-500/25'
                  }`}
                >
                  {selectedUser?.isSuspended ? <UserCheck size={14} /> : <UserX size={14} />}
                  <span>{selectedUser?.isSuspended ? 'Unsuspend' : 'Suspend Account'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResetProfile(selectedUser.id)}
                  className="p-2 rounded-lg text-swar-muted hover:text-swar-text hover:bg-swar-card border border-swar-border cursor-pointer"
                  title="Reset profile bio/links"
                >
                  <RotateCcw size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteUser(selectedUser.id, selectedUser.username)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 cursor-pointer"
                  title="Delete spam account"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Profile Overview */}
            <div className="space-y-3">
              <h4 className="font-serif font-bold text-sm text-swar-text">Profile Information</h4>
              <div className="grid grid-cols-2 gap-3 p-3 bg-swar-surface/60 rounded-xl border border-swar-border">
                <div>
                  <span className="text-[11px] text-swar-muted">Discipline</span>
                  <p className="font-semibold">{userDetail?.profile?.profession || 'Independent Musician'}</p>
                </div>
                <div>
                  <span className="text-[11px] text-swar-muted">Location</span>
                  <p className="font-semibold">{userDetail?.profile?.location || 'India'}</p>
                </div>
                <div>
                  <span className="text-[11px] text-swar-muted">Leaderboard Points</span>
                  <p className="font-mono font-bold text-swar-marigold">{userDetail?.points || 0} pts</p>
                </div>
                <div>
                  <span className="text-[11px] text-swar-muted">Security Role</span>
                  <p className="font-mono font-semibold text-swar-text">USER (Musician)</p>
                </div>
              </div>
            </div>

            {/* Submissions & Collabs */}
            <div className="space-y-3">
              <h4 className="font-serif font-bold text-sm text-swar-text">Submissions & Entries</h4>
              {(!userDetail?.entries || userDetail.entries.length === 0) ? (
                <p className="text-swar-muted italic">No contest entries submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {userDetail.entries.map((e: any) => (
                    <div key={e.id} className="p-2.5 rounded-lg bg-swar-surface border border-swar-border flex justify-between items-center">
                      <span className="font-medium truncate">{e.title}</span>
                      <span className="font-mono text-swar-marigold font-bold">{e.votesCount || 0} votes</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Internal Admin Notes */}
            <div className="space-y-3 pt-3 border-t border-swar-border">
              <h4 className="font-serif font-bold text-sm text-swar-text flex items-center gap-1.5">
                <MessageSquare size={14} className="text-swar-marigold" />
                <span>Internal Admin Notes (Append-Only)</span>
              </h4>

              <div className="space-y-2 max-h-40 overflow-y-auto">
                {(!userDetail?.notes || userDetail.notes.length === 0) ? (
                  <p className="text-swar-muted italic">No admin notes logged for this artist.</p>
                ) : (
                  userDetail.notes.map((n: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-swar-surface border border-swar-border text-xs">
                      <p className="text-swar-text">{n.note}</p>
                      <div className="flex items-center justify-between text-[10px] font-mono text-swar-muted mt-1 pt-1 border-t border-swar-border/40">
                        <span>By {n.author}</span>
                        <span>{new Date(n.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddNote} className="flex gap-2 mt-2">
                <input
                  type="text"
                  placeholder="Add confidential admin note..."
                  value={newAdminNote}
                  onChange={(e) => setNewAdminNote(e.target.value)}
                  className="flex-1 px-3 py-2 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
                />
                <button
                  type="submit"
                  disabled={!newAdminNote.trim()}
                  className="px-3.5 py-2 bg-swar-accent text-slate-950 rounded-xl text-xs font-bold hover:bg-swar-accent-hover disabled:opacity-40 cursor-pointer"
                >
                  Save
                </button>
              </form>
            </div>
          </div>
        )}
      </RightDrawer>
    </div>
  );
};
