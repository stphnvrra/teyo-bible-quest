/**
 * Bible Quest - Game Preloading Utilities
 * 
 * Handles preloading game data before gameplay starts to enable instant interactions.
 */

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { unstable_cache } from 'next/cache';

export interface PreloadedQuizQuestion {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'fill_blank';
  question: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  matchPairs?: { left: string; right: string }[];
  fillBlankOptions?: string[];
  correctFillBlankIndex?: number;
  explanation: string;
  scriptureReference: string;
  translation?: string;
  tags: string[];
}

export interface PreloadedMatchPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

export interface PreloadedGameSession {
  sessionId: string;
  questions: PreloadedQuizQuestion[];
  matchPairs?: PreloadedMatchPair[];
  mode: string;
  topic?: string;
  difficulty?: string;
  totalQuestions: number;
}

/**
 * Server-side function to preload quiz questions for a session.
 * Fetches all required questions and their answers in a single request.
 */
export async function preloadQuizGame(
  mode: string,
  topic: string | undefined,
  difficulty: string | undefined,
  questionCount: number,
  userId: string
): Promise<PreloadedGameSession> {
  const adminSupabase = await createServerSupabaseClient();

  let query = adminSupabase
    .from('questions')
    .select(`
      id,
      type,
      question_text,
      options,
      correct_option_id,
      match_pairs,
      fill_blank_options,
      correct_fill_blank_index,
      explanation,
      scripture_reference,
      translation,
      tags
    `)
    .eq('review_status', 'approved');

  if (topic) query = query.eq('topic', topic);
  if (difficulty) query = query.eq('difficulty', difficulty);
  if (mode === 'quiz' || mode === 'daily_challenge' || mode === 'practice_mistakes') {
    query = query.in('type', ['multiple_choice', 'true_false', 'fill_blank']);
  } else if (mode === 'matching') {
    query = query.eq('type', 'match_pairs');
  }

  query = query.limit(questionCount * 3);

  const { data: questions, error } = await query;

  if (error) {
    throw new Error('Failed to fetch questions');
  }

  if (!questions || questions.length === 0) {
    throw new Error('No questions available for this configuration');
  }

  // Shuffle and limit
  const shuffledQuestions = questions
    .sort(() => Math.random() - 0.5)
    .slice(0, questionCount);

  // Transform for client - include correct answers for instant validation
  const clientQuestions: PreloadedQuizQuestion[] = shuffledQuestions.map(q => ({
    id: q.id,
    type: q.type as 'multiple_choice' | 'true_false' | 'fill_blank',
    question: q.question_text,
    options: (q.options as { id: string; text: string }[]) ?? undefined,
    correctOptionId: q.correct_option_id ?? undefined,
    matchPairs: (q.match_pairs as { left: string; right: string }[]) ?? undefined,
    fillBlankOptions: (q.fill_blank_options as string[]) ?? undefined,
    correctFillBlankIndex: q.correct_fill_blank_index ?? undefined,
    explanation: q.explanation,
    scriptureReference: q.scripture_reference,
    translation: q.translation ?? undefined,
    tags: q.tags || [],
  }));

  // Create session in database
  const { data: session, error: sessionError } = await adminSupabase
    .from('quiz_sessions')
    .insert({
      user_id: userId,
      mode,
      topic,
      difficulty,
      total_questions: shuffledQuestions.length,
    })
    .select()
    .single();

  if (sessionError) {
    throw new Error('Failed to create quiz session');
  }

  return {
    sessionId: session.id,
    questions: clientQuestions,
    mode,
    topic,
    difficulty,
    totalQuestions: shuffledQuestions.length,
  };
}

/**
 * Preload matching game data
 */
