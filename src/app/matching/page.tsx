'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Separator } from '@/components/ui/Separator';
import { Target, CheckCircle, XCircle, Loader2, ArrowLeft, ArrowRight, Sparkles, RotateCcw, Trophy } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';
import { FaithLoader } from '@/components/ui/FaithLoader';
import { formatRelativeTime } from '@/lib/utils';
import { useGameAudio } from '@/hooks/use-game-audio';
import { checkMatch } from '@/lib/game/preload-game';

interface MatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

interface MatchingSession {
  sessionId: string;
  totalPairs: number;
  startedAt: string;
}

interface MatchingGameData {
  sessionId: string;
  session: { totalPairs: number };
  leftItems: { id: string; text: string }[];
  rightItems: { id: string; text: string }[];
  correctMatches: { leftId: string; rightId: string }[];
}

interface MatchResult {
  matched: boolean;
}

interface CompleteResult {
  score: number;
  pairsMatched: number;
  totalPairs: number;
  timeSeconds: number;
  xpEarned: number;
}

function MatchingPageContent() {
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
  const [correctMatches, setCorrectMatches] = useState<Record<string, string>>({});
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [isFinishing, setIsFinishing] = useState(false);
  const [isSavingMatch, setIsSavingMatch] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  // Start game using PRELOAD endpoint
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
        setCorrectMatches(
          result.data.correctMatches.reduce((acc: Record<string, string>, m: { leftId: string; rightId: string }) => {
            acc[m.leftId] = m.rightId;
            return acc;
          }, {})
        );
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
    const correctMatch = correctMatches[leftId] === rightId;

    if (correctMatch) {
      setMatches(prev => ({ ...prev, [leftId]: rightId }));
      playMatch();
      playXP();
      setSelectedLeft(null);
      setSelectedRight(null);
      // Save XP immediately for correct match
      submitMatchXP(leftId, rightId);
    } else {
      // Track incorrect attempt
      setIncorrectAttempts(prev => ({
        ...prev,
        [leftId]: (prev[leftId] || 0) + 1,
      }));
      playMismatch();
      // Clear selection after brief delay
      setTimeout(() => {
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 500);
    }
  }, [correctMatches]);

  // Submit match XP to server immediately
  const submitMatchXP = useCallback(async (leftId: string, rightId: string) => {
    if (isSavingMatch) return;
    
    try {
      setIsSavingMatch(true);
      const response = await fetch('/api/matching', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: gameData?.sessionId,
          leftId,
          rightId,
          timeSpentMs: 0,
        }),
      });
      const result = await response.json();
      if (!result.success) {
        console.warn('Failed to save match XP:', result.error?.message);
      }
    } catch (err) {
      console.warn('Failed to save match XP:', err);
    } finally {
      setIsSavingMatch(false);
    }
  }, [gameData?.sessionId]);

  const handleLeftClick = useCallback((id: string) => {
    if (matches[id] || isComplete) return;

    if (selectedLeft === id) {
      setSelectedLeft(null);
    } else {
      setSelectedLeft(id);
      playClick();
      // Auto-match if right is already selected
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
      // Auto-match if left is already selected
      if (selectedLeft) {
        handleMatchAttempt(selectedLeft, id);
      }
    }
  }, [selectedLeft, selectedRight, matches, isComplete, handleMatchAttempt]);

  const handleComplete = async () => {
    if (!gameData) return;
    if (isFinishing) return;
    
    const timeSeconds = Math.floor((Date.now() - startTime) / 1000);

    playCompletion();
    playXP();

    setIsFinishing(true);
    setFinishError('');

    try {
      const response = await fetch('/api/matching', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: gameData.sessionId,
          pairsMatched: matchedCount,
          totalPairs: gameData.correctMatches.length,
          timeSeconds,
        }),
      });
      const result = await response.json();

      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ['user-stats'] });
        setIsComplete(true);
      } else {
        throw new Error(result.error?.message || 'Failed to complete game');
      }
    } catch (err) {
      console.error('Failed to complete game:', err);
      setFinishError(err instanceof Error ? err.message : 'Failed to complete game');
      setIsFinishing(false);
    }
  };

  const matchedCount = Object.keys(matches).length;

  const getItemClasses = (id: string, isLeft: boolean) => {
    const isMatched = isLeft ? matches[id] : Object.values(matches).includes(id);
    const isSelected = isLeft ? selectedLeft === id : selectedRight === id;
    const incorrectCount = isLeft ? incorrectAttempts[id] : 0;

    let classes = 'match-item ';
    if (isMatched) classes += 'matched ';
    if (isSelected) classes += 'selected ';
    if (incorrectCount > 0 && !isMatched) classes += 'incorrect ';

    return classes;
  };

  // Render loading/error/empty states with FaithLoader
  if (loading) {
    return (
      <main className="game-screen">
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="page-container flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <BrandWordmark size="compact" />
            </div>
          </div>
        </header>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <div className="text-center">
            <FaithLoader size="md" message="Setting up your game..." />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="game-screen">
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="page-container flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <BrandWordmark size="compact" />
            </div>
          </div>
        </header>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
          <div className="text-center">
            <p className="text-red-500 mb-4">Error: {error}</p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </div>
        </div>
      </main>
    );
  }

  if (!gameData) {
    return (
      <main className="game-screen">
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="page-container flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <BrandWordmark size="compact" />
            </div>
          </div>
        </header>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <div className="text-center">
            <p className="text-text-secondary">Loading game...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="game-screen">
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
                Match each item with its correct pair
              </span>
              <Progress value={matchedCount} max={gameData.session.totalPairs} size="md" color="primary" className="w-48" />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono text-lg font-bold text-text-primary">
              {matchedCount} / {gameData.session.totalPairs}
            </span>
          </div>
        </div>
      </header>

      <div className="page-container py-6 pb-20">
        <div className="animate-slide-up mb-8">
          <h1 className="font-display text-2xl font-bold text-text-primary mb-1">Matching Game</h1>
          <p className="text-text-secondary">Match each item on the left with its correct pair on the right</p>
        </div>

        <Card className="game-card">
          <CardContent className="p-6">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Left Column */}
              <div className="space-y-2">
                {gameData.leftItems.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleLeftClick(item.id)}
                    disabled={!!matches[item.id] || isComplete}
                    className={`${getItemClasses(item.id, true)} flex items-center justify-between p-3 rounded-xl transition-all duration-200 
                      bg-slate-800/50 border-2 
                      ${matches[item.id] ? 'border-green-500 bg-green-500/10' : 
                        selectedLeft === item.id ? 'border-blue-500 bg-blue-500/10' : 
                        incorrectAttempts[item.id] > 0 ? 'border-red-500 bg-red-500/10' : 
                        'border-slate-700 hover:border-slate-600'}
                    `}
                  >
                    <span className="text-sm font-medium w-8 text-center text-slate-400">{index + 1}</span>
                    <span className="flex-1 text-left font-medium">{item.text}</span>
                    {matches[item.id] && (
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    )}
                    {selectedLeft === item.id && !matches[item.id] && (
                      <span className="w-5 h-5 text-blue-400 flex-shrink-0">▸</span>
                    )}
                  </button>
                ))}
              </div>

              {/* Center Arrow */}
              <div className="flex items-center justify-center lg:hidden">
                <RotateCcw className="w-10 h-10 text-slate-500" />
              </div>

              {/* Right Column */}
              <div className="space-y-2">
                {gameData.rightItems.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleRightClick(item.id)}
                    disabled={!!Object.values(matches).includes(item.id) || isComplete}
                    className={`${getItemClasses(item.id, false)} flex items-center justify-between p-3 rounded-xl transition-all duration-200 
                      bg-slate-800/50 border-2 
                      ${matches[item.id] ? 'border-green-500 bg-green-500/10' : 
                        selectedRight === item.id ? 'border-blue-500 bg-blue-500/10' : 
                        'border-slate-700 hover:border-slate-600'}
                    `}
                  >
                    {Object.values(matches).includes(item.id) && (
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    )}
                    <span className="flex-1 text-right font-medium pr-2">{item.text}</span>
                    <span className="text-sm font-medium w-8 text-center text-slate-400">{index + 1}</span>
                    {selectedRight === item.id && !Object.values(matches).includes(item.id) && (
                      <span className="w-5 h-5 text-blue-400 flex-shrink-0">▸</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:hidden h-8" />
            
            {/* Center Arrow for Desktop */}
            <div className="hidden lg:flex items-center justify-center lg:col-span-1">
              <div className="text-center">
                <RotateCcw className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                <p className="text-xs text-slate-500 font-medium">Match the pairs</p>
              </div>
            </div>

            {/* Results */}
            <div className="mt-8 pt-6 border-t border-slate-700/50 animate-slide-up">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">{matchedCount} / {gameData.session.totalPairs} matched</span>
                <span className="text-slate-400">
                  {isComplete ? 'Complete!' : 'In Progress'}
                </span>
              </div>
              <Progress value={matchedCount} max={gameData.session.totalPairs} size="lg" color="primary" />
              <div className="mt-4 flex items-center justify-between">
                <Button 
                  variant="ghost" 
                  onClick={() => router.back()}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Quit Game
                </Button>
                {isComplete && (
                  <Button 
                    disabled={isFinishing}
                    onClick={handleComplete}
                    className="gap-2"
                  >
                    {isFinishing ? 'Finishing...' : 'Finish Game'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
                {finishError && (
                  <Alert variant="danger" className="mt-4">
                    {finishError}
                  </Alert>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function MatchingPage() {
  return (
    <Suspense fallback={<div className="game-screen flex items-center justify-center min-h-screen"><FaithLoader fullScreen size="lg" /></div>}>
      <MatchingPageContent />
    </Suspense>
  );
}