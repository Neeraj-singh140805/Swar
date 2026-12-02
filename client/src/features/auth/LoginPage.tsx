import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldCheck, Eye, EyeOff, Lock, User as UserIcon, Music2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { MusicianProfile } from '../../../../shared/types';
import { DemoAudioUploader } from './components/DemoAudioUploader';

type AuthMode = 'user' | 'admin';
type LoginStep = 'CREDENTIALS' | 'DEMO_AUDIO';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login: authLogin, refreshUser } = useAuth();
  const [mode, setMode] = useState<AuthMode>('user');
  const [loginStep, setLoginStep] = useState<LoginStep>('CREDENTIALS');
  const [signedInProfile, setSignedInProfile] = useState<MusicianProfile | null>(null);

  // User Mode State
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showUserPassword, setShowUserPassword] = useState(false);

  // Admin Mode State
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminSecretKey, setAdminSecretKey] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showAdminSecretKey, setShowAdminSecretKey] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleModeChange = (newMode: AuthMode) => {
    setMode(newMode);
    setLoginStep('CREDENTIALS');
    setError(null);
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!emailOrUsername.trim() || !password) {
      setError('Invalid credentials');
      return;
    }

    setLoading(true);
    try {
      const data = await authLogin(emailOrUsername.trim(), password);
      setSignedInProfile(data.profile || null);
      setLoginStep('DEMO_AUDIO');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const existingDemoTrack = signedInProfile?.portfolio?.find(p => p.type === 'AUDIO' && p.url) || null;

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // All three credentials are required
    if (!adminName.trim() || !adminPassword || !adminSecretKey) {
      setError('Invalid credentials');
      return;
    }

    setLoading(true);
    try {
      await api.adminLogin(adminName.trim(), adminPassword, adminSecretKey);
      navigate('/admin');
    } catch (err: any) {
      // Always show generic error unless it is a lockout notice
      const msg = err.message || '';
      if (msg.includes('locked') || msg.includes('Too many failed attempts')) {
        setError(msg);
      } else {
        setError('Invalid credentials');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-swar-bg text-swar-text flex items-center justify-center p-4 py-12 transition-colors duration-300">
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-swar-surface border border-swar-brass/40 text-swar-brass flex items-center justify-center font-devanagari font-black text-2xl shadow-studio-sm group-hover:scale-105 transition-transform">
              स्वर
            </div>
            <span className="font-serif text-2xl font-black text-swar-text tracking-wide">SWAR</span>
          </Link>
          
          <div className="flex items-center justify-center gap-2">
            {mode === 'admin' && (
              <ShieldCheck size={24} className="text-swar-marigold inline-block" />
            )}
            {mode === 'user' && loginStep === 'DEMO_AUDIO' && (
              <Music2 size={24} className="text-swar-marigold inline-block" />
            )}
            <h2 className="font-serif text-3xl font-bold text-swar-text tracking-tight">
              {mode === 'admin'
                ? 'Admin Sign In'
                : loginStep === 'DEMO_AUDIO'
                  ? (existingDemoTrack ? 'Your Demo Audio' : 'Add Your Demo Audio')
                  : 'Sign In to SWAR'}
            </h2>
          </div>

          <p className="text-xs text-swar-muted font-sans max-w-xs mx-auto">
            {mode === 'admin' 
              ? 'Authorized platform owner credentials required for administrative access.'
              : loginStep === 'DEMO_AUDIO'
                ? (existingDemoTrack
                  ? `Welcome back, ${signedInProfile?.fullName || 'Artist'}. Keep your current demo or upload a new audio file.`
                  : `Welcome back, ${signedInProfile?.fullName || 'Artist'}! Upload a demo audio file so musicians can hear your real sound.`)
                : 'Enter your registered artist credentials to access your collective account.'}
          </p>
        </div>

        {/* Segmented Mode Toggle */}
        {loginStep === 'CREDENTIALS' && (
        <div className="p-1 bg-swar-surface border border-swar-border rounded-xl flex items-center shadow-xs">
          <button
            type="button"
            onClick={() => handleModeChange('user')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'user'
                ? 'bg-swar-card text-swar-text shadow-xs border border-swar-border'
                : 'text-swar-muted hover:text-swar-text'
            }`}
          >
            <UserIcon size={14} />
            <span>User</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('admin')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'admin'
                ? 'bg-swar-card text-swar-marigold shadow-xs border border-swar-marigold/30'
                : 'text-swar-muted hover:text-swar-text'
            }`}
          >
            <ShieldCheck size={14} className={mode === 'admin' ? 'text-swar-marigold' : ''} />
            <span>Admin</span>
          </button>
        </div>
        )}

        {/* Card Form */}
        <div className={`bg-swar-card rounded-2xl border p-6 shadow-xs space-y-5 transition-all duration-300 ${
          mode === 'admin' ? 'border-swar-marigold/30 ring-1 ring-swar-marigold/20' : 'border-swar-border'
        }`}>
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs flex items-center gap-2 animate-fadeIn">
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'user' ? (
            loginStep === 'DEMO_AUDIO' ? (
              <DemoAudioUploader
                initialGenre={signedInProfile?.genres?.[0] || 'Indie'}
                existingTrack={existingDemoTrack}
                submitLabel="Upload Demo & Enter SWAR"
                skipLabel={existingDemoTrack ? 'Skip' : 'Skip for now'}
                onUploaded={async () => {
                  await refreshUser();
                  navigate('/explore');
                }}
                onSkip={() => {
                  navigate('/explore');
                }}
              />
            ) : (
            /* --- User Login Form --- */
            <form onSubmit={handleUserSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="e.g. artist@swar.music or username"
                    value={emailOrUsername}
                    onChange={(e) => setEmailOrUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-marigold transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-sans font-medium text-swar-muted">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <input
                    type={showUserPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your account password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowUserPassword(!showUserPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-swar-muted hover:text-swar-text cursor-pointer"
                  >
                    {showUserPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 px-4 font-bold rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
                <ArrowRight size={14} />
              </button>
            </form>
            )
          ) : (
            /* --- Admin Login Form --- */
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="flex items-center justify-between p-2.5 bg-swar-marigold/10 border border-swar-marigold/20 rounded-xl text-xs text-swar-marigold">
                <span className="flex items-center gap-1.5 font-medium">
                  <Lock size={13} />
                  Owner Verification Terminal
                </span>
                <span className="text-[10px] uppercase font-mono tracking-wider opacity-80">2h Session</span>
              </div>

              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Admin Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Configured admin username"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text placeholder:text-swar-muted/60 focus:outline-none focus:border-swar-marigold transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    required
                    autoComplete="off"
                    placeholder="Owner access password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-swar-muted hover:text-swar-text cursor-pointer"
                  >
                    {showAdminPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-sans font-medium text-swar-muted mb-1.5">
                  Special Secret Key
                </label>
                <div className="relative">
                  <input
                    type={showAdminSecretKey ? 'text' : 'password'}
                    required
                    autoComplete="off"
                    placeholder="Platform owner secret passphrase"
                    value={adminSecretKey}
                    onChange={(e) => setAdminSecretKey(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminSecretKey(!showAdminSecretKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-swar-muted hover:text-swar-text cursor-pointer"
                  >
                    {showAdminSecretKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 px-4 font-bold rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck size={14} className="text-swar-brass" />
                <span>{loading ? 'Verifying Security Tokens...' : 'Authorize Admin Session'}</span>
              </button>

              <p className="text-[11px] text-center text-swar-muted font-sans">
                To update credentials, run <code className="px-1 py-0.5 rounded bg-swar-surface border border-swar-border font-mono text-[10px]">npm run admin:setup</code> in terminal.
              </p>
            </form>
          )}
        </div>

        {/* Footer Link (Normal User Join) */}
        {mode === 'user' && loginStep === 'CREDENTIALS' && (
          <p className="text-center text-xs text-swar-muted font-sans">
            Don't have an account yet?{' '}
            <Link to="/signup" className="text-swar-marigold font-semibold hover:underline">
              Join the Collective
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};
