import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Search, StickyNote, Grid, List as ListIcon, FolderOpen, Star } from 'lucide-react';
import { Note } from '../types';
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
  orderBy 
} from 'firebase/firestore';

const COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Red
];

const Notes = () => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [localTitle, setLocalTitle] = useState('');
  const [localContent, setLocalContent] = useState('');
  const [localColor, setLocalColor] = useState(COLORS[0]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [activeFolder, setActiveFolder] = useState<string>('All');

  const folders = ['All', ...Array.from(new Set(notes.map(n => n.folder).filter(Boolean))) as string[]];

  // Sync active note data to local state when selecting a note
  const activeNote = notes.find(n => n.id === activeNoteId);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'notes'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const noteData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Note[];
      setNotes(noteData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
    });

    return () => unsubscribe();
  }, [user]);

  // Debounced Syncing to Firestore
  useEffect(() => {
    if (!activeNoteId || !user) return;

    const timeout = setTimeout(() => {
      // Small optimization: only update if changed from server copy
      if (activeNote && (localTitle !== activeNote.title || localContent !== activeNote.content)) {
        updateNoteInDb(activeNoteId, { title: localTitle, content: localContent });
      }
    }, 800); // 800ms debounce

    return () => clearTimeout(timeout);
  }, [localTitle, localContent, activeNoteId, user]);

  useEffect(() => {
    if (activeNote) {
      setLocalTitle(activeNote.title);
      setLocalContent(activeNote.content);
      setLocalColor(activeNote.color || COLORS[0]);
    }
  }, [activeNoteId, activeNote]); // Reset when switching notes or if active note changes from server

  const updateNoteInDb = async (id: string, updates: Partial<Note>) => {
    try {
      await updateDoc(doc(db, 'notes', id), {
        ...updates,
        updatedAt: Date.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notes/${id}`);
    }
  };

  const filteredNotes = notes.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                          n.content.toLowerCase().includes(search.toLowerCase());
    const matchesFolder = activeFolder === 'All' || n.folder === activeFolder;
    return matchesSearch && matchesFolder;
  });

  const handleColorChange = (color: string) => {
    if (!activeNoteId) return;
    setLocalColor(color);
    updateNoteInDb(activeNoteId, { color });
    setShowColorPicker(false);
  };

  const addNote = async () => {
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, 'notes'), {
        userId: user.uid,
        title: '',
        content: '',
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        folder: activeFolder !== 'All' ? activeFolder : '',
        updatedAt: Date.now(),
      });
      setActiveNoteId(docRef.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notes');
    }
  };

  const deleteNote = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'notes', id));
      if (activeNoteId === id) setActiveNoteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
    }
  };

  return (
    <div className={cn("h-full flex flex-col space-y-6 transition-all duration-500", isZenMode && "fixed inset-0 z-[100] bg-[var(--bg)] p-0 space-y-0")}>
      <AnimatePresence>
      {!isZenMode && (
        <motion.header 
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -20 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Thought Vault</h2>
            <p className="text-[var(--muted-fg)]">Capturing ideas before they vanish.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-fg)] pointer-events-none" size={18} />
              <input
                type="text"
                placeholder="Search thoughts..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <button
              onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
              className="p-2 rounded-xl bg-[var(--muted)] border border-[var(--border)] text-[var(--muted-fg)] hover:text-[var(--fg)]"
            >
              {view === 'grid' ? <ListIcon size={20} /> : <Grid size={20} />}
            </button>
            <button
              onClick={addNote}
              className="bg-[var(--accent)] text-[var(--accent-fg)] p-2 rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
            >
              <Plus size={24} />
            </button>
          </div>
        </motion.header>
      )}
      </AnimatePresence>

      <div className={cn(
        "flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[500px]",
        isZenMode && "md:grid-cols-1 gap-0 h-screen"
      )}>
        {/* Folders Sidebar */}
        {!isZenMode && (
          <div className="md:col-span-1 border-r border-[var(--border)] flex flex-col items-center py-2 gap-4">
            {folders.map(f => (
              <button
                key={f}
                onClick={() => setActiveFolder(f)}
                title={f}
                className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                  activeFolder === f ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--muted)] text-[var(--muted-fg)] hover:bg-[var(--border)]"
                )}
              >
                {f === 'All' ? <Star size={20} /> : <FolderOpen size={20} />}
              </button>
            ))}
            <button 
              onClick={() => {
                const name = prompt('New Folder name:');
                if (name) setActiveFolder(name);
              }}
              className="w-12 h-12 rounded-2xl border-2 border-dashed border-[var(--border)] flex items-center justify-center text-[var(--muted-fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all"
            >
              <Plus size={20} />
            </button>
          </div>
        )}

        {/* Note List */}
        {!isZenMode && (
          <div className={cn(
            "md:col-span-3 flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar",
            activeNoteId && "hidden md:flex"
          )}>
            <div className="px-2 pb-2">
               <h3 className="text-sm font-black uppercase tracking-[0.2em] opacity-40">{activeFolder}</h3>
            </div>
            {filteredNotes.map(note => (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveNoteId(note.id)}
                onKeyDown={(e) => e.key === 'Enter' && setActiveNoteId(note.id)}
                className={cn(
                  "text-left p-4 rounded-2xl border transition-all relative group overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                  activeNoteId === note.id 
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] shadow-xl" 
                    : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--muted-fg)]/30"
                )}
              >
                <div 
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{ backgroundColor: note.color }}
                />
                <h3 className="font-bold truncate pr-6">{note.title || 'Untitled Thought'}</h3>
                <p className={cn(
                  "text-sm line-clamp-2 mt-1",
                  activeNoteId === note.id ? "opacity-90" : "text-[var(--muted-fg)]"
                )}>
                  {note.content || 'Empty thoughts...'}
                </p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] opacity-50 uppercase tracking-tighter">
                    {new Date(note.updatedAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-1">
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const newF = prompt('Move to folder:', note.folder || '');
                        if (newF !== null) updateNoteInDb(note.id, { folder: newF });
                      }}
                      className="p-1 hover:text-[var(--accent)] transition-colors"
                      title="Move Folder"
                    >
                      <FolderOpen size={12} />
                    </button>
                    <button
                      type="button"
                      className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all cursor-pointer" 
                      onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {notes.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 opacity-40">
                <StickyNote size={48} className="mb-4" />
                <p className="text-sm font-medium">Vault is locked.</p>
                <p className="text-xs">Add a note to unlock your creativity.</p>
              </div>
            )}
          </div>
        )}

        {/* Note Editor */}
        <div className={cn(
          "md:col-span-8 lg:col-span-9 bg-[var(--card)] md:rounded-3xl border border-[var(--border)] overflow-hidden flex flex-col shadow-inner transition-all duration-500",
          !activeNoteId && "hidden md:flex items-center justify-center opacity-20",
          isZenMode && "md:col-span-12 rounded-none border-0"
        )}>
          {activeNoteId ? (
            <>
              <div className="p-6 border-b border-[var(--border)] flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <div className="relative">
                    <button 
                      onClick={() => setShowColorPicker(!showColorPicker)}
                      className="w-6 h-6 rounded-full border-2 border-[var(--border)] hover:scale-110 transition-transform shadow-sm" 
                      style={{ backgroundColor: localColor }} 
                    />
                    <AnimatePresence>
                      {showColorPicker && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute top-full left-0 mt-2 p-2 bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-xl z-50 flex gap-2"
                        >
                          {COLORS.map(c => (
                            <button
                              key={c}
                              onClick={() => handleColorChange(c)}
                              className={cn(
                                "w-6 h-6 rounded-full border-2 transition-all",
                                localColor === c ? "border-[var(--fg)] scale-110" : "border-transparent"
                              )}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="flex flex-col">
                    {activeNote.folder && (
                       <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] -mb-1">
                        {activeNote.folder}
                      </span>
                    )}
                    <input
                      type="text"
                      value={localTitle}
                      onChange={e => setLocalTitle(e.target.value)}
                      className="bg-transparent text-2xl font-bold focus:outline-none w-full"
                      placeholder="Thought Title"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsZenMode(!isZenMode)}
                    className={cn(
                      "p-2 rounded-xl transition-all border border-[var(--border)]",
                      isZenMode ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--muted)] text-[var(--muted-fg)]"
                    )}
                    title="Zen Mode"
                  >
                    <Grid size={18} />
                  </button>
                  <button 
                     onClick={() => setActiveNoteId(null)}
                     className={cn("md:hidden text-[var(--muted-fg)] px-3 py-1 rounded-lg border border-[var(--border)]", isZenMode && "hidden")}
                  >
                    Back
                  </button>
                </div>
              </div>
              <textarea
                autoFocus
                value={localContent}
                onChange={e => setLocalContent(e.target.value)}
                className={cn(
                  "flex-1 p-8 bg-transparent text-lg leading-relaxed focus:outline-none resize-none overflow-y-auto w-full max-w-4xl mx-auto custom-scrollbar",
                  isZenMode ? "text-2xl pt-20" : ""
                )}
                placeholder="Start typing your vision..."
              />
              <div className="p-4 border-t border-[var(--border)] bg-[var(--muted)]/30 flex justify-between items-center text-[10px] text-[var(--muted-fg)] uppercase tracking-widest font-bold">
                <div className="flex gap-4">
                  <span>Chars: {localContent.length}</span>
                  <span>Words: {localContent.split(/\s+/).filter(x => x).length}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Auto-saving" />
                  <span>Synced</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <StickyNote size={64} />
              <p className="text-xl font-medium">Pick a thought or create a new one</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notes;
