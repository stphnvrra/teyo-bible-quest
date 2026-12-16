/**
 * Bible Quest - Shared Type Definitions
 * 
 * This file contains all shared types used across the application.
 * It serves as the contract between backend, frontend, and question bank agents.
 */

// ============================================
// QUESTION BANK TYPES
// ============================================

export type QuestionType = 
  | 'multiple_choice' 
  | 'true_false' 
  | 'match_pairs' 
  | 'fill_blank';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Testament = 'old' | 'new';

export type ReviewStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  testament: Testament;
  book: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  options?: QuestionOption[];
  correctOptionId?: string;
  matchPairs?: MatchPair[];
  fillBlankOptions?: string[];
  correctFillBlankIndex?: number;
  explanation: string;
  scriptureReference: string;
  translation?: string;
  reviewStatus: ReviewStatus;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

// Legacy support for simple multiple choice format
export interface SimpleQuestion {
  id: string;
  category: string;
  difficulty: Difficulty;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  reference: string;
  tags: string[];
}

// ============================================
// USER & AUTH TYPES
// ============================================

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserStats {
  userId: string;
  totalXp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  totalQuizzes: number;
  totalCorrect: number;
  totalQuestions: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email?: string;
  username: string;
  displayName: string;
}

// ============================================
// GAME SESSION TYPES
// ============================================

export type GameMode = 'quiz' | 'matching' | 'daily_challenge' | 'practice_mistakes';

export interface QuizSession {
  id: string;
  userId: string;
  mode: GameMode;
  topic?: string;
  difficulty?: Difficulty;
  startedAt: string;
  completedAt?: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  xpEarned: number;
}

export interface UserAnswer {
  id: string;
  userId: string;
  sessionId: string;
  questionId: string;
  selectedOptionId?: string;
  isCorrect: boolean;
  answeredAt: string;
  timeSpentMs?: number;
}

export interface MatchingSession {
  id: string;
  userId: string;
  startedAt: string;
  completedAt?: string;
  score: number;
  pairsMatched: number;
  totalPairs: number;
  timeSeconds: number;
  xpEarned: number;
}

// ============================================
// ACHIEVEMENT TYPES
// ============================================

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  criteria: AchievementCriteria;
}

export interface AchievementCriteria {
  type: 'first_lesson' | 'correct_answers' | 'streak' | 'topic_explorer' | 'perfect_round' | 'level_reached';
  value: number;
  topic?: string;
}

export interface UserAchievement {
  userId: string;
  achievementId: string;
  earnedAt: string;
}

// ============================================
// DAILY CHALLENGE TYPES
// ============================================

export interface DailyChallenge {
  id: string;
  date: string; // YYYY-MM-DD
  questionIds: string[];
  config: DailyChallengeConfig;
}

export interface DailyChallengeConfig {
  mode: GameMode;
  difficulty: Difficulty;
  topic?: string;
  questionCount: number;
}

export interface DailyChallengeCompletion {
  userId: string;
  challengeId: string;
  completedAt: string;
  score: number;
  xpEarned: number;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  hasMore?: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// ============================================
// QUESTION FILTERS & QUERIES
// ============================================

export interface QuestionFilters {
  testament?: Testament;
  book?: string;
  topic?: string;
  difficulty?: Difficulty;
  type?: QuestionType;
  reviewStatus?: ReviewStatus;
  limit?: number;
  offset?: number;
  random?: boolean;
}

export interface QuizConfig {
  mode: GameMode;
  topic?: string;
  difficulty?: Difficulty;
  questionCount: number;
  questionIds?: string[];
}

// ============================================
// SCORING & XP TYPES
// ============================================

export interface ScoringResult {
  isCorrect: boolean;
  xpEarned: number;
  streakBonus: number;
  correctAnswer: string;
  explanation: string;
  scriptureReference: string;
}

export interface LevelThresholds {
  [level: number]: number; // XP required for each level
}

export const DEFAULT_LEVEL_THRESHOLDS: LevelThresholds = {
  1: 0,
  2: 100,
  3: 250,
  4: 500,
  5: 1000,
  6: 2000,
  7: 3500,
  8: 5500,
  9: 8000,
  10: 11000,
};

export const XP_VALUES = {
  correctAnswer: 10,
  participation: 2,
  streakBonus: 5,
  perfectRound: 50,
  dailyChallenge: 25,
} as const;

// ============================================
// CATEGORY & TOPIC TYPES
// ============================================

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  testament?: Testament;
  questionCount: number;
}

