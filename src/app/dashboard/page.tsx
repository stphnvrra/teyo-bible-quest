'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Progress, CircularProgress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { Separator } from '@/components/ui/Separator';
import {
  BookOpen,
  Flame,
  Trophy,
  Target,
  Sparkles,
  ArrowRight,
  CalendarDays,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import { xpForNextLevel, formatRelativeTime } from '@/lib/utils';

interface QuizActivity {
  id: string;
  mode?: string;
  topic?: string;
  correct_answers?: number;
  total_questions?: number;
  xp_earned?: number;
  completed_at?: string;
  started_at?: string;
}

interface MatchingActivity {
  id: string;
  pairs_matched?: number;
  total_pairs?: number;
  score?: number;
  xp_earned?: number;
  completed_at?: string;
  started_at?: string;
}

interface AchievementItem {
  id: string;
  name: string;
  description: string;
  xpReward: number;
  earnedAt: string;
}

interface UserData {
  profile: {
    id: string;
    username: string;
    displayName: string;
    email: string | null;
    avatarUrl: string | null;
    createdAt: string;
  };
  stats: {
    totalXp: number;
    level: number;
    currentStreak: number;
    longestStreak: number;
    totalQuizzes: number;
    totalCorrect: number;
    totalQuestions: number;
    accuracy: number;
  } | null;
  levelProgress: {
    currentLevel: number;
    currentXp: number;
    xpForNextLevel: number;
    xpProgressInLevel: number;
    progressPercent: number;
  } | null;
  recentActivity: {
    quizzes: QuizActivity[];
    matching: MatchingActivity[];
  } | null;
  achievements: AchievementItem[] | null;
}

const fetchUserDataRequest = async (): Promise<UserData | null> => {
  try {
    const response = await fetch('/api/user');
    const result = await response.json();
    if (result.success) {
      return result.data as UserData;
    }
    return null;
  } catch (error) {
    console.error('Failed to fetch user data:', error);
    return null;
  }
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
        return;
      }
      const load = async () => {
        const data = await fetchUserDataRequest();
        if (data) setUserData(data);
        setLoading(false);
      };
      load();
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" role="status" aria-label="Loading dashboard" />
      </main>
    );
  }

  if (!userData) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-text-secondary">Failed to load dashboard</p>
      </main>
    );
  }

  const { profile, stats, levelProgress, recentActivity, achievements } = userData;
  const xpProgress = levelProgress ? xpForNextLevel(userData.stats?.totalXp || 0) : { current: 0, next: 100, progress: 0 };
  const currentLevel = userData.stats?.level || 1;

  const quickStats: { label: string; value: string; icon: LucideIcon; accent: string }[] = [
    { label: 'Total XP', value: stats?.totalXp?.toLocaleString() || '0', icon: Sparkles, accent: 'text-warning bg-warning/15 border-warning/40' },
    { label: 'Level', value: currentLevel.toString(), icon: Trophy, accent: 'text-brand-purple bg-brand-purple/15 border-brand-purple/40' },
    { label: 'Streak', value: `${stats?.currentStreak || 0} days`, icon: Flame, accent: 'text-accent bg-accent/15 border-accent/40' },
    { label: 'Accuracy', value: `${stats?.accuracy || 0}%`, icon: Target, accent: 'text-success bg-success/15 border-success/40' },
  ];

  const gameModes: { id: string; label: string; description: string; icon: LucideIcon; accent: string; href: string }[] = [
    {
      id: 'quiz',
      label: 'Quiz',
      description: 'Multiple choice & true/false questions',
      icon: BookOpen,
      accent: 'text-primary-hover bg-primary/15 border-primary/40',
      href: '/quiz',
    },
    {
      id: 'matching',
      label: 'Match Pairs',
      description: 'Connect related Bible concepts',
      icon: Target,
      accent: 'text-brand-purple bg-brand-purple/15 border-brand-purple/40',
      href: '/matching',
    },
    {
      id: 'daily',
      label: 'Daily Challenge',
      description: 'New questions every day',
      icon: CalendarDays,
      accent: 'text-accent bg-accent/15 border-accent/40',
      href: '/daily',
    },
    {
      id: 'history',
      label: 'My History',
      description: 'Review past sessions and scores',
      icon: RotateCcw,
      accent: 'text-success bg-success/15 border-success/40',
      href: '/history',
    },
  ];

  const recentItems = [
    ...(recentActivity?.quizzes || []).slice(0, 3).map(q => ({
      id: q.id,
      title: q.mode === 'quiz' ? 'Quiz' : String(q.mode || 'Quiz'),
      topic: q.topic || 'Mixed',
      score: `${q.correct_answers ?? 0}/${q.total_questions ?? 0}`,
      xp: q.xp_earned ?? 0,
      date: q.completed_at || q.started_at || '',
      accent: 'text-primary-hover bg-primary/15 border-primary/40',
      icon: BookOpen as LucideIcon,
    })),
    ...(recentActivity?.matching || []).slice(0, 2).map(m => ({
      id: m.id,
      title: 'Match Pairs',
      topic: `${m.pairs_matched ?? 0}/${m.total_pairs ?? 0} pairs`,
      score: `${m.score ?? 0}%`,
      xp: m.xp_earned ?? 0,
      date: m.completed_at || m.started_at || '',
      accent: 'text-brand-purple bg-brand-purple/15 border-brand-purple/40',
      icon: Target as LucideIcon,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <AppShell>
      <main className="page-container">
        {/* Welcome */}
        <section className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-text-primary">
                Welcome back, {profile.displayName || profile.username}!
              </h1>
              <p className="text-text-secondary mt-1">Continue your Scripture journey where you left off.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/quiz">
                <Button className="gap-2">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                  New Quiz
                </Button>
              </Link>
              <Link href="/daily">
                <Button variant="secondary" className="gap-2">
                  <Flame className="w-5 h-5" aria-hidden="true" />
                  Daily Challenge
                </Button>
              </Link>
            </div>
          </div>

          {/* Level & XP */}
          <Card className="game-card">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 shrink-0">
                    <CircularProgress
                      value={xpProgress.progress * 100}
                      size={80}
                      strokeWidth={6}
                      color="xp"
                      showValue={false}
                    >
                      <span className="font-display text-2xl font-bold text-text-primary">{currentLevel}</span>
                    </CircularProgress>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-text-primary">Level {currentLevel}</h2>
                    <p className="text-text-secondary">
                      {xpProgress.current.toLocaleString()} / {xpProgress.next.toLocaleString()} XP
                    </p>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-text-secondary">XP to next level</span>
                    <span className="text-sm text-text-muted">{Math.round(xpProgress.progress * 100)}%</span>
                  </div>
                  <Progress value={xpProgress.progress * 100} max={100} size="lg" color="xp" />
                </div>
              </div>

              <Separator className="my-6" />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {quickStats.map((stat) => (
                  <div key={stat.label} className="text-center p-4 rounded-lg bg-surface-elevated border border-border">
                    <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg border mb-3 ${stat.accent}`}>
                      <stat.icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <p className="font-display text-2xl font-bold text-text-primary">{stat.value}</p>
                    <p className="text-text-secondary text-sm">{stat.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Game Modes */}
          <section className="mt-8 mb-8">
            <h2 className="font-display text-2xl font-bold text-text-primary mb-6">Choose Your Game</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {gameModes.map((mode) => (
                <Link key={mode.id} href={mode.href} className="group">
                  <Card variant="elevated" className="h-full transition-colors group-hover:border-primary/50">
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg border mb-4 ${mode.accent}`}>
                        <mode.icon className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-xl font-semibold text-text-primary mb-1">{mode.label}</h3>
                      <p className="text-text-secondary text-sm mb-4 flex-1">{mode.description}</p>
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary-hover">
                        Play Now
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Activity */}
          {recentItems.length > 0 && (
            <section className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold text-text-primary">Recent Activity</h2>
                <Link href="/history" className="text-sm font-semibold text-primary-hover hover:text-blue-300">View All</Link>
              </div>
              <div className="space-y-3">
                {recentItems.map((activity) => (
                  <Card key={activity.id} variant="elevated">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 ${activity.accent}`}>
                        <activity.icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-text-primary truncate">{activity.title}</p>
                        <p className="text-text-secondary text-sm truncate">{activity.topic}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-text-primary">{activity.score}</p>
                        <p className="text-warning text-xs font-semibold">+{activity.xp} XP</p>
                        <p className="text-text-muted text-xs mt-1">{formatRelativeTime(activity.date)}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Achievements Preview */}
          {achievements && achievements.length > 0 && (
            <section className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold text-text-primary">Recent Achievements</h2>
                <Link href="/achievements" className="text-sm font-semibold text-primary-hover hover:text-blue-300">View All</Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {achievements.slice(0, 4).map((achievement) => (
                  <Card key={achievement.id} variant="elevated">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-warning/15 border border-warning/40 flex items-center justify-center shrink-0">
                          <Trophy className="w-6 h-6 text-warning" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-text-primary truncate">{achievement.name}</p>
                          <p className="text-text-secondary text-sm truncate">{achievement.description}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <Badge variant="success" size="sm">+{achievement.xpReward} XP</Badge>
                        <span className="text-text-muted text-xs">{formatRelativeTime(achievement.earnedAt)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Bottom CTA */}
          <section className="mt-12">
            <Card className="game-card text-center p-8 border-primary/30">
              <CardContent>
                <h2 className="font-display text-2xl font-bold text-text-primary mb-2">Ready for Your Next Challenge?</h2>
                <p className="text-text-secondary mb-6 max-w-xl mx-auto">
                  Pick a game mode above or check out the daily challenge to keep your streak alive!
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link href="/quiz" className="w-full sm:w-auto">
                    <Button size="lg" fullWidth>
                      Start a Quiz
                      <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link href="/daily" className="w-full sm:w-auto">
                    <Button size="lg" variant="secondary" fullWidth>
                      <Flame className="w-5 h-5 mr-2" aria-hidden="true" />
                      Daily Challenge
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </section>
      </main>
    </AppShell>
  );
}