import React, { useState, useEffect } from 'react';
import { CheckSquare, Timer, Notebook, ArrowUpRight, Clock, Star, Zap, Edit2, Check, Activity, Target } from 'lucide-react';
import { Task, Note, Habit, HabitEntry } from '../types';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthContext';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  limit, 
  orderBy,
  doc,
  updateDoc,
  addDoc
} from 'firebase/firestore';

const Dashboard = () => {
  const { user, profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [entries, setEntries] = useState<HabitEntry[]>([]);
  const [time, setTime] = useState(new Date());
  
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [tempGoal, setTempGoal] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [intention, setIntention] = useState('');
  const [isEditingIntention, setIsEditingIntention] = useState(false);

  useEffect(() => {
    if (profile?.settings?.dailyIntention) {
      setIntention(profile.settings.dailyIntention);
    }
  }, [profile]);

  const [quote, setQuote] = useState<{ text: string, author: string } | null>(null);

  useEffect(() => {
    const quotes = [
      { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
      { text: "It's not that I'm so smart, it's just that I stay with problems longer.", author: "Albert Einstein" },
      { text: "Your mind is for having ideas, not holding them.", author: "David Allen" },
      { text: "The key is not to prioritize what's on your schedule, but to schedule your priorities.", author: "Stephen Covey" },
      { text: "Amateurs sit and wait for inspiration, the rest of us just get up and go to work.", author: "Stephen King" }
    ];
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
  }, []);

  const saveIntention = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        'settings.dailyIntention': intention
      });
      setIsEditingIntention(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/settings`);
    }
  };

  useEffect(() => {
    if (!user) return;

    // Fetch tasks for stats and priority board
    const tasksQ = query(
      collection(db, 'tasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubTasks = onSnapshot(tasksQ, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Task[]);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'tasks'));

    // Fetch notes for recent vault
    const notesQ = query(
      collection(db, 'notes'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(4)
    );

    const unsubNotes = onSnapshot(notesQ, (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Note[]);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'notes'));

    // Habit Momentum Fetching
    const habitsQ = query(collection(db, 'habits'), where('userId', '==', user.uid));
    const entriesQ = query(collection(db, 'habit_entries'), where('userId', '==', user.uid));

    const unsubHabits = onSnapshot(habitsQ, (snapshot) => {
      setHabits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Habit[]);
    });

    const unsubEntries = onSnapshot(entriesQ, (snapshot) => {
      setEntries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as HabitEntry[]);
    });

    const interval = setInterval(() => setTime(new Date()), 1000);
    
    return () => {
      unsubTasks();
      unsubNotes();
      unsubHabits();
      unsubEntries();
      clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    if (profile?.settings?.focusGoal) {
      setTempGoal(profile.settings.focusGoal);
    } else {
      setTempGoal('4h');
    }
  }, [profile]);

  const handleSaveGoal = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        'settings.focusGoal': tempGoal
      });
      setIsEditingGoal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/settings`);
    }
  };

  const handleQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim() || !user || isSavingNote) return;

    setIsSavingNote(true);
    try {
      await addDoc(collection(db, 'notes'), {
        userId: user.uid,
        title: 'Quick Capture',
        content: quickNote,
        color: '#6366f1',
        updatedAt: Date.now()
      });
      setQuickNote('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notes');
    } finally {
      setIsSavingNote(false);
    }
  };

  const getMomentumData = () => {
    const days = 7;
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const habitCount = entries.filter(e => e.date === dateStr).length;
      const taskCount = tasks.filter(t => t.status === 'done' && new Date(t.createdAt).toISOString().split('T')[0] === dateStr).length;
      
      data.push({
        name: d.toLocaleDateString([], { weekday: 'short' }),
        score: (habitCount * 2) + (taskCount * 3),
      });
    }
    return data;
  };

  const stats = [
    { label: 'Active Tasks', value: tasks.filter(t => t.status !== 'done').length, icon: <CheckSquare className="text-blue-500" /> },
    { 
      label: 'Focus Goal', 
      value: profile?.settings?.focusGoal || '4h', 
      icon: <Timer className="text-purple-500" />,
      editable: true 
    },
    { label: 'Saved Thoughts', value: notes.length, icon: <Notebook className="text-emerald-500" /> },
  ];

  const pendingTasks = tasks.filter(t => t.status !== 'done').slice(0, 3);
  const recentNotes = notes.slice(0, 3);

  return (
    <div className="space-y-10 pb-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl md:text-5xl font-black tracking-tighter">System Overview</h2>
          <p className="text-[var(--muted-fg)] mt-2 text-lg">Good day. Your productivity engine is running efficiently.</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-mono font-bold tracking-tighter">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="text-sm font-bold uppercase tracking-widest opacity-40">
            {time.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
      </header>

      <div className="p-4 bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-2xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="w-10 h-10 rounded-full bg-[var(--accent)] flex items-center justify-center text-[var(--accent-fg)] shrink-0 shadow-lg">
            <Target size={20} />
          </div>
          {isEditingIntention ? (
            <input 
              autoFocus
              value={intention}
              onChange={e => setIntention(e.target.value)}
              onBlur={saveIntention}
              onFocus={(e) => e.target.select()}
              onKeyDown={e => e.key === 'Enter' && saveIntention()}
              className="bg-transparent text-lg font-bold outline-none w-full border-b border-[var(--accent)]"
              placeholder="What is your singular target today?"
            />
          ) : (
            <div onClick={() => setIsEditingIntention(true)} className="cursor-pointer group flex-1">
              <p className="text-sm font-bold uppercase tracking-widest opacity-40 mb-0.5">Primary Intention</p>
              <p className="text-lg font-bold group-hover:text-[var(--accent)] transition-colors">
                {intention || 'Tap to set your daily mission...'}
              </p>
            </div>
          )}
        </div>
        <div className="hidden md:flex flex-col items-end shrink-0">
           <span className="text-[10px] font-black uppercase tracking-widest opacity-40">System Logic</span>
           <span className="text-xs font-bold">Singular Focus Engaged</span>
        </div>
      </div>

      {profile?.settings?.showQuotes !== false && quote && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="py-4 text-center border-y border-[var(--border)] border-dashed"
        >
          <p className="text-[var(--muted-fg)] italic text-sm">
            "{quote.text}" — <span className="font-bold not-italic font-mono text-[10px] uppercase">{quote.author}</span>
          </p>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-[2rem] bg-[var(--card)] border border-[var(--border)] relative overflow-hidden group hover:border-[var(--accent)] transition-colors"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              {React.cloneElement(s.icon as React.ReactElement, { size: 120 })}
            </div>
            <div className="relative z-10 flex flex-col h-full">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[var(--muted-fg)] mb-2">{s.label}</p>
              
              {s.editable ? (
                <div className="flex items-center gap-2">
                  <AnimatePresence mode="wait">
                    {isEditingGoal ? (
                      <motion.div 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="flex items-center gap-2"
                      >
                        <input 
                          autoFocus
                          type="text"
                          value={tempGoal}
                          onChange={e => setTempGoal(e.target.value)}
                          className="text-4xl font-black bg-transparent border-b-2 border-[var(--accent)] w-16 text-center outline-none"
                        />
                        <button onClick={handleSaveGoal} className="p-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
                          <Check size={20} />
                        </button>
                      </motion.div>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="flex items-center gap-4"
                      >
                        <p className="text-5xl font-black">{s.value}</p>
                        <button 
                          onClick={() => setIsEditingGoal(true)}
                          className="opacity-0 group-hover:opacity-100 p-2 text-[var(--muted-fg)] hover:text-[var(--accent)] transition-opacity"
                        >
                          <Edit2 size={24} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <p className="text-5xl font-black">{s.value}</p>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Momentum Chart */}
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="p-8 rounded-[2.5rem] bg-[var(--card)] border border-[var(--border)] shadow-xl"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Activity size={20} className="text-emerald-500" />
              Momentum Engine
            </h3>
            <p className="text-xs text-[var(--muted-fg)] uppercase tracking-widest font-bold mt-1">Activity weighted performance (7 days)</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-[var(--muted)] rounded-2xl border border-[var(--border)] text-sm font-black">
            Peak: {Math.max(...getMomentumData().map(d => d.score), 1)}
          </div>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={getMomentumData()}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--muted-fg)', fontSize: 10, fontWeight: 'bold' }}
                dy={10}
              />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'var(--card)', 
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="score" 
                stroke="var(--accent)" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#colorScore)" 
               />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Capture */}
        <section className="lg:col-span-1 space-y-4">
           <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Star size={20} className="text-[var(--accent)]" />
              Quick Capture
            </h3>
          </div>
          <form onSubmit={handleQuickNote} className="p-1 min-h-[160px] bg-[var(--card)] rounded-3xl border border-[var(--border)] focus-within:border-[var(--accent)] transition-colors flex flex-col">
            <textarea
              value={quickNote}
              onChange={e => setQuickNote(e.target.value)}
              placeholder="What's on your mind? (Shift+Enter to save)"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.shiftKey) {
                  e.preventDefault();
                  handleQuickNote(e as any);
                }
              }}
              className="flex-1 p-4 bg-transparent resize-none focus:outline-none text-sm"
            />
            <div className="p-3 flex justify-end">
              <button
                type="submit"
                disabled={!quickNote.trim() || isSavingNote}
                className="bg-[var(--accent)] text-[var(--accent-fg)] px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-50 flex items-center gap-2"
              >
                {isSavingNote ? 'Syncing...' : <>Save Thought <Check size={14} /></>}
              </button>
            </div>
          </form>

          {tasks.some(t => t.dueDate && t.dueDate < Date.now() && t.status !== 'done') && (
            <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/20 text-red-500">
               <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-widest mb-2">
                  <Clock size={14} /> System Alert: Overdue Tasks
               </div>
               <div className="space-y-1">
                 {tasks.filter(t => t.dueDate && t.dueDate < Date.now() && t.status !== 'done').slice(0, 2).map(t => (
                   <p key={t.id} className="text-sm truncate">• {t.title}</p>
                 ))}
               </div>
            </div>
          )}
        </section>

        {/* Priority Board */}
        <section className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Zap size={20} className="text-[var(--accent)]" />
              Priority Board
            </h3>
            <Link to="/tasks" className="text-xs font-bold uppercase tracking-widest flex items-center gap-1 opacity-50 hover:opacity-100 transition-opacity">
              Architect <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {pendingTasks.map((t) => (
              <div key={t.id} className="p-4 rounded-2xl bg-[var(--muted)]/50 border border-[var(--border)] flex items-center justify-between">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className={cn(
                    "w-2 h-2 rounded-full shrink-0",
                    t.priority === 'high' ? 'bg-red-500' : t.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                  )} />
                  <span className="font-medium truncate">{t.title}</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40 shrink-0">{t.priority}</span>
              </div>
            ))}
            {pendingTasks.length === 0 && (
              <div className="p-10 text-center border-2 border-dashed border-[var(--border)] rounded-3xl opacity-30">
                <p>No active blueprints.</p>
              </div>
            )}
          </div>
        </section>

        {/* Latest Thoughts */}
        <section className="lg:col-span-1 space-y-4">
           <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Notebook size={20} className="text-amber-500" />
              Recent Vault
            </h3>
            <Link to="/notes" className="text-xs font-bold uppercase tracking-widest flex items-center gap-1 opacity-50 hover:opacity-100 transition-opacity">
              Vault <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {recentNotes.slice(0, 2).map((n) => (
              <div key={n.id} className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-2 h-28 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                 <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: n.color }} />
                    <h4 className="font-bold truncate">{n.title || 'Untitled'}</h4>
                 </div>
                 <p className="text-sm text-[var(--muted-fg)] line-clamp-2 leading-snug">
                   {n.content || 'Empty note...'}
                 </p>
              </div>
            ))}
             {recentNotes.length === 0 && (
              <div className="p-10 text-center border-2 border-dashed border-[var(--border)] rounded-3xl opacity-30">
                <p>Vault is empty.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Encouragement Footer */}
      <footer className="pt-20 text-center">
        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[var(--accent)]/5 border border-[var(--accent)]/20 text-[var(--accent)] font-medium">
          <Clock size={18} />
          <span>Keep your momentum. Focus is the ultimate multiplier.</span>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;