export const CATEGORIES: Category[] = [
  { id: 'old-testament', name: 'Old Testament', description: 'Questions from Genesis to Malachi', icon: 'book-open', testament: 'old', questionCount: 0 },
  { id: 'new-testament', name: 'New Testament', description: 'Questions from Matthew to Revelation', icon: 'book-open', testament: 'new', questionCount: 0 },
  { id: 'gospels', name: 'The Gospels', description: 'Matthew, Mark, Luke, and John', icon: 'heart', testament: 'new', questionCount: 0 },
  { id: 'characters', name: 'Bible Characters', description: 'People of the Bible', icon: 'users', questionCount: 0 },
  { id: 'events', name: 'Key Events', description: 'Major biblical events and miracles', icon: 'sparkles', questionCount: 0 },
  { id: 'places', name: 'Places', description: 'Geographic locations in the Bible', icon: 'map-pin', questionCount: 0 },
  { id: 'verses', name: 'Verses & Quotes', description: 'Famous verses and who said them', icon: 'quote', questionCount: 0 },
  { id: 'parables', name: 'Parables', description: 'Jesus\' parables and their meanings', icon: 'lightbulb', testament: 'new', questionCount: 0 },
  { id: 'prophecy', name: 'Prophecy', description: 'Prophetic books and fulfilled prophecies', icon: 'eye', questionCount: 0 },
  { id: 'wisdom', name: 'Wisdom Literature', description: 'Psalms, Proverbs, Ecclesiastes', icon: 'feather', testament: 'old', questionCount: 0 },
];

// ============================================
// VALIDATION SCHEMAS (Zod)
// ============================================

import { z } from 'zod';

export const questionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(500),
});

export const matchPairSchema = z.object({
  left: z.string().min(1).max(200),
  right: z.string().min(1).max(200),
});

export const questionSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']),
  testament: z.enum(['old', 'new']),
  book: z.string().min(1).max(100),
  topic: z.string().min(1).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  question: z.string().min(10).max(1000),
  options: z.array(questionOptionSchema).min(2).max(6).optional(),
  correctOptionId: z.string().optional(),
  matchPairs: z.array(matchPairSchema).min(3).max(10).optional(),
  fillBlankOptions: z.array(z.string()).min(2).max(6).optional(),
  correctFillBlankIndex: z.number().int().min(0).optional(),
  explanation: z.string().min(20).max(2000),
  scriptureReference: z.string().min(3).max(100),
  translation: z.string().max(50).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']),
  tags: z.array(z.string().max(50)).max(10),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).refine((q) => {
  // Validation based on question type
  if (q.type === 'multiple_choice' || q.type === 'true_false') {
    return q.options && q.options.length >= 2 && q.correctOptionId && q.options.some(o => o.id === q.correctOptionId);
  }
  if (q.type === 'match_pairs') {
    return q.matchPairs && q.matchPairs.length >= 3;
  }
  if (q.type === 'fill_blank') {
    return q.fillBlankOptions && q.fillBlankOptions.length >= 2 && q.correctFillBlankIndex !== undefined;
  }
  return true;
}, {
  message: 'Question format invalid for its type',
});

export type QuestionSchema = z.infer<typeof questionSchema>;

export const quizConfigSchema = z.object({
  mode: z.enum(['quiz', 'matching', 'daily_challenge', 'practice_mistakes']),
  topic: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50),
  questionIds: z.array(z.string().uuid()).optional(),
});

export type QuizConfigSchema = z.infer<typeof quizConfigSchema>;

// ============================================
// ENVIRONMENT VARIABLES
// ============================================

export interface EnvConfig {
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  NODE_ENV: 'development' | 'production' | 'test';
  APP_URL: string;
}