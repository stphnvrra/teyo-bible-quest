'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Separator } from '@/components/ui/Separator';
import { BookOpen, CheckCircle, XCircle, Loader2, ArrowLeft, ArrowRight, Sparkles, Target } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';
import { formatRelativeTime } from '@/lib/utils';
import { useGameAudio } from '@/hooks/use-game-audio';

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
  id: string;
  mode: string;
  topic?: string;
  difficulty?: string;
  totalQuestions: number;
  startedAt: string;
}

interface AnswerResult {
  isCorrect: boolean;
  correctAnswer: string;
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
  const [session, setSession] = useState<QuizSession | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string | number; correct: boolean; timeSpent: number }>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState<AnswerResult | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter(a => a.correct).length;

  // Fetch questions and create session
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

        const response = await fetch(`/api/quiz?${params.toString()}`, {
          method: 'POST',
        });
        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error?.message || 'Failed to start quiz');
        }

        setSession(result.data.session);
        setQuestions(result.data.questions);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to start quiz');
      } finally {
        setLoading(false);
      }
    };

    startQuiz();
  }, [mode, topic, difficulty, questionCount]);

  // Submit answer mutation
  const submitAnswerMutation = useMutation({
    mutationFn: async ({ sessionId, questionId, selectedOptionId, timeSpentMs }: {
      sessionId: string;
      questionId: string;
      selectedOptionId?: string;
      timeSpentMs?: number;
    }) => {
      const response = await fetch('/api/quiz', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, questionId, selectedOptionId, timeSpentMs }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error?.message || 'Failed to submit answer');
      return result.data;
    },
    onSuccess: (data) => {
      setFeedback(data);
      setShowFeedback(true);
      
      // Play sound effects
      if (data.isCorrect) {
        playCorrect();
        playXP();
        // Check for streak
        // This would need streak tracking from the API
      } else {
        playIncorrect();
      }
      
      // Update local answer state
      setAnswers(prev => ({
        ...prev,
        [currentQuestion?.id || '']: {
          selected: data.correctAnswer,
          correct: data.isCorrect,
          timeSpent: 0,
        },
      }));
    },
    onError: (error) => {
      setError(error instanceof Error ? error.message : 'Failed to submit answer');
    },
  });

  const handleAnswerSelect = (optionId: string | number) => {
    if (showFeedback || answers[currentQuestion?.id || '']) return;
    
    playClick();
    
    const startTime = Date.now(); // In real app, track from question start
    submitAnswerMutation.mutate({
      sessionId: session?.id || '',
      questionId: currentQuestion?.id || '',
      selectedOptionId: String(optionId),
      timeSpentMs: Date.now() - startTime,
    });
  };

  const handleNext = () => {
    if (isLastQuestion) {
      completeSession();
    } else {
      setShowFeedback(false);
      setFeedback(null);
      setCurrentIndex(prev => prev + 1);
    }
  };

  const completeSession = async () => {
    if (!session) return;
    
    try {
      const response = await fetch('/api/quiz', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, complete: true }),
      });
      const result = await response.json();
      if (result.success) {
        playCompletion();
        playStreak();
        setSessionComplete(true);
        // Invalidate queries to refresh dashboard
        queryClient.invalidateQueries({ queryKey: ['user'] });
      }
    } catch (err) {
      console.error('Failed to complete session:', err);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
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
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-slate-400">No questions available for this configuration.</p>
          <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
        </div>
      </main>
    );
  }

  if (sessionComplete) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center animate-slide-up">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 mb-6">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Quiz Complete!</h1>
          <p className="text-slate-400 mb-8">
            You scored <span className="font-bold text-text-primary">{correctCount}/{questions.length}</span> 
            ({Math.round((correctCount / questions.length) * 100)}%)
          </p>
          <div className="space-y-3">
            <Link href="/dashboard">
              <Button className="w-full" size="lg">
                View Results
              </Button>
            </Link>
            <Link href="/quiz">
              <Button variant="outline" className="w-full" size="lg">
                Play Again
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
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="page-container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <BrandWordmark size="compact" />
          </div>
          
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-text-secondary">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <Progress value={progress} max={100} size="md" color="primary" className="w-48" />
            </div>
          </div>
          
          {session && (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {session.mode}
              </Badge>
              {session.topic && (
                <Badge variant="primary" className="text-xs">
                  {session.topic}
                </Badge>
              )}
              {session.difficulty && (
                <Badge 
                  variant={session.difficulty === 'hard' ? 'danger' : session.difficulty === 'medium' ? 'warning' : 'success'} 
                  className="text-xs"
                >
                  {session.difficulty}
                </Badge>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Question Area */}
      <div className="page-container py-6 pb-20">
        <Card className="game-card">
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
                {currentQuestion.question}
              </h2>
            </div>

            {/* Answer Options */}
            <div className="space-y-3 animate-slide-up delay-1">
              {currentQuestion.type === 'fill_blank' ? (
                <div className="space-y-3">
                  {currentQuestion.fillBlankOptions?.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleAnswerSelect(index)}
                      disabled={showFeedback}
                      className={`answer-card w-full ${
                        showFeedback && index === currentQuestion.correctFillBlankIndex ? 'correct' :
                        showFeedback && answers[currentQuestion.id]?.selected === index && index !== currentQuestion.correctFillBlankIndex ? 'incorrect' :
                        ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full border-2 border-slate-600 flex items-center justify-center text-slate-400 font-medium">
                          {index + 1}
                        </div>
                        <span className="text-base font-medium">{option}</span>
                        {showFeedback && index === currentQuestion.correctFillBlankIndex && (
                          <CheckCircle className="w-5 h-5 text-green-500 ml-auto flex-shrink-0" />
                        )}
                        {showFeedback && answers[currentQuestion.id]?.selected === index && index !== currentQuestion.correctFillBlankIndex && (
                          <XCircle className="w-5 h-5 text-red-500 ml-auto flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'true_false' ? (
                <>
                  {currentQuestion.options?.map((option, index) => (
                    <button
                      key={option.id}
                      onClick={() => handleAnswerSelect(option.id)}
                      disabled={showFeedback}
                      className={`answer-card w-full ${
                        showFeedback && option.id === currentQuestion.correctOptionId ? 'correct' :
                        showFeedback && option.id === answers[currentQuestion.id]?.selected && option.id !== currentQuestion.correctOptionId ? 'incorrect' :
                        ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full border-2 border-slate-600 flex items-center justify-center text-slate-400 font-medium">
                          {option.id}
                        </div>
                        <span className="text-base font-medium">{option.text}</span>
                        {showFeedback && option.id === currentQuestion.correctOptionId && (
                          <CheckCircle className="w-5 h-5 text-green-500 ml-auto flex-shrink-0" />
                        )}
                        {showFeedback && option.id === answers[currentQuestion.id]?.selected && option.id !== currentQuestion.correctOptionId && (
                          <XCircle className="w-5 h-5 text-red-500 ml-auto flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </>
              ) : null}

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
                            : `The correct answer was: ${feedback.correctAnswer}`}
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
              <div className="mt-8 flex items-center justify-between animate-slide-up delay-2">
                <Button 
                  variant="ghost" 
                  onClick={() => router.back()}
                  disabled={showFeedback}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Quit Quiz
                </Button>
                
                <div className="flex items-center gap-3">
                  
                  {showFeedback && (
                    <Button 
                      onClick={handleNext}
                      className="gap-2"
                    >
                      {isLastQuestion ? 'Finish Quiz' : 'Next Question'}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function QuizPageWrapper() {
  return (
    <Suspense fallback={<div className="game-screen flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 text-blue-500 animate-spin" /></div>}>
      <QuizPage />
    </Suspense>
  );
}