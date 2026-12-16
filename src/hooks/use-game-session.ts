"use client";

import { useState, useCallback, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  checkQuizAnswer,
  checkMatch,
  XP_VALUES,
  type PreloadedQuizQuestion,
  type PreloadedMatchPair,
  type PreloadedGameSession,
} from '@/lib/game/client-utils';
import { useGameAudio } from '@/hooks/use-game-audio';

/**
 * Hook for managing a quiz game session with instant local validation.
 */
export function useQuizSession() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { playCorrect, playIncorrect, playClick, playXP, playCompletion, playStreak } = useGameAudio();

  // Config from URL
  const mode = searchParams.get('mode') || 'quiz';
  const topic = searchParams.get('topic') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const questionCount = parseInt(searchParams.get('count') || '10');

  // Game state
  const [session, setSession] = useState<{
    sessionId: string;
    questions: any[];
    mode: string;
    topic?: string;
    difficulty?: string;
    totalQuestions: number;
  } | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string | number; correct: boolean; timeSpent: number }>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctAnswerId: string | number;
    explanation: string;
    scriptureReference: string;
    translation?: string;
    xpEarned: number;
  } | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startTime, setStartTime] = useState<number>(Date.now());

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const correctCount = Object.values(answers).filter(a => a.correct).length;

  // Preload game on mount
  useEffect(() => {
    const startQuiz = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          mode,
          questionCount: questionCount.toString(),
        });
        if (topic) params.append('topic', topic);
        if (difficulty) params.append('difficulty', difficulty);

        const response = await fetch(`/api/quiz/preload?${params.toString()}`, {
          method: 'POST',
        });
        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error?.message || 'Failed to start quiz');
        }

        setSession(result.data);
        setQuestions(result.data.questions);
        setStartTime(Date.now());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to start quiz');
      } finally {
        setLoading(false);
      }
    };

    startQuiz();
  }, [mode, topic, difficulty, questionCount]);

  // Local answer checking - INSTANT, no server wait
  const handleAnswerSelect = useCallback((optionId: string | number) => {
    if (showFeedback || answers[currentQuestion?.id || '']) return;

    playClick();

    const question = currentQuestion;
    if (!question) return;

    // Local validation - INSTANT
    const { isCorrect, correctAnswerId, explanation, scriptureReference, translation } = checkQuizAnswer(
      question,
      optionId
    );

    const xpEarned = isCorrect ? 10 : 2; // Will be recalculated on server

    const result = {
      isCorrect,
      correctAnswerId,
      explanation,
      scriptureReference,
      translation: undefined,
      xpEarned,
    };

    // Immediate feedback - NO SERVER WAIT
    setFeedback(result);
    setShowFeedback(true);

    // Play sound
    if (isCorrect) {
      playCorrect();
      playXP();
    } else {
      playIncorrect();
    }

    // Update local state
    setAnswers(prev => ({
      ...prev,
      [currentQuestion?.id || '']: {
        selected: optionId,
        correct: isCorrect,
        timeSpent: 0,
      },
    }));

    // Play sound effects
    if (isCorrect) {
      playCorrect();
      playXP();
    } else {
      playIncorrect();
    }
  }, [currentQuestion, answers, showFeedback]);

  const handleNext = useCallback(() => {
    if (isLastQuestion) {
      completeSession();
    } else {
      setShowFeedback(false);
      setFeedback(null);
      setCurrentIndex(prev => prev + 1);
    }
  }, [isLastQuestion]);

  const completeSession = async () => {
    const sessionId = session?.sessionId;
    if (!sessionId) return;

    try {
      playCompletion();
      playStreak();

      // Submit final session result
      const response = await fetch('/api/quiz', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, complete: true }),
      });
      const result = await response.json();

      if (result.success) {
        setSessionComplete(true);
        queryClient.invalidateQueries({ queryKey: ['user'] });
      }
    } catch (err) {
      console.error('Failed to complete session:', err);
    }
  };

  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  return {
    // State
    session,
    questions,
    currentIndex,
    currentQuestion,
    answers,
    showFeedback,
    feedback,
    sessionComplete,
    loading,
    error,
    isLastQuestion,
    correctCount,
    progress,
    startTime,

    // Actions
    handleAnswerSelect,
    handleNext,
    completeSession,
    setLoading,
    setError,
  };
}

