'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Separator } from '@/components/ui/Separator';
import { BookOpen, CheckCircle, XCircle, Loader2, ArrowLeft, ArrowRight, Sparkles, Target } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';
import { FaithLoader } from '@/components/ui/FaithLoader';
import { formatRelativeTime } from '@/lib/utils';
import { useGameAudio } from '@/hooks/use-game-audio';
import { checkQuizAnswer } from '@/lib/game/client-utils';

interface QuizQuestion {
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

interface QuizSession {
  sessionId: string;
  questions: QuizQuestion[];
  mode: string;
  topic?: string;
  difficulty?: string;
  totalQuestions: number;
}

interface AnswerResult {
  isCorrect: boolean;
  correctAnswerId: string | number;
  explanation: string;
  scriptureReference: string;
  translation?: string;
  xpEarned: number;
}

function QuizPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { playCorrect, playIncorrect, playClick, playXP, playCompletion, playStreak } = useGameAudio();

  // Get config from URL params
  const mode = searchParams.get('mode') || 'quiz';
  const topic = searchParams.get('topic') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const questionCount = parseInt(searchParams.get('count') || '10');

  // State
  const [session, setSession] = useState<{
    sessionId: string;
    questions: QuizQuestion[];
    mode: string;
    topic?: string;
    difficulty?: string;
    totalQuestions: number;
  } | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string | number; correct: boolean; timeSpent: number }>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState<AnswerResult | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [isFinishing, setIsFinishing] = useState(false);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter(a => a.correct).length;

  // Fetch questions and create session using PRELOAD endpoint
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

  // Submit answer to server and save XP immediately
  const handleAnswerSelect = useCallback(async (optionId: string | number) => {
    const question = questions[currentIndex];
    if (showFeedback || answers[question?.id || ''] || isSubmittingAnswer || !question) return;

    setIsSubmittingAnswer(true);
    playClick();

    const startTime = Date.now();

    try {
      // Local validation - INSTANT
      const { isCorrect, correctAnswerId, explanation, scriptureReference, translation } = checkQuizAnswer(
        question,
        optionId
      );

      const xpEarned = isCorrect ? 10 : 2;

      const result: AnswerResult = {
        isCorrect,
        correctAnswerId,
        explanation,
        scriptureReference,
        translation,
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

      // Update local answer state immediately
      setAnswers(prev => ({
        ...prev,
        [currentQuestion?.id || '']: {
          selected: optionId,
          correct: isCorrect,
          timeSpent: Date.now() - startTime,
        },
      }));

      // Submit to server to save XP immediately
      const sessionId = session?.sessionId;
      if (sessionId) {
        try {
          const response = await fetch('/api/quiz', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              sessionId, 
              questionId: question.id, 
              selectedOptionId: String(optionId), 
              timeSpentMs: Date.now() - startTime 
            }),
          });
          const result = await response.json();
          
          if (!result.success) {
            console.warn('Failed to save answer to server:', result.error?.message);
          }
        } catch (err) {
          console.warn('Failed to save answer to server:', err);
        }
      }
    } finally {
      setIsSubmittingAnswer(false);
    }
  }, [questions, currentIndex, answers, showFeedback, session?.sessionId]);

  const handleNext = useCallback(() => {
    if (isLastQuestion) {
      completeSession();
    } else {
      setShowFeedback(false);
      setFeedback(null);
      setCurrentIndex(prev => prev + 1);
    }
  }, [isLastQuestion]);

  const [finishError, setFinishError] = useState<string | null>(null);

  const completeSession = async () => {
    if (isFinishing) return;
    
    const sessionId = session?.sessionId;
    if (!sessionId) {
      setError('No active session');
      return;
    }

    setIsFinishing(true);
    setError('');

    try {
      playCompletion();
      playStreak();

      const response = await fetch('/api/quiz', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, complete: true }),
      });
      const result = await response.json();

      if (result.success) {
        setSessionComplete(true);
        queryClient.invalidateQueries({ queryKey: ['user'] });
      } else {
        setError(result.error?.message || 'Failed to complete quiz');
        setIsFinishing(false);
      }
    } catch (err) {
      console.error('Failed to complete session:', err);
      setError(err instanceof Error ? err.message : 'Failed to complete quiz');
      setIsFinishing(false);
    }
  };

  if (loading) {
    return (
      <main className="game-screen flex items-center justify-center min-h-screen">
        <FaithLoader fullScreen size="lg" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="game-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <Alert variant="danger" className="mb-6">
            {error}
          </Alert>
          <Button onClick={() => router.back()} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </main>
    );
  }

  if (!currentQuestion || questions.length === 0) {
    return (
      <main className="game-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-text-secondary">No questions available for this configuration.</p>
          <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
        </div>
      </main>
    );
  }

  {finishError && (
    <Alert variant="danger" className="mb-6">
      {finishError}
    </Alert>
  )}

  if (sessionComplete) {
    const nextDifficulty =
      session?.difficulty === 'easy'
        ? 'medium'
        : session?.difficulty === 'medium'
          ? 'hard'
          : 'easy';

    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white border-4 border-[#17264A] overflow-hidden shadow-[0_8px_0_#17264A] animate-slide-up">
          <div className="bg-[#FFD43B] border-b-2 border-[#17264A] px-6 py-5 text-center">
            <div className="w-16 h-16 mx-auto mb-2 rounded-2xl bg-white border-2 border-[#17264A] flex items-center justify-center shadow-sm">
              <CheckCircle className="w-9 h-9 text-[#8AD927]" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#17264A]">
              QUIZ COMPLETE!
            </h1>
            <p className="text-sm font-bold text-[#43516B] mt-0.5">
              You scored {correctCount}/{questions.length} ({Math.round((correctCount / questions.length) * 100)}%)
            </p>
          </div>

          <div className="p-6 space-y-3">
            <Button
              onClick={() => {
                window.location.assign(`/quiz?mode=${encodeURIComponent(mode)}&difficulty=${nextDifficulty}`);
              }}
              size="lg"
              className="w-full bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A] border-2 border-[#17264A] shadow-[0_4px_0_#17264A] font-display"
            >
              Next Level
              <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
            </Button>
            <Link href="/dashboard" className="block">
              <Button
                variant="outline"
                size="lg"
                className="w-full border-2 border-[#17264A] font-display"
              >
                Go to Home
              </Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const progress = ((currentIndex + 1) / questions.length) * 100;

  return (
    <main className="game-screen">
      {/* Header */}
      <header className="border-b-2 border-[#17264A] bg-[#FFD43B]/95 backdrop-blur-sm sticky top-0 z-40 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 bg-white border-2 border-[#17264A] shadow-[0_3px_0_#17264A] active:translate-y-[2px] active:shadow-[0_1px_0_#17264A] font-bold"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
            </Link>
            <BrandWordmark size="compact" />
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-white border-2 border-[#17264A] px-3 py-1 font-display font-bold text-xs sm:text-sm text-[#17264A] shadow-[0_2px_0_#17264A] whitespace-nowrap">
              Q {currentIndex + 1} / {questions.length}
            </span>
            {session?.difficulty && (
              <Badge
                variant={session.difficulty === 'hard' ? 'danger' : session.difficulty === 'medium' ? 'warning' : 'success'}
                className="text-xs hidden sm:inline-flex"
              >
                {session.difficulty}
              </Badge>
            )}
          </div>
        </div>
        <div className="max-w-3xl mx-auto mt-2.5">
          <Progress value={progress} max={100} size="md" color="primary" className="w-full" />
        </div>
      </header>

      {/* Question Area */}
      <div className="page-container py-6 pb-20">
        <Card className="game-card border-2 border-[#17264A] shadow-[0_6px_0_#17264A] rounded-2xl">
          <CardContent className="p-6 sm:p-8">
            {/* Question */}
            <div className="mb-8 animate-slide-up">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant={currentQuestion.type === 'true_false' ? 'success' : currentQuestion.type === 'fill_blank' ? 'warning' : 'primary'}>
                  {currentQuestion.type.replace('_', ' ').toUpperCase()}
                </Badge>
                {currentQuestion.tags && currentQuestion.tags.length > 0 && (
                  <Badge variant="outline" className="text-xs">
                    {currentQuestion.tags[0]}
                  </Badge>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold leading-relaxed">
                {currentQuestion.type === 'fill_blank' ? (
                  currentQuestion.question.split(/(_{2,})/).map((part, idx) =>
                    /^_{2,}$/.test(part) ? (
                      <span
                        key={idx}
                        className="inline-block min-w-[5rem] text-center bg-amber-400/20 border-2 border-dashed border-amber-400 text-amber-300 px-3 py-0.5 rounded-lg font-extrabold mx-1.5 align-baseline"
                      >
                        {showFeedback && feedback ? feedback.correctAnswerId : '_____'}
                      </span>
                    ) : (
                      <span key={idx}>{part}</span>
                    )
                  )
                ) : (
                  currentQuestion.question
                )}
              </h2>
            </div>

            {/* Answer Options */}
            <div className="space-y-3 animate-slide-up delay-1">
              {currentQuestion.type === 'fill_blank' ? (
                <div className="space-y-3">
                  {currentQuestion.fillBlankOptions?.map((option, index) => {
                    const correctIdx = feedback?.correctAnswerId !== undefined ? Number(feedback.correctAnswerId) : currentQuestion.correctFillBlankIndex;
                    const isCorrect = showFeedback && index === correctIdx;
                    const isIncorrect =
                      showFeedback &&
                      answers[currentQuestion.id]?.selected === index &&
                      index !== currentQuestion.correctFillBlankIndex;
                    return (
                      <button
                        key={index}
                        onClick={() => handleAnswerSelect(index)}
                        disabled={showFeedback || isSubmittingAnswer}
                        className={`w-full text-left rounded-2xl border-2 border-[#17264A] shadow-[0_4px_0_#17264A] p-4 sm:p-5 transition-all active:translate-y-[2px] active:shadow-[0_2px_0_#17264A] ${
                          isCorrect
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : isIncorrect
                            ? 'bg-rose-500/20 border-rose-400 text-white'
                            : 'bg-slate-900/70 hover:bg-slate-800/90 text-text-primary'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-9 h-9 rounded-xl border-2 border-[#17264A] bg-amber-400/20 text-amber-300 flex items-center justify-center font-extrabold">
                            {index + 1}
                          </div>
                          <span className="text-base sm:text-lg font-bold">{option}</span>
                          {isCorrect && (
                            <CheckCircle className="w-5 h-5 text-emerald-400 ml-auto flex-shrink-0" />
                          )}
                          {isIncorrect && (
                            <XCircle className="w-5 h-5 text-rose-400 ml-auto flex-shrink-0" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.type === 'true_false' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {currentQuestion.options?.map((option) => {
                    const isTrue =
                      option.id.toLowerCase() === 'true' ||
                      option.text.toLowerCase() === 'true';
                    const correctId = feedback?.correctAnswerId ?? currentQuestion.correctOptionId;
                    const isCorrect = showFeedback && String(option.id) === String(correctId);
                    const isIncorrect =
                      showFeedback &&
                      String(option.id) === String(answers[currentQuestion.id]?.selected) &&
                      String(option.id) !== String(currentQuestion.correctOptionId);

                    return (
                      <button
                        key={option.id}
                        onClick={() => handleAnswerSelect(option.id)}
                        disabled={showFeedback || isSubmittingAnswer}
                        className={`rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A] p-6 sm:p-8 transition-all active:translate-y-[3px] active:shadow-[0_2px_0_#17264A] flex items-center justify-center gap-3 text-white font-extrabold text-xl sm:text-2xl tracking-wide ${
                          isTrue
                            ? 'bg-emerald-500 hover:bg-emerald-400'
                            : 'bg-rose-500 hover:bg-rose-400'
                        } ${
                          showFeedback && !isCorrect && !isIncorrect ? 'opacity-50' : ''
                        } ${isCorrect ? 'ring-4 ring-white/80' : ''} ${
                          isIncorrect ? 'ring-4 ring-rose-200/80' : ''
                        }`}
                      >
                        <span>{option.text.toUpperCase()}</span>
                        {isCorrect && <CheckCircle className="w-6 h-6 text-white flex-shrink-0" />}
                        {isIncorrect && <XCircle className="w-6 h-6 text-white flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.type === 'multiple_choice' ? (
                <div className="space-y-3">
                  {currentQuestion.options?.map((option) => {
                    const correctId = feedback?.correctAnswerId ?? currentQuestion.correctOptionId;
                    const isCorrect = showFeedback && String(option.id) === String(correctId);
                    const isIncorrect =
                      showFeedback &&
                      String(option.id) === String(answers[currentQuestion.id]?.selected) &&
                      !isCorrect;
                    return (
                      <button
                        key={option.id}
                        onClick={() => handleAnswerSelect(option.id)}
                        disabled={showFeedback || isSubmittingAnswer}
                        className={`w-full text-left rounded-2xl border-2 border-[#17264A] shadow-[0_4px_0_#17264A] p-4 sm:p-5 transition-all active:translate-y-[2px] active:shadow-[0_2px_0_#17264A] ${
                          isCorrect
                            ? 'bg-[#8AD927]/25 border-[#6CB514] text-[#17264A]'
                            : isIncorrect
                            ? 'bg-[#F04455]/15 border-[#F04455] text-[#17264A]'
                            : 'bg-[#FFF9E8] hover:bg-[#FFE782] text-[#17264A]'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-9 h-9 rounded-xl border-2 border-[#17264A] bg-blue-500/20 text-blue-300 flex items-center justify-center font-extrabold uppercase">
                            {option.id}
                          </div>
                          <span className="text-base sm:text-lg font-bold">{option.text}</span>
                          {isCorrect && (
                            <CheckCircle className="w-5 h-5 text-emerald-400 ml-auto flex-shrink-0" />
                          )}
                          {isIncorrect && (
                            <XCircle className="w-5 h-5 text-rose-400 ml-auto flex-shrink-0" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Feedback */}
            {showFeedback && feedback && (
              <div className="mt-6 animate-slide-up">
                <Separator className="my-4" />
                <div className={`p-4 rounded-xl ${feedback.isCorrect ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                  <div className="flex items-center gap-3 mb-3">
                    {feedback.isCorrect ? (
                      <CheckCircle className="w-6 h-6 text-green-500" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-500" />
                    )}
                    <div>
                      <p className="font-bold text-text-primary">
                        {feedback.isCorrect ? 'Correct!' : 'Not Quite'}
                      </p>
                      <p className="text-sm text-slate-400">
                        {feedback.isCorrect
                          ? `+${feedback.xpEarned} XP earned`
                          : `The correct answer was: ${feedback.correctAnswerId}`}
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-700/50">
                    <p className="text-sm text-slate-300 mb-2">{feedback.explanation}</p>
                    <p className="text-xs text-slate-500">
                      📖 {feedback.scriptureReference}
                      {feedback.translation && ` (${feedback.translation})`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            {showFeedback && (
              <div className="mt-6 flex justify-end animate-slide-up delay-2">
                <Button
                  onClick={handleNext}
                  size="lg"
                  disabled={isFinishing}
                  className="gap-2 bg-[#2879D8] hover:bg-[#1F66BB] text-white border-2 border-[#17264A] shadow-[0_4px_0_#17264A] font-display"
                >
                  {isLastQuestion ? 'Finish Quiz' : 'Next Question'}
                    <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function QuizPageWrapper() {
  return (
    <Suspense fallback={<div className="game-screen flex items-center justify-center min-h-screen"><FaithLoader fullScreen size="lg" /></div>}>
      <QuizPage />
    </Suspense>
  );
}