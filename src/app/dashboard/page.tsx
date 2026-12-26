'use client';

import { useEffect } from 'react';
import { usePlayerData } from '@/hooks/use-player-data';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import styles from '../entry.module.css';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { GameHeader } from '@/components/game/game-header';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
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

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { data: userData, isPending: loading, refetch } = usePlayerData<UserData>();

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [authLoading, user, router]);

  if (authLoading || loading) {
    return <AppShell><main className="page-container" aria-label="Loading dashboard" aria-busy="true">
      <div className="ui-skeleton h-56 rounded-3xl" />
    </main></AppShell>;
  }

  if (!userData) {
    return <AppShell><main className="page-container"><div className={styles.panel} role="alert">
      <p>Could not load your dashboard.</p>
      <button className={styles.secondary} onClick={() => void refetch()}>Try again</button>
    </div></main></AppShell>;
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
      <main className="page-container space-y-6">
        <GameHeader
          displayName={profile.displayName || profile.username}
          avatarUrl={profile.avatarUrl}
          level={currentLevel}
          totalXp={stats?.totalXp ?? 0}
        />

        <section className={`${styles.hero} ${styles.dashboardHero}`}>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><Sparkles size={16} aria-hidden="true" /> Player dashboard</p>
            <h1 className={styles.heroTitle}>Welcome back, {profile.displayName || profile.username}!</h1>
            <p className={styles.heroText}>Your next Scripture quest is ready. Play, learn, and keep building your progress.</p>
            <div className={styles.actions}>
              <Link href="/quiz" className={styles.primary}><Play size={18} fill="currentColor" aria-hidden="true" /> Play a quiz</Link>
              <Link href="/daily" className={styles.secondary}><CalendarDays size={18} aria-hidden="true" /> Daily challenge</Link>
            </div>
          </div>
          <Image className={styles.heroArt} src="/assets/illustrations/scripture-reward.webp" alt="" width={380} height={250} />
        </section>

        <div className={styles.dashGrid}>
          <div className={styles.stack}>
            <section>
              <p className={styles.kicker}>Game modes</p>
              <h2 className={styles.sectionTitle}>Choose your next activity</h2>
              <div className={`${styles.modeGrid} mt-4`}>
                {gameModes.map(mode => <Link key={mode.id} href={mode.href} className={`${styles.card} ${styles.modeCard}`} data-mode={mode.id}>
                  <span className={`${styles.icon} ${styles.modeIcon}`}><mode.icon size={23} aria-hidden="true" /></span>
                  <h3 className={styles.cardTitle}>{mode.label}</h3>
                  <p className={styles.muted}>{mode.description}</p>
                  <span className={styles.cardLink}>{mode.id === 'history' ? 'View history' : 'Explore'} <ArrowRight size={16} aria-hidden="true" /></span>
                </Link>)}
              </div>
            </section>
            <section className={styles.panel}>
              <div className="flex items-center justify-between gap-3">
                <h2 className={styles.cardTitle}>Recent activity</h2>
                <Link href="/history" className={styles.cardLink}>View all <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              {recentItems.length ? recentItems.map(activity => <div key={activity.id} className={styles.activity}>
                <span className={styles.icon}><activity.icon size={20} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="font-bold">{activity.title}</p>
                  <p className={styles.muted}>{activity.topic}</p>
                </div>
                <div className={styles.activityEnd}>
                  <strong>{activity.score}</strong>
                  <p className={styles.muted}>+{activity.xp} XP · {formatRelativeTime(activity.date)}</p>
                </div>
              </div>) : <p className={`${styles.muted} mt-3`}>Your completed games will appear here.</p>}
            </section>
          </div>
          <aside className={styles.stack}>
            <section className={styles.panel}>
              <p className={styles.kicker}><Trophy size={16} aria-hidden="true" /> Player progress</p>
              <h2 className={`${styles.sectionTitle} mt-1`}>Level {currentLevel}</h2>
              <p className={`${styles.muted} mb-3`}>{xpProgress.current.toLocaleString()} / {xpProgress.next.toLocaleString()} XP to next level</p>
              <Progress value={xpProgress.progress * 100} max={100} size="md" color="xp" />
              <div className={`${styles.statGrid} mt-4`}>
                {quickStats.map(stat => <div key={stat.label} className={styles.stat}>
                  <stat.icon size={18} aria-hidden="true" className="text-[#246bc2]" />
                  <strong>{stat.value}</strong><span>{stat.label}</span>
                </div>)}
              </div>
            </section>
            <Link href="/leaderboard" className={styles.card}>
              <span className={styles.icon}><Crown size={23} aria-hidden="true" /></span>
              <h2 className={styles.cardTitle}>Leaderboard</h2>
              <p className={styles.muted}>See the rankings and manage your visibility.</p>
              <span className={styles.cardLink}>View rankings <ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
            <section className={styles.panel}>
              <div className="flex items-center justify-between gap-2">
                <h2 className={styles.cardTitle}>Achievements</h2>
                <Link href="/achievements" className={styles.cardLink}>View all <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              {achievements?.length ? achievements.slice(0, 3).map(achievement => <div key={achievement.id} className={styles.activity}>
                <span className={styles.icon}><Trophy size={20} aria-hidden="true" /></span>
                <div><p className="font-bold">{achievement.name}</p><Badge variant="success" size="sm">+{achievement.xpReward} XP</Badge></div>
              </div>) : <p className={`${styles.muted} mt-3`}>Play a game to start unlocking achievements.</p>}
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
