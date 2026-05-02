import React, { useState, useEffect } from 'react';
import { Plus, Check, Flame, Trophy, Trash2, Calendar, Target, Zap, Activity, Heart, Book, Coffee, Brain, Moon, Sun } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthContext';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  setDoc,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { Habit, HabitEntry } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
const ICONS = [
  { name: 'Zap', icon: <Zap size={20} /> },
  { name: 'Activity', icon: <Activity size={20} /> },
  { name: 'Heart', icon: <Heart size={20} /> },
  { name: 'Book', icon: <Book size={20} /> },
  { name: 'Coffee', icon: <Coffee size={20} /> },
  { name: 'Brain', icon: <Brain size={20} /> },
  { name: 'Moon', icon: <Moon size={20} /> },
  { name: 'Sun', icon: <Sun size={20} /> },
];

const Habits = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [entries, setEntries] = useState<HabitEntry[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newHabit, setNewHabit] = useState({ title: '', color: COLORS[0], icon: 'Zap' });
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!user) return;

    const habitsQuery = query(collection(db, 'habits'), where('userId', '==', user.uid));
    const entriesQuery = query(
      collection(db, 'habit_entries'), 
      where('userId', '==', user.uid),
      where('date', '>=', getThirtyDaysAgo())
    );

    const unsubscribeHabits = onSnapshot(habitsQuery, (snapshot) => {
      setHabits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Habit)));
      setLoading(false);
    });

    const unsubscribeEntries = onSnapshot(entriesQuery, (snapshot) => {
      setEntries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HabitEntry)));
    });

    return () => {
      unsubscribeHabits();
      unsubscribeEntries();
    };
  }, [user]);

  function getThirtyDaysAgo() {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  }

  const addHabit = async () => {
    if (!user || !newHabit.title.trim()) return;
    try {
      await addDoc(collection(db, 'habits'), {
        userId: user.uid,
        title: newHabit.title,
        color: newHabit.color,
        icon: newHabit.icon,
        streak: 0,
        createdAt: Date.now(),
      });
      setNewHabit({ title: '', color: COLORS[0], icon: 'Zap' });
      setShowAdd(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'habits');
    }
  };

  const toggleHabit = async (habit: Habit) => {
    if (!user) return;
    
    const existingEntry = entries.find(e => e.habitId === habit.id && e.date === today);
    
    try {
      if (existingEntry) {
        // Delete entry and recalculate streak (simplified: just decrement for now, or fetch history)
        await deleteDoc(doc(db, 'habit_entries', existingEntry.id));
        // Note: Real streak recalculation should happen here or on server
        await updateDoc(doc(db, 'habits', habit.id), {
          streak: Math.max(0, habit.streak - 1),
          lastCompleted: 0
        });
      } else {
        // Create entry
        await addDoc(collection(db, 'habit_entries'), {
          userId: user.uid,
          habitId: habit.id,
          date: today,
          timestamp: Date.now()
        });
        
        // Update streak
        await updateDoc(doc(db, 'habits', habit.id), {
          streak: habit.streak + 1,
          lastCompleted: Date.now()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'habit_entries');
    }
  };

  const deleteHabit = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'habits', id));
      // Cleanup entries would be good, but for now we rely on the userId filter
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `habits/${id}`);
    }
  };

  const isCompletedToday = (habitId: string) => entries.some(e => e.habitId === habitId && e.date === today);

  const getIcon = (name: string) => ICONS.find(i => i.name === name)?.icon || <Zap size={20} />;

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-bold tracking-tight">Habit Forge</h2>
          <p className="text-[var(--muted-fg)]">Forging consistency into character.</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-[var(--accent)] text-[var(--accent-fg)] px-6 py-3 rounded-2xl font-bold shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
        >
          <Plus size={20} />
          New Ritual
        </button>
      </header>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-8 bg-[var(--card)] rounded-3xl border border-[var(--border)] shadow-xl space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-widest text-[var(--muted-fg)]">Ritual Name</label>
                <input
                  type="text"
                  placeholder="Morning Meditation..."
                  value={newHabit.title}
                  onChange={e => setNewHabit({...newHabit, title: e.target.value})}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-2xl px-6 py-4 text-xl focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>
              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-widest text-[var(--muted-fg)]">Choose Symbol</label>
                <div className="flex flex-wrap gap-2">
                  {ICONS.map(i => (
                    <button
                      key={i.name}
                      onClick={() => setNewHabit({...newHabit, icon: i.name})}
                      className={cn(
                        "p-4 rounded-xl border transition-all",
                        newHabit.icon === i.name ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]" : "bg-[var(--muted)] border-[var(--border)] text-[var(--muted-fg)]"
                      )}
                    >
                      {i.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-4">
              <div className="flex gap-3">
                {COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewHabit({...newHabit, color: c})}
                    className={cn(
                      "w-10 h-10 rounded-full border-4 transition-all",
                      newHabit.color === c ? "border-[var(--fg)] scale-110 shadow-lg" : "border-transparent"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                <button onClick={() => setShowAdd(false)} className="flex-1 md:flex-none px-6 py-3 rounded-xl font-bold opacity-50 hover:opacity-100 transition-opacity">
                  Cancel
                </button>
                <button 
                  onClick={addHabit}
                  className="flex-1 md:flex-none bg-[var(--fg)] text-[var(--bg)] px-10 py-3 rounded-xl font-bold hover:opacity-90 shadow-lg"
                >
                  Forge Habit
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {habits.map(habit => {
          const completed = isCompletedToday(habit.id);
          return (
            <motion.div
              layout
              key={habit.id}
              className={cn(
                "group relative p-6 rounded-3xl border transition-all duration-500",
                completed 
                  ? "bg-[var(--card)] border-[var(--accent)]/50 shadow-inner" 
                  : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--accent)]/30 shadow-sm"
              )}
            >
              <div className="flex items-center justify-between mb-6">
                <div 
                  className={cn(
                    "p-4 rounded-2xl transition-all duration-500",
                    completed ? "scale-90 opacity-40 grayscale" : "shadow-lg scale-110"
                  )}
                  style={{ backgroundColor: habit.color, color: '#fff' }}
                >
                  {getIcon(habit.icon)}
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-[var(--muted)] rounded-full border border-[var(--border)]">
                  <Flame size={14} className={completed ? "text-orange-500 animate-pulse" : "text-[var(--muted-fg)]"} />
                  <span className="text-xs font-black">{habit.streak}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className={cn(
                    "text-xl font-bold tracking-tight transition-all",
                    completed && "opacity-40 line-through"
                  )}>
                    {habit.title}
                  </h3>
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted-fg)] mt-1">
                    {completed ? 'Consecrated' : 'Awaiting Ritual'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => toggleHabit(habit)}
                    className={cn(
                      "flex-1 mr-4 py-3 rounded-2xl font-black text-sm uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2",
                      completed 
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                        : "bg-[var(--fg)] text-[var(--bg)] hover:scale-[1.02] active:scale-95 shadow-xl"
                    )}
                  >
                    {completed ? <Check size={18} /> : 'Fulfill'}
                  </button>
                  <button 
                    onClick={() => deleteHabit(habit.id)}
                    className="p-3 text-[var(--muted-fg)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-6 flex justify-between gap-1 overflow-hidden h-1.5 rounded-full bg-[var(--muted)]">
                 {[...Array(7)].map((_, i) => {
                    const date = new Date();
                    date.setDate(date.getDate() - (6 - i));
                    const dateStr = date.toISOString().split('T')[0];
                    const done = entries.some(e => e.habitId === habit.id && e.date === dateStr);
                    return (
                      <div 
                        key={i} 
                        className={cn("flex-1 rounded-full", done ? "bg-[var(--accent)]" : "bg-[var(--border)]")} 
                        title={dateStr}
                      />
                    );
                 })}
              </div>
            </motion.div>
          );
        })}
      </div>

      {loading && habits.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 rounded-3xl bg-[var(--muted)] animate-pulse" />
          ))}
        </div>
      )}

      {!loading && habits.length === 0 && !showAdd && (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
          <Trophy size={64} />
          <div>
            <h3 className="text-2xl font-bold">Forge Your Destiny</h3>
            <p>Every legendary ritual begins with a single act.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Habits;
