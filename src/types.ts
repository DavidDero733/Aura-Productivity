export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
  settings?: {
    focusGoal?: string;
    dailyIntention?: string;
    timerDurations?: {
      pomodoro: number;
      short: number;
      long: number;
    };
    notifications?: boolean;
    compactMode?: boolean;
    showQuotes?: boolean;
  };
}

export type ThemeMode = 'midnight' | 'zen' | 'cyber' | 'minimal';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'doing' | 'done';
  priority: 'low' | 'medium' | 'high';
  category?: string;
  createdAt: number;
  dueDate?: number;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  color?: string;
  folder?: string;
  updatedAt: number;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  icon: string;
  color: string;
  streak: number;
  lastCompleted?: number;
  createdAt: number;
}

export interface HabitEntry {
  id: string;
  userId: string;
  habitId: string;
  date: string;
  timestamp: number;
}

export interface FocusSession {
  id: string;
  label: string;
  duration: number; // in seconds
  completedAt: number;
}
