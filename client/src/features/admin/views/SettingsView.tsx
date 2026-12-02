import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Lock, 
  Server,
  X
} from 'lucide-react';
import { api } from '../../../lib/api';

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    platformName: 'SWAR',
    maintenanceMode: false,
    rulesText: 'All music uploaded must be original compositions or legally licensed recordings.',
    votingRules: {
      oneVotePerAccount: true,
      minAccountAgeHours: 24,
      rateLimitPerHour: 10
    },
    limits: {
      maxFileSizeMb: 50,
      maxAudioDurationSec: 360
    }
  });

  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetSettings();
      if (data) setSettings(data);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.adminUpdateSettings(settings);
      setStatusMsg({ type: 'success', text: 'System settings saved and live in production.' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save settings' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in-50 max-w-4xl">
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

      <div>
        <h3 className="font-serif text-lg font-bold text-swar-text">
          System & Policy Settings
        </h3>
        <p className="text-xs text-swar-muted">
          Global platform constraints, fraud prevention rules, and maintenance toggles
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Maintenance Mode Card */}
        <div className="p-6 rounded-2xl bg-swar-card border border-swar-border shadow-xs flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-sm text-swar-text">Maintenance Mode</span>
              {settings.maintenanceMode && (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500 text-black">
                  ACTIVE
                </span>
              )}
            </div>
            <p className="text-xs text-swar-muted mt-1">
              Temporarily lock user submissions and logins for database migrations or upgrades.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={!!settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-swar-surface peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
          </label>
        </div>

        {/* Voting & Anti-Fraud Guardrails */}
        <div className="p-6 rounded-2xl bg-swar-card border border-swar-border shadow-xs space-y-4">
          <div className="pb-3 border-b border-swar-border flex items-center gap-2">
            <ShieldCheck size={18} className="text-swar-marigold" />
            <h4 className="font-serif font-bold text-sm text-swar-text">
              Voting & Anti-Fraud Guardrails
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-swar-muted mb-1.5">
                Minimum Account Age to Vote (Hours)
              </label>
              <input
                type="number"
                value={settings.votingRules?.minAccountAgeHours || 24}
                onChange={(e) => setSettings({
                  ...settings,
                  votingRules: {
                    ...settings.votingRules,
                    minAccountAgeHours: parseInt(e.target.value, 10) || 0
                  }
                })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div>
              <label className="block font-medium text-swar-muted mb-1.5">
                Max Votes Allowed Per Musician (Per Hour)
              </label>
              <input
                type="number"
                value={settings.votingRules?.rateLimitPerHour || 10}
                onChange={(e) => setSettings({
                  ...settings,
                  votingRules: {
                    ...settings.votingRules,
                    rateLimitPerHour: parseInt(e.target.value, 10) || 0
                  }
                })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>
          </div>
        </div>

        {/* Upload Limits & Guidelines */}
        <div className="p-6 rounded-2xl bg-swar-card border border-swar-border shadow-xs space-y-4">
          <h4 className="font-serif font-bold text-sm text-swar-text pb-3 border-b border-swar-border">
            Upload & Content Constraints
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-swar-muted mb-1.5">
                Max Submission File Size (MB)
              </label>
              <input
                type="number"
                value={settings.limits?.maxFileSizeMb || 50}
                onChange={(e) => setSettings({
                  ...settings,
                  limits: { ...settings.limits, maxFileSizeMb: parseInt(e.target.value, 10) || 50 }
                })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>

            <div>
              <label className="block font-medium text-swar-muted mb-1.5">
                Max Audio Duration (Seconds)
              </label>
              <input
                type="number"
                value={settings.limits?.maxAudioDurationSec || 360}
                onChange={(e) => setSettings({
                  ...settings,
                  limits: { ...settings.limits, maxAudioDurationSec: parseInt(e.target.value, 10) || 360 }
                })}
                className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-swar-muted mb-1.5">
              Platform Code of Conduct & Copyright Policy
            </label>
            <textarea
              rows={3}
              value={settings.rulesText || ''}
              onChange={(e) => setSettings({ ...settings, rulesText: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-swar-surface border border-swar-border rounded-xl text-xs text-swar-text focus:outline-none focus:border-swar-marigold resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-swar-accent text-slate-950 rounded-xl text-xs font-bold hover:bg-swar-accent-hover transition-all shadow-xs cursor-pointer"
          >
            <Save size={14} />
            <span>{isSaving ? 'Updating...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
