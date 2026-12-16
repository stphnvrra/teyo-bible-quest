/**
 * Bible Quest - Client-side Game Utilities
 * 
 * Client-safe utilities for game logic (no server dependencies).
 */

export type { PreloadedQuizQuestion, PreloadedMatchPair, PreloadedGameSession } from './preload-game';

import type { PreloadedQuizQuestion, PreloadedMatchPair } from './preload-game';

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
 * XP values for game actions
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

/**
 * Calculate XP earned for a quiz session
 */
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