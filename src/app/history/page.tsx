'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { BookOpen, Target, ArrowLeft } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface QuizSession {
  id: string;
  mode: string;
  topic?: string;
  difficulty?: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  xpEarned: number;
  startedAt: string;
  completedAt: string | null;
}

interface MatchingSession {
  id: string;
  score: number;
  pairsMatched: number;
  totalPairs: number;
  timeSeconds: number;
  xpEarned: number;
  startedAt: string;
  completedAt: string | null;
}

export default function HistoryPage() {
  const [quizSessions, setQuizSessions] = useState<QuizSession[]>([]);
  const [matchingSessions, setMatchingSessions] = useState<MatchingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [activeTab, setActiveTab] = useState<'quizzes' | 'matching'>('quizzes');
  const [filterMode, setFilterMode] = useState<string>('all');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [quizzesRes, matchingRes] = await Promise.all([
          fetch('/api/user/history?type=quiz&limit=100'),
          fetch('/api/user/history?type=matching&limit=100'),
        ]);
        
        const quizzesData = await quizzesRes.json();
        const matchingData = await matchingRes.json();
        
        if (!quizzesRes.ok || !matchingRes.ok || !quizzesData.success || !matchingData.success) throw new Error('History could not be loaded.');
        if (quizzesData.success) setQuizSessions(quizzesData.data.map((q: Record<string, unknown>) => ({
          id: q.id, mode: q.mode, topic: q.topic, difficulty: q.difficulty,
          score: q.score ?? 0, totalQuestions: q.total_questions ?? q.totalQuestions ?? 0,
          correctAnswers: q.correct_answers ?? q.correctAnswers ?? 0, xpEarned: q.xp_earned ?? q.xpEarned ?? 0,
          startedAt: q.started_at ?? q.startedAt, completedAt: q.completed_at ?? q.completedAt ?? null,
        } as unknown as QuizSession)));
        if (matchingData.success) setMatchingSessions(matchingData.data.map((m: Record<string, unknown>) => ({
          id: m.id, score: m.score ?? 0, pairsMatched: m.pairs_matched ?? m.pairsMatched ?? 0,
          totalPairs: m.total_pairs ?? m.totalPairs ?? 0, timeSeconds: m.time_seconds ?? m.timeSeconds ?? 0,
          xpEarned: m.xp_earned ?? m.xpEarned ?? 0, startedAt: m.started_at ?? m.startedAt,
          completedAt: m.completed_at ?? m.completedAt ?? null,
        } as unknown as MatchingSession)));
      } catch (error) {
        console.error('Failed to fetch history:', error);
        setLoadError('History could not be loaded. Check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [retry]);

  const filteredQuizzes = quizSessions.filter(q => {
    if (filterMode !== 'all' && q.mode !== filterMode) return false;
    if (filterDifficulty !== 'all' && q.difficulty !== filterDifficulty) return false;
    return true;
  });

  const filteredMatching = filterMode === 'all' || filterMode === 'matching'
    ? matchingSessions
    : [];

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" role="status" aria-label="Loading history" />
      </main>
    );
  }

  if (loadError) return <AppShell><main className="page-container">
    <div className="quest-panel">
      <h1 className="text-xl font-bold">History unavailable</h1>
      <p role="alert" className="my-3">{loadError}</p>
      <button className="quest-action" onClick={() => setRetry(n => n + 1)}>Try again</button>
    </div>
  </main></AppShell>;

  // Render quizzes tab
  const renderQuizzes = () => {
    if (filteredQuizzes.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-800/50 mb-4">
            <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" /></svg>
          </div>
          <h3 className="text-xl font-medium mb-2">No quiz sessions yet</h3>
          <p className="text-slate-400 mb-6">Start your first quiz to see your history here!</p>
          <Link href="/quiz">
            <Button>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" /></svg>
              Start a Quiz
            </Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {filteredQuizzes.map((session) => (
          <Card key={session.id} className="game-card">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex-shrink-0">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253v-13Z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0Z" /></svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium truncate">{session.mode === 'quiz' ? 'Quiz' : session.mode}</h4>
                      {session.topic && (
                        <Badge variant="primary" className="text-xs">{session.topic}</Badge>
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
                    <p className="text-slate-400 text-sm truncate">
                      {session.correctAnswers}/{session.totalQuestions} correct • {session.score}% • +{session.xpEarned} XP
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-slate-500 text-sm">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    +{session.xpEarned} XP
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {session.completedAt ? formatRelativeTime(session.completedAt) : formatRelativeTime(session.startedAt)}
                  </span>
                  {session.difficulty && (
                    <Badge 
                      variant={session.difficulty === 'hard' ? 'danger' : session.difficulty === 'medium' ? 'warning' : 'success'} 
                      className="text-xs"
                    >
                      {session.difficulty}
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  // Render matching tab
  const renderMatching = () => {
    if (filteredMatching.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-800/50 mb-4">
            <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
          </div>
          <h3 className="text-xl font-medium mb-2">No matching games yet</h3>
          <p className="text-slate-400 mb-6">Play your first matching game to see your history!</p>
          <Link href="/matching">
            <Button>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              Play Matching
            </Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {filteredMatching.map((session) => (
          <Card key={session.id} className="game-card">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex-shrink-0">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-medium">Match Pairs</h4>
                    <p className="text-slate-400 text-sm">
                      {session.pairsMatched}/{session.totalPairs} pairs • {session.score}% • +{session.xpEarned} XP
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-slate-500 text-sm">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    +{session.xpEarned} XP
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {formatRelativeTime(session.completedAt || session.startedAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {Math.floor(session.timeSeconds / 60)}:{String(session.timeSeconds % 60).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <AppShell>
      <main className="page-container">
        {/* Header */}
        <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h1 className="font-display text-3xl font-bold text-text-primary">History</h1>
                <p className="text-text-secondary mt-1">Track your progress and review past sessions</p>
              </div>
              <Link href="/dashboard" className="hidden sm:block">
                <Button variant="secondary">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
            </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6" role="tablist" aria-label="Session types">
            <button
              role="tab"
              aria-selected={activeTab === 'quizzes'}
              onClick={() => setActiveTab('quizzes')}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors touch-target flex items-center gap-2 ${
                activeTab === 'quizzes'
                  ? 'bg-primary/20 text-blue-300 border border-primary/40'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface border border-transparent'
              }`}
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Quizzes ({filteredQuizzes.length})
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'matching'}
              onClick={() => setActiveTab('matching')}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors touch-target flex items-center gap-2 ${
                activeTab === 'matching'
                  ? 'bg-brand-purple/20 text-purple-300 border border-brand-purple/40'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface border border-transparent'
              }`}
            >
              <Target className="w-4 h-4" aria-hidden="true" />
              Matching ({filteredMatching.length})
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="filter-mode" className="text-sm text-text-muted">Mode:</label>
              <select
                id="filter-mode"
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="bg-surface border border-border rounded-md px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">All Modes</option>
                <option value="quiz">Quiz</option>
                <option value="daily_challenge">Daily Challenge</option>
                <option value="practice_mistakes">Practice Mistakes</option>
                <option value="matching">Matching</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="filter-difficulty" className="text-sm text-text-muted">Difficulty:</label>
              <select
                id="filter-difficulty"
                value={filterDifficulty}
                onChange={(e) => setFilterDifficulty(e.target.value)}
                className="bg-surface border border-border rounded-md px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sessions List */}
        <div className="space-y-4">
          {activeTab === 'quizzes' ? renderQuizzes() : renderMatching()}
        </div>
      </main>
    </AppShell>
  );
}