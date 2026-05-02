import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Timer as TimerIcon, Coffee, Brain, Terminal, Settings2, X, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../components/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface FocusMode {
  id: 'pomodoro' | 'short' | 'long' | 'custom';
  name: string;
  duration: number;
  icon: React.ReactNode;
  color: string;
}

const DEFAULT_MODES: FocusMode[] = [
  { id: 'pomodoro', name: 'Focus', duration: 25 * 60, icon: <Brain size={20} />, color: '#6366f1' },
  { id: 'short', name: 'Break', duration: 5 * 60, icon: <Coffee size={20} />, color: '#10b981' },
  { id: 'long', name: 'Rest', duration: 15 * 60, icon: <TimerIcon size={20} />, color: '#f59e0b' },
  { id: 'custom', name: 'Custom', duration: 10 * 60, icon: <Terminal size={20} />, color: '#8b5cf6' },
];

const Focus = () => {
  const { user, profile } = useAuth();
  const [modes, setModes] = useState<FocusMode[]>(DEFAULT_MODES);
  const [activeModeId, setActiveModeId] = useState<'pomodoro' | 'short' | 'long' | 'custom'>('pomodoro');
  const [timeLeft, setTimeLeft] = useState(DEFAULT_MODES[0].duration);
  const [isActive, setIsActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [tempDurations, setTempDurations] = useState({ pomodoro: 25, short: 5, long: 15, custom: 10 });
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const activeMode = modes.find(m => m.id === activeModeId) || modes[0];

  useEffect(() => {
    if (profile?.settings?.timerDurations) {
      const { pomodoro, short, long, custom } = profile.settings.timerDurations as any;
      setModes(prev => prev.map(m => {
        if (m.id === 'pomodoro') return { ...m, duration: pomodoro * 60 };
        if (m.id === 'short') return { ...m, duration: short * 60 };
        if (m.id === 'long') return { ...m, duration: long * 60 };
        if (m.id === 'custom') return { ...m, duration: (custom || 10) * 60 };
        return m;
      }));
      setTempDurations({ pomodoro, short, long, custom: custom || 10 });
    }
  }, [profile]);

  useEffect(() => {
    setTimeLeft(activeMode.duration);
    setIsActive(false);
  }, [activeModeId, modes]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(activeMode.duration);
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        'settings.timerDurations': tempDurations
      });
      setShowSettings(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/settings`);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((activeMode.duration - timeLeft) / activeMode.duration) * 100;

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-12 relative">
      <header className="text-center space-y-2">
        <h2 className="text-4xl font-bold tracking-tight">Focus Flow</h2>
        <p className="text-[var(--muted-fg)]">Enter the state of deep intent.</p>
      </header>

      <div className="absolute top-0 right-0">
        <button 
          onClick={() => setShowSettings(true)}
          className="p-3 rounded-full bg-[var(--muted)] border border-[var(--border)] text-[var(--muted-fg)] hover:text-[var(--fg)] transition-all"
        >
          <Settings2 size={20} />
        </button>
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute z-50 bg-[var(--card)] border border-[var(--border)] p-8 rounded-3xl shadow-2xl space-y-6 w-full max-w-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Timer Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-[var(--muted-fg)] hover:text-[var(--fg)]">
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              {(['pomodoro', 'short', 'long', 'custom'] as const).map(key => (
                <div key={key} className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[var(--muted-fg)]">{key} (mins)</label>
                  <input 
                    type="number"
                    value={tempDurations[key]}
                    onChange={(e) => setTempDurations({ ...tempDurations, [key]: parseInt(e.target.value) || 1 })}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
              ))}
            </div>

            <button 
              onClick={handleSaveSettings}
              className="w-full bg-[var(--accent)] text-[var(--accent-fg)] py-3 rounded-xl font-bold flex items-center justify-center gap-2"
            >
              <Check size={18} />
              Apply Changes
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2 p-1 bg-[var(--muted)] rounded-2xl border border-[var(--border)]">
        {modes.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setActiveModeId(mode.id)}
            className={cn(
              "flex items-center gap-2 px-6 py-2 rounded-xl transition-all font-medium",
              activeModeId === mode.id 
                ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-lg" 
                : "text-[var(--muted-fg)] hover:text-[var(--fg)]"
            )}
          >
            {mode.icon}
            <span>{mode.name}</span>
          </button>
        ))}
      </div>

      <div className="relative w-80 h-80 flex items-center justify-center">
        {/* Simple Progress Ring */}
        <svg className="absolute inset-0 w-full h-full -rotate-90">
          <circle
            cx="160"
            cy="160"
            r="150"
            stroke="var(--muted)"
            strokeWidth="8"
            fill="transparent"
            className="translate-x-[-120px] translate-y-[-120px]"
          />
          <motion.circle
            cx="160"
            cy="160"
            r="150"
            stroke="var(--accent)"
            strokeWidth="8"
            strokeDasharray="942"
            strokeDashoffset={942 - (942 * progress) / 100}
            fill="transparent"
            strokeLinecap="round"
            className="translate-x-[-120px] translate-y-[-120px] transition-all duration-1000"
          />
        </svg>

        <div className="text-center space-y-2 z-10">
          <span className="text-7xl font-black font-mono tracking-tighter">
            {formatTime(timeLeft)}
          </span>
          <p className="uppercase tracking-[0.3em] text-xs font-bold opacity-40">
            {isActive ? 'Flowing' : 'Paused'}
          </p>
          
          <AnimatePresence>
            {activeModeId === 'custom' && !isActive && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="flex items-center justify-center gap-2 mt-4"
              >
                <button 
                  onClick={() => setTimeLeft(Math.max(60, timeLeft - 60))}
                  className="w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center hover:bg-[var(--muted)]"
                >
                  -
                </button>
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Adjust</span>
                <button 
                  onClick={() => setTimeLeft(timeLeft + 60)}
                  className="w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center hover:bg-[var(--muted)]"
                >
                  +
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <button
          onClick={resetTimer}
          className="p-4 rounded-full border border-[var(--border)] text-[var(--muted-fg)] hover:text-[var(--fg)] hover:bg-[var(--muted)] transition-all active:scale-95"
        >
          <RotateCcw size={24} />
        </button>
        <button
          onClick={toggleTimer}
          className="w-20 h-20 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shadow-xl transition-all hover:scale-105 active:scale-95"
        >
          {isActive ? <Pause size={36} fill="currentColor" /> : <Play size={36} fill="currentColor" className="ml-1" />}
        </button>
        <div className="w-14" /> {/* Spacer */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
        <StatCard icon={<Terminal size={18} />} label="Session" value="#01" />
        <StatCard icon={<TimerIcon size={18} />} label="Goal" value={profile?.settings?.focusGoal || "4h 00m"} />
        <StatCard icon={<Brain size={18} />} label="Quality" value="High" />
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="p-4 rounded-2xl bg-[var(--muted)] border border-[var(--border)] flex items-center gap-4">
    <div className="p-2 rounded-lg bg-[var(--bg)] text-[var(--accent)]">
      {icon}
    </div>
    <div>
      <p className="text-[10px] uppercase font-bold tracking-widest text-[var(--muted-fg)]">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  </div>
);

export default Focus;