export async function preloadMatchingGame(
  pairCount: number,
  topic: string | undefined,
  userId: string
): Promise<{
  sessionId: string;
  leftItems: { id: string; text: string }[];
  rightItems: { id: string; text: string }[];
  correctMatches: { leftId: string; rightId: string }[];
}> {
  const supabase = await createServerSupabaseClient();

  // Get match_pairs questions
  const { data: questions, error } = await supabase
    .from('questions')
    .select('id, match_pairs')
    .eq('type', 'match_pairs')
    .eq('review_status', 'approved');

  if (error || !questions || questions.length === 0) {
    throw new Error('No matching questions available');
  }

  // Collect all pairs from matching questions
  let allPairs: { left: string; right: string }[] = [];
  for (const q of questions) {
    const pairs = q.match_pairs as { left: string; right: string }[] | null;
    if (pairs && Array.isArray(pairs)) {
      allPairs.push(...pairs);
    }
  }

  if (allPairs.length < pairCount) {
    throw new Error('Not enough matching pairs available');
  }

  // Shuffle and select pairs
  const shuffledPairs = allPairs.sort(() => Math.random() - 0.5).slice(0, pairCount);

  // Create left/right items with IDs
  const leftItems = shuffledPairs.map((p, i) => ({ id: `left-${i}`, text: p.left }));
  const rightItems = shuffledPairs.map((p, i) => ({ id: `right-${i}`, text: p.right }));

  // Shuffle right items for the game
  const shuffledRightItems = [...rightItems].sort(() => Math.random() - 0.5);

  // Create matching session
  const { data: session, error: sessionError } = await supabase
    .from('matching_sessions')
    .insert({
      user_id: userId,
      total_pairs: pairCount,
    })
    .select()
    .single();

  if (sessionError) {
    throw new Error('Failed to create matching session');
  }

  return {
    sessionId: session.id,
    leftItems,
    rightItems: shuffledRightItems,
    correctMatches: shuffledPairs.map((p, i) => ({
      leftId: `left-${i}`,
      rightId: `right-${i}`,
    })),
  };
}

/**
 * Validate a quiz answer locally (no server round-trip)
 */
export function checkQuizAnswer(
  question: PreloadedQuizQuestion,
  selectedOptionId: string | number
): {
  isCorrect: boolean;
  correctAnswerId: string | number;
  explanation: string;
  scriptureReference: string;
  translation?: string;
} {
  if (question.type === 'multiple_choice' || question.type === 'true_false') {
    const isCorrect = String(question.correctOptionId) === String(selectedOptionId);
    return {
      isCorrect,
      correctAnswerId: question.correctOptionId ?? '',
      explanation: question.explanation,
      scriptureReference: question.scriptureReference,
      translation: question.translation,
    };
  }

  if (question.type === 'fill_blank') {
    const isCorrect = String(question.correctFillBlankIndex) === String(selectedOptionId);
    return {
      isCorrect,
      correctAnswerId: question.correctFillBlankIndex ?? 0,
      explanation: question.explanation,
      scriptureReference: question.scriptureReference,
      translation: question.translation,
    };
  }

  return {
    isCorrect: false,
    correctAnswerId: '',
    explanation: question.explanation,
    scriptureReference: question.scriptureReference,
    translation: question.translation,
  };
}

/**
 * Validate a matching pair locally
 */
export function checkMatch(
  leftId: string,
  rightId: string,
  correctMatches: { leftId: string; rightId: string }[]
): boolean {
  return correctMatches.some(m => m.leftId === leftId && m.rightId === rightId);
}

/**
 * Calculate XP earned for a quiz session
 */
export const XP_VALUES = {
  correctAnswer: 10,
  participation: 2,
  streakBonus: 5,
  perfectRound: 50,
  dailyChallenge: 25,
  matchPair: 10,
  perfectMatch: 50,
} as const;

export function calculateQuizXp(
  correct: number,
  total: number,
  streak: number
): number {
  let xp = correct * XP_VALUES.correctAnswer;
  xp += total * XP_VALUES.participation;
  if (streak > 0) {
    xp += streak * XP_VALUES.streakBonus;
  }
  if (correct === total && total > 0) {
    xp += XP_VALUES.perfectRound;
  }
  return xp;
}

export function calculateMatchingXp(
  pairsMatched: number,
  totalPairs: number
): number {
  let xp = pairsMatched * XP_VALUES.matchPair;
  if (pairsMatched === totalPairs && totalPairs > 0) {
    xp += XP_VALUES.perfectMatch;
  }
  return xp;
}