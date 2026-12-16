'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { GameHeader } from '@/components/game/game-header';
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
  Play,
  Crown,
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
      <main className="page-container max-w-5xl mx-auto px-4 py-4 sm:py-6 space-y-6">
        {/* 1. Game HUD Header */}
        <GameHeader
          displayName={profile.displayName || profile.username}
          avatarUrl={profile.avatarUrl}
          level={currentLevel}
          totalXp={stats?.totalXp ?? 0}
          coins={stats?.totalXp ?? 0}
        />

        {/* 2. Hero Welcome & Primary Arcade CTAs */}
        <section className="rounded-3xl bg-white border-2 border-[#17264A] shadow-[0_6px_0_#17264A] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17264A] tracking-tight">
                Welcome back, {profile.displayName || profile.username}!
              </h1>
              <p className="text-sm sm:text-base text-[#43516B] mt-1 font-medium">
                Ready for your next Scripture quest?
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link href="/quiz" className="w-full sm:w-auto">
                <button
                  type="button"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#8AD927] hover:bg-[#77C21D] active:translate-y-0.5 text-[#17264A] font-display font-extrabold text-base tracking-wide border-2 border-[#17264A] shadow-[0_4px_0_#17264A] transition-all cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-[#17264A]" aria-hidden="true" />
                  PLAY NOW
                </button>
              </Link>
              <Link href="/daily" className="w-full sm:w-auto">
                <button
                  type="button"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFD43B] hover:bg-[#F5C518] active:translate-y-0.5 text-[#17264A] font-display font-bold text-base border-2 border-[#17264A] shadow-[0_4px_0_#17264A] transition-all cursor-pointer"
                >
                  <Flame className="w-5 h-5 text-[#FF6B2B]" aria-hidden="true" />
                  Daily Challenge
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* 3. Choose Your Game */}
        <section>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#17264A] mb-4">
            Choose Your Game
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {gameModes.map((mode) => {
              const cardColors: Record<string, string> = {
                quiz: 'bg-[#E8F3FF]',
                matching: 'bg-[#F3EBFF]',
                daily: 'bg-[#FFF4E0]',
                history: 'bg-[#EAF9E2]',
              };
              const iconBg: Record<string, string> = {
                quiz: 'bg-[#2879D8] text-white',
                matching: 'bg-[#7C3AED] text-white',
                daily: 'bg-[#FF922E] text-white',
                history: 'bg-[#58CC02] text-white',
              };
              return (
                <Link
                  key={mode.id}
                  href={mode.href}
                  className={`group rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A] hover:-translate-y-0.5 active:translate-y-0.5 transition-all p-4 sm:p-5 flex flex-col justify-between ${cardColors[mode.id] || 'bg-white'}`}
                >
                  <div>
                    <div
                      className={`inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 border-[#17264A] mb-3 ${iconBg[mode.id] || 'bg-[#2879D8] text-white'}`}
                    >
                      <mode.icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#17264A] leading-tight mb-1">
                      {mode.label}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#43516B] line-clamp-2">
                      {mode.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold text-[#17264A]">
                    Play
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Compact Supporting Player Stats + Level Progress */}
        <section className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white border-2 border-[#E4C34C] p-3 sm:p-4 flex items-center gap-3 shadow-sm"
              >
                <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${stat.accent}`}>
                  <stat.icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-lg sm:text-xl font-extrabold text-[#17264A] leading-tight truncate">
                    {stat.value}
                  </p>
                  <p className="text-xs font-semibold text-[#43516B]">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white border-2 border-[#E4C34C] p-4 flex items-center gap-4 shadow-sm">
            <div className="relative w-14 h-14 shrink-0">
              <CircularProgress
                value={xpProgress.progress * 100}
                size={56}
                strokeWidth={5}
                color="xp"
                showValue={false}
              >
                <span className="font-display text-base font-bold text-[#17264A]">{currentLevel}</span>
              </CircularProgress>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-display text-sm font-bold text-[#17264A]">
                  Level {currentLevel} Progress
                </span>
                <span className="text-xs font-semibold text-[#43516B]">
                  {xpProgress.current.toLocaleString()} / {xpProgress.next.toLocaleString()} XP ({Math.round(xpProgress.progress * 100)}%)
                </span>
              </div>
              <Progress value={xpProgress.progress * 100} max={100} size="md" color="xp" />
            </div>
          </div>
        </section>

        {/* 5. Leaderboard Card & Achievements Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Link
            href="/leaderboard"
            className="group rounded-2xl bg-[#FFF9E8] border-2 border-[#17264A] shadow-[0_5px_0_#17264A] hover:-translate-y-0.5 active:translate-y-0.5 transition-all p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#FFD43B] border-2 border-[#17264A] flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-[#17264A]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-extrabold text-[#17264A]">Leaderboard</h2>
                <p className="text-xs sm:text-sm text-[#43516B] truncate">
                  See top players &amp; your rank
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#17264A] shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>

          <div className="lg:col-span-2 rounded-2xl bg-white border-2 border-[#E4C34C] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-extrabold text-[#17264A]">
                Achievements Preview
              </h2>
              <Link
                href="/achievements"
                className="text-xs sm:text-sm font-display font-bold text-[#2879D8] hover:underline"
              >
                View All
              </Link>
            </div>
            {achievements && achievements.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {achievements.slice(0, 4).map((achievement) => (
                  <div
                    key={achievement.id}
                    className="rounded-xl bg-[#FFFDF5] border border-[#E4C34C] p-3 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-warning/15 border border-warning/40 flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5 text-warning" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#17264A] truncate">{achievement.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="success" size="sm">+{achievement.xpReward} XP</Badge>
                        <span className="text-[11px] text-[#43516B]">{formatRelativeTime(achievement.earnedAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#43516B]">
                Complete quizzes and daily challenges to unlock achievements!
              </p>
            )}
          </div>
        </section>

        {/* Recent Activity */}
        {recentItems.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-extrabold text-[#17264A]">Recent Activity</h2>
              <Link href="/history" className="text-xs sm:text-sm font-display font-bold text-[#2879D8] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-2.5">
              {recentItems.map((activity) => (
                <Card key={activity.id} variant="elevated">
                  <CardContent className="p-3.5 flex items-center gap-3.5">
                    <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 ${activity.accent}`}>
                      <activity.icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-text-primary truncate">{activity.title}</p>
                      <p className="text-text-secondary text-xs truncate">{activity.topic}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-text-primary">{activity.score}</p>
                      <p className="text-warning text-xs font-semibold">+{activity.xp} XP</p>
                      <p className="text-text-muted text-[11px]">{formatRelativeTime(activity.date)}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}