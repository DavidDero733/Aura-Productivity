import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, Timer, Notebook, Palette, Moon, Sun, Leaf, Cpu, LogOut, Activity, Settings } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { cn } from '../lib/utils';
import { ThemeMode } from '../types';
import { motion } from 'motion/react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();

  const themes: { id: ThemeMode; icon: React.ReactNode; label: string }[] = [
    { id: 'midnight', icon: <Moon size={16} />, label: 'Midnight' },
    { id: 'zen', icon: <Leaf size={16} />, label: 'Zen' },
    { id: 'cyber', icon: <Cpu size={16} />, label: 'Cyber' },
    { id: 'minimal', icon: <Sun size={16} />, label: 'Minimal' },
  ];

  return (
    <div className="flex items-center gap-2 p-2 bg-[var(--muted)] rounded-full border border-[var(--border)]">
      {themes.map((t) => (
        <button
          key={t.id}
          onClick={() => setTheme(t.id)}
          className={cn(
            "p-2 rounded-full transition-all duration-300 flex items-center justify-center",
            theme === t.id 
              ? "bg-[var(--accent)] text-[var(--accent-fg)] scale-110 shadow-lg" 
              : "text-[var(--muted-fg)] hover:text-[var(--fg)] hover:bg-[var(--border)]"
          )}
          title={t.label}
        >
          {t.icon}
        </button>
      ))}
    </div>
  );
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--bg)] flex flex-col h-auto md:h-screen sticky top-0 z-10">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--accent-fg)] font-bold">
            A
          </div>
          <h1 className="text-xl font-bold tracking-tight">Aura</h1>
        </div>

        <nav className="flex-1 px-4 py-4 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-x-visible">
          <NavItem to="/" icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <NavItem to="/tasks" icon={<CheckSquare size={20} />} label="Tasks" />
          <NavItem to="/focus" icon={<Timer size={20} />} label="Focus" />
          <NavItem to="/habits" icon={<Activity size={20} />} label="Habits" />
          <NavItem to="/notes" icon={<Notebook size={20} />} label="Notes" />
          <NavItem to="/settings" icon={<Settings size={20} />} label="Settings" />
        </nav>

        <div className="px-6 py-4 flex-col gap-4 hidden md:flex">
          <ThemeSwitcher />
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-500/10 transition-colors font-medium text-sm"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
        
        {/* Mobile footer */}
        <div className="p-4 md:hidden border-t border-[var(--border)] flex items-center justify-between gap-4">
          <ThemeSwitcher />
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="p-6 md:p-12 max-w-6xl mx-auto"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
};

const NavItem = ({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium whitespace-nowrap",
        isActive 
          ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-md translate-x-1" 
          : "text-[var(--muted-fg)] hover:text-[var(--fg)] hover:bg-[var(--muted)]"
      )}
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
};
