import { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  role: UserRole;
  trialStartDate: Timestamp;
  isSubscribed: boolean;
  createdAt: Timestamp;
}

export interface SleepLog {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  durationHours: number;
  quality: number; // 1-10
  timestamp: Timestamp;
}

export interface ScreenTimeLog {
  id?: string;
  userId: string;
  date: string;
  totalMinutes: number;
  topApps: string[];
  timestamp: Timestamp;
}

export interface CommunicationSample {
  id?: string;
  userId: string;
  text: string;
  context: string;
  timestamp: Timestamp;
}

export interface PsycheReport {
  id?: string;
  userId: string;
  summary: string;
  sleepInsight: string;
  screenTimeInsight: string;
  commInsight: string;
  advice: string;
  moodScore: number;
  timestamp: Timestamp;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Timestamp;
}

export interface EmotionalAidSession {
  id?: string;
  userId: string;
  messages: ChatMessage[];
  lastUpdated: Timestamp;
}
