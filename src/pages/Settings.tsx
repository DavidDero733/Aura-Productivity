import React, { useState, useEffect } from 'react';
import { 
  User, 
  Monitor, 
  Bell, 
  Shield, 
  Save, 
  Camera, 
  Moon, 
  Sun, 
  Check, 
  Smartphone,
  Quote,
  LayoutGrid,
  Cpu
} from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

const Settings = () => {
  const { user, profile } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Local state for settings to avoid immediate DB sync on every keystroke
  const [localProfile, setLocalProfile] = useState({
    displayName: '',
    notifications: true,
    compactMode: false,
    showQuotes: true,
    focusGoal: 'Focus on the now.',
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15
  });

  useEffect(() => {
    if (profile) {
      setLocalProfile({
        displayName: profile.displayName || '',
        notifications: profile.settings?.notifications ?? true,
        compactMode: profile.settings?.compactMode ?? false,
        showQuotes: profile.settings?.showQuotes ?? true,
        focusGoal: profile.settings?.focusGoal || '',
        pomodoro: profile.settings?.timerDurations?.pomodoro ?? 25,
        shortBreak: profile.settings?.timerDurations?.short ?? 5,
        longBreak: profile.settings?.timerDurations?.long ?? 15
      });
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: localProfile.displayName,
        'settings.notifications': localProfile.notifications,
        'settings.compactMode': localProfile.compactMode,
        'settings.showQuotes': localProfile.showQuotes,
        'settings.focusGoal': localProfile.focusGoal,
        'settings.timerDurations': {
          pomodoro: localProfile.pomodoro,
          short: localProfile.shortBreak,
          long: localProfile.longBreak
        }
      });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAccountData = async () => {
    if (!confirm('This will wipe all your tasks, notes, and habits. Your account will remain, but data will be purged. Proceed?')) return;
    // Logic for purging would go here (batch deletes)
    alert('Purge sequence initiated (Simulation)');
  };

  const Section = ({ title, icon, children, variant = 'default' }: { title: string, icon: React.ReactNode, children: React.ReactNode, variant?: 'default' | 'danger' }) => (
    <section className="space-y-6">
      <div className="flex items-center gap-3 px-2">
        <div className={cn(
          "p-2 rounded-xl",
          variant === 'danger' ? "bg-red-500 text-white" : "bg-[var(--accent)] text-[var(--accent-fg)]"
        )}>
          {icon}
        </div>
        <h3 className={cn("text-xl font-bold tracking-tight", variant === 'danger' && "text-red-500")}>
          {title}
        </h3>
      </div>
      <div className={cn(
        "bg-[var(--card)] rounded-3xl border overflow-hidden shadow-sm",
        variant === 'danger' ? "border-red-500/20" : "border-[var(--border)]"
      )}>
        {children}
      </div>
    </section>
  );

  const SettingRow = ({ label, description, children }: { label: string, description?: string, children: React.ReactNode }) => (
    <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] last:border-0">
      <div>
        <p className="font-bold">{label}</p>
        {description && <p className="text-sm text-[var(--muted-fg)]">{description}</p>}
      </div>
      <div className="flex items-center gap-4">
        {children}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-bold tracking-tight">System Core</h2>
          <p className="text-[var(--muted-fg)]">Configure your digital existence.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={cn(
            "fixed bottom-8 right-8 md:static bg-[var(--fg)] text-[var(--bg)] px-8 py-3 rounded-2xl font-bold shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2 z-50",
            showSuccess && "bg-emerald-500 text-white"
          )}
        >
          {showSuccess ? <Check size={20} /> : <Save size={20} />}
          {isSaving ? 'Synchronizing...' : showSuccess ? 'Saved' : 'Save Adjustments'}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-12">
        {/* Profile Section */}
        <Section title="Identity" icon={<User size={20} />}>
          <div className="p-8 border-b border-[var(--border)] flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative group">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[var(--accent)] shadow-xl mx-auto">
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[var(--muted)] flex items-center justify-center text-2xl font-bold">
                    {profile?.displayName?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <button className="absolute bottom-0 right-0 p-2 bg-[var(--fg)] text-[var(--bg)] rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={14} />
              </button>
            </div>
            <div>
              <p className="text-lg font-bold">{profile?.displayName || 'Anonymous User'}</p>
              <p className="text-sm text-[var(--muted-fg)]">{profile?.email}</p>
            </div>
          </div>
          <SettingRow 
            label="Call Sign" 
            description="Your public-facing identity within the vault."
          >
            <input 
              type="text" 
              value={localProfile.displayName}
              onChange={e => setLocalProfile({...localProfile, displayName: e.target.value})}
              className="bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] w-64 text-right"
              placeholder="Your Name"
            />
          </SettingRow>
        </Section>

        {/* Interface Section */}
        <Section title="Interface" icon={<Monitor size={20} />}>
          <SettingRow 
            label="Compact Grid" 
            description="Reduce visual noise by scaling down UI elements."
          >
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={localProfile.compactMode}
                onChange={e => setLocalProfile({...localProfile, compactMode: e.target.checked})}
              />
              <div className="w-11 h-6 bg-[var(--muted)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
            </label>
          </SettingRow>
          <SettingRow 
            label="Daily Wisdom" 
            description="Show motivational quotes on the dashboard."
          >
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={localProfile.showQuotes}
                onChange={e => setLocalProfile({...localProfile, showQuotes: e.target.checked})}
              />
              <div className="w-11 h-6 bg-[var(--muted)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
            </label>
          </SettingRow>
          <SettingRow 
            label="Neural Ping" 
            description="System-level notifications for task triggers and timers."
          >
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={localProfile.notifications}
                onChange={e => setLocalProfile({...localProfile, notifications: e.target.checked})}
              />
              <div className="w-11 h-6 bg-[var(--muted)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
            </label>
          </SettingRow>
        </Section>

        {/* Productivity Section */}
        <Section title="Cognition" icon={<Shield size={20} />}>
          <SettingRow 
            label="Default Focus Mantra"
            description="The primary target shown on your core dashboard."
          >
            <input 
              type="text" 
              value={localProfile.focusGoal}
              onChange={e => setLocalProfile({...localProfile, focusGoal: e.target.value})}
              className="bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] w-80 text-right"
              placeholder="What is your mission?"
            />
          </SettingRow>
          <div className="p-6 space-y-4">
            <p className="font-bold flex items-center gap-2"><Smartphone size={16} /> Focus Cycles (Pomodoro)</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase opacity-40">Focus (min)</label>
                <input 
                  type="number"
                  value={localProfile.pomodoro}
                  onChange={e => setLocalProfile({...localProfile, pomodoro: parseInt(e.target.value) || 1})}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase opacity-40">Short (min)</label>
                <input 
                  type="number"
                  value={localProfile.shortBreak}
                  onChange={e => setLocalProfile({...localProfile, shortBreak: parseInt(e.target.value) || 1})}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase opacity-40">Long (min)</label>
                <input 
                  type="number"
                  value={localProfile.longBreak}
                  onChange={e => setLocalProfile({...localProfile, longBreak: parseInt(e.target.value) || 1})}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 font-bold"
                />
              </div>
            </div>
          </div>
        </Section>

        <Section title="Diagnostics" icon={<Cpu size={20} />}>
           <div className="p-8 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase opacity-40">System Core</p>
                <p className="text-sm font-bold">Stable (v2.4.0)</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase opacity-40">Neural Link</p>
                <p className="text-sm font-bold text-emerald-500">Encrypted</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase opacity-40">Latency</p>
                <p className="text-sm font-bold">24ms</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase opacity-40">Uptime</p>
                <p className="text-sm font-bold">99.98%</p>
              </div>
           </div>
        </Section>

        {/* Danger Zone */}
        <Section title="Danger Zone" icon={<Shield size={20} />} variant="danger">
           <SettingRow 
            label="Purge Local Cache" 
            description="Clear the internal system cache. This may log you out."
          >
            <button className="px-4 py-2 bg-red-500/10 text-red-500 rounded-xl font-bold border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
              Clear Cache
            </button>
          </SettingRow>
          <SettingRow 
            label="Wipe All Data" 
            description="Irreversibly delete all tasks, notes, habits and history."
          >
            <button 
              onClick={deleteAccountData}
              className="px-4 py-2 bg-red-500 text-white rounded-xl font-bold shadow-lg hover:scale-105 transition-all"
            >
              Exterminate Data
            </button>
          </SettingRow>
        </Section>
      </div>
    </div>
  );
};

export default Settings;