/**
 * Hook for managing a matching game session with instant local validation.
 */
export function useMatchingSession() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { playClick, playMatch, playMismatch, playCompletion, playXP } = useGameAudio();

  const pairCount = parseInt(searchParams.get('count') || '6');
  const topic = searchParams.get('topic') || '';

  // State
  const [gameData, setGameData] = useState<{
    sessionId: string;
    session: { totalPairs: number };
    leftItems: { id: string; text: string }[];
    rightItems: { id: string; text: string }[];
    correctMatches: { leftId: string; rightId: string }[];
  } | null>(null);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [incorrectAttempts, setIncorrectAttempts] = useState<Record<string, number>>({});
  const [isComplete, setIsComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());

  const matchedCount = Object.keys(matches).length;

  // Preload game on mount
  useEffect(() => {
    const startGame = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/matching/preload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pairCount, topic }),
        });
        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error?.message || 'Failed to start game');
        }

        setGameData(result.data);
        setStartTime(Date.now());
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to start game');
        setLoading(false);
      }
    };

    startGame();
  }, [pairCount, topic]);

  // Local match checking - INSTANT
  const handleMatchAttempt = useCallback((leftId: string, rightId: string) => {
    if (!gameData) return;

    const correctMatch = gameData.correctMatches.some(
      m => m.leftId === leftId && m.rightId === rightId
    );

    if (correctMatch) {
      setMatches(prev => ({ ...prev, [leftId]: rightId }));
      playMatch();
      playXP();
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      setIncorrectAttempts(prev => ({
        ...prev,
        [leftId]: (prev[leftId] || 0) + 1,
      }));
      playMismatch();
      setTimeout(() => {
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 500);
    }
  }, [gameData]);

  const handleLeftClick = useCallback((id: string) => {
    if (matches[id] || isComplete) return;

    if (selectedLeft === id) {
      setSelectedLeft(null);
    } else {
      setSelectedLeft(id);
      playClick();
      if (selectedRight) {
        handleMatchAttempt(id, selectedRight);
      }
    }
  }, [selectedLeft, selectedRight, matches, isComplete, handleMatchAttempt]);

  const handleRightClick = useCallback((id: string) => {
    if (Object.values(matches).includes(id) || isComplete) return;

    if (selectedRight === id) {
      setSelectedRight(null);
    } else {
      setSelectedRight(id);
      playClick();
      if (selectedLeft) {
        handleMatchAttempt(selectedLeft, id);
      }
    }
  }, [selectedLeft, selectedRight, matches, isComplete, handleMatchAttempt]);

  const handleComplete = async () => {
    if (!gameData) return;
    const timeSeconds = Math.floor((Date.now() - startTime) / 1000);

    playCompletion();
    playXP();

    try {
      const response = await fetch('/api/matching', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: gameData.sessionId,
          pairsMatched: matchedCount,
          totalPairs: gameData.session.totalPairs || Object.keys(gameData.correctMatches).length,
          timeSeconds,
        }),
      });
      const result = await response.json();

      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ['user-stats'] });
        setIsComplete(true);
      }
    } catch (err) {
      console.error('Failed to complete game:', err);
    }
  };

  return {
    // State
    gameData,
    selectedLeft,
    selectedRight,
    matches,
    incorrectAttempts,
    isComplete,
    loading,
    error,
    matchedCount: Object.keys(matches).length,
    startTime,

    // Actions
    handleLeftClick,
    handleRightClick,
    handleComplete,
    setLoading,
    setError,
  };
}