import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Clock, CheckSquare } from 'lucide-react';
import { Task } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthContext';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  orderBy,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';

const Tasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [newTask, setNewTask] = useState({ 
    title: '', 
    description: '', 
    priority: 'medium' as Task['priority'], 
    dueDate: '',
    category: ''
  });

  const categories = ['All', ...Array.from(new Set(tasks.map(t => t.category).filter(Boolean))) as string[]];

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(taskData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, [user]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim() || !user) return;

    try {
      await addDoc(collection(db, 'tasks'), {
        userId: user.uid,
        title: newTask.title,
        description: newTask.description,
        status: 'todo',
        priority: newTask.priority,
        category: newTask.category.trim() || 'General',
        createdAt: Date.now(),
        dueDate: newTask.dueDate ? new Date(newTask.dueDate).getTime() : 0
      });
      setNewTask({ title: '', description: '', priority: 'medium', dueDate: '', category: '' });
      setShowAdd(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    if (!user) return;
    const nextStatus: Task['status'] = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo';
    
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: nextStatus
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const filteredTasks = activeCategory === 'All' 
    ? tasks 
    : tasks.filter(t => t.category === activeCategory);

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const statusOrder = { 'doing': 0, 'todo': 1, 'done': 2 };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    return b.createdAt - a.createdAt;
  });

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Task Architect</h2>
          <p className="text-[var(--muted-fg)] mt-1">Structure your productivity with intent.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="bg-[var(--accent)] text-[var(--accent-fg)] px-4 py-2 rounded-xl flex items-center gap-2 font-medium transition-transform hover:scale-105 active:scale-95 shadow-lg"
          >
            <Plus size={20} />
            <span>New Task</span>
          </button>
        </div>
      </header>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {categories.map(c => (
          <button
            key={c}
            onClick={() => setActiveCategory(c)}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border transition-all whitespace-nowrap",
              activeCategory === c 
                ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]" 
                : "bg-[var(--card)] border-[var(--border)] text-[var(--muted-fg)] hover:border-[var(--muted-fg)]"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={addTask}
            className="bg-[var(--muted)] p-6 rounded-2xl border border-[var(--border)] space-y-4 overflow-hidden"
          >
            <div className="space-y-2">
              <label className="text-sm font-semibold uppercase tracking-wider opacity-60">Title</label>
              <input
                autoFocus
                type="text"
                value={newTask.title}
                onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="What needs to be built?"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold uppercase tracking-wider opacity-60">Description</label>
              <textarea
                value={newTask.description}
                onChange={e => setNewTask({ ...newTask, description: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] h-24"
                placeholder="Details..."
              />
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="text-sm font-semibold uppercase tracking-wider opacity-60">Project / Category</label>
                <input
                  type="text"
                  value={newTask.category}
                  onChange={e => setNewTask({ ...newTask, category: e.target.value })}
                  list="category-defaults"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  placeholder="General, Work, Personal..."
                />
                <datalist id="category-defaults">
                  {categories.filter(c => c !== 'All').map(c => <option key={c} value={c} />)}
                </datalist>
              </div>
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="text-sm font-semibold uppercase tracking-wider opacity-60">Priority</label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as const).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewTask({ ...newTask, priority: p })}
                      className={cn(
                        "flex-1 py-2 rounded-lg border capitalize text-sm font-medium transition-all",
                        newTask.priority === p 
                          ? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] shadow-md"
                          : "border-[var(--border)] text-[var(--muted-fg)] hover:border-[var(--muted-fg)]"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="text-sm font-semibold uppercase tracking-wider opacity-60">Due Date</label>
                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="bg-[var(--fg)] text-[var(--bg)] px-8 py-2 rounded-xl font-bold hover:opacity-90 transition-all hover:scale-105"
                >
                  Create
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence mode="popLayout">
          {sortedTasks.map((task) => (
            <motion.div
              layout
              key={task.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "group relative p-5 rounded-2xl border transition-all duration-300 flex items-start justify-between gap-4",
                task.status === 'done' ? "bg-[var(--muted)]/50 opacity-60" : "bg-[var(--card)] border-[var(--border)] hover:shadow-xl hover:border-[var(--accent)]/30"
              )}
            >
              <div className="flex gap-4">
                <button
                  onClick={() => toggleTaskStatus(task)}
                  className={cn(
                    "mt-1 p-1 rounded-full transition-colors",
                    task.status === 'done' ? "text-[var(--accent)]" : "text-[var(--muted-fg)] hover:text-[var(--fg)]"
                  )}
                >
                  {task.status === 'done' ? <CheckCircle2 size={24} /> : task.status === 'doing' ? <Clock size={24} className="animate-pulse" /> : <Circle size={24} />}
                </button>
                <div>
                  <h3 className={cn("text-lg font-semibold", task.status === 'done' && "line-through")}>
                    {task.title}
                  </h3>
                  {task.description && (
                    <p className="text-[var(--muted-fg)] text-sm mt-1 max-w-lg">
                      {task.description}
                    </p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <span className={cn(
                      "text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full",
                      task.priority === 'high' ? "bg-red-500/10 text-red-500" : task.priority === 'medium' ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500"
                    )}>
                      {task.priority}
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-[var(--muted)] text-[var(--muted-fg)]">
                      {task.status}
                    </span>
                    {task.category && (
                      <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border border-[var(--accent)]/30 text-[var(--accent)]">
                        {task.category}
                      </span>
                    )}
                    {task.dueDate ? (
                      <span className={cn(
                        "text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border border-[var(--border)] flex items-center gap-1",
                        task.dueDate < Date.now() && task.status !== 'done' ? "text-red-500 border-red-500" : "text-[var(--muted-fg)]"
                      )}>
                         <Clock size={10} />
                         {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteTask(task.id)}
                className="opacity-0 group-hover:opacity-100 p-2 text-red-500/60 hover:text-red-500 transition-all rounded-lg hover:bg-red-500/10"
              >
                <Trash2 size={18} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {tasks.length === 0 && (
          <div className="py-20 text-center space-y-4">
            <div className="w-16 h-16 bg-[var(--muted)] rounded-full flex items-center justify-center mx-auto text-[var(--muted-fg)]">
              <CheckSquare size={32} />
            </div>
            <h3 className="text-xl font-medium opacity-60">Your blueprint is empty.</h3>
            <p className="text-[var(--muted-fg)]">Start by building your first intent.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tasks;
