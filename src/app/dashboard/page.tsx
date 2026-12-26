'use client';

import { useEffect } from 'react';
import { useQuestOverview } from '@/hooks/use-quest-overview';
import { homeAction, modeAction, attemptLabel } from '@/lib/game/quest-overview';
import { levelDifficulty, matchingDifficulty, type QuestMode } from '@/lib/game/levels';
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
  const quests = useQuestOverview();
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

  const heroAction = quests.data ? homeAction(quests.data) : null;
  const gameModes: { id: string; mode?: QuestMode; label: string; description: string; icon: LucideIcon; href?: string }[] = [
    { id: 'quiz', mode: 'quiz', label: 'Bible Trivia', description: 'Multiple choice and true/false Bible questions.', icon: BookOpen },
    { id: 'matching', mode: 'matching', label: 'Match Pairs', description: 'Connect related biblical people, places, and concepts.', icon: Target },
    { id: 'daily', mode: 'daily_challenge', label: 'Daily Challenge', description: 'New questions every day.', icon: CalendarDays, href: '/daily' },
    { id: 'practice', mode: 'practice_mistakes', label: 'Practice Mistakes', description: 'Revisit questions you previously missed.', icon: RotateCcw },
    { id: 'history', label: 'My History', description: 'Review past sessions and scores.', icon: RotateCcw, href: '/history' },
  ];

  const recentItems = [
    ...(recentActivity?.quizzes || []).filter(q => !!q.completed_at).slice(0, 3).map(q => ({
      id: q.id,
      title: q.mode === 'quiz' ? 'Quiz' : String(q.mode || 'Quiz'),
      topic: q.topic || 'Mixed',
      score: `${q.correct_answers ?? 0}/${q.total_questions ?? 0}`,
      xp: q.xp_earned ?? 0,
      date: q.completed_at || q.started_at || '',
      accent: 'text-[#805507] bg-primary/15 border-primary/40',
      icon: BookOpen as LucideIcon,
    })),
    ...(recentActivity?.matching || []).filter(m => !!m.completed_at).slice(0, 2).map(m => ({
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
      <main className="page-container space-y-6" data-dashboard>
        <GameHeader
          displayName={profile.displayName || profile.username}
          avatarUrl={profile.avatarUrl}
          level={currentLevel}
        />

        <section className={`${styles.hero} ${styles.dashboardHero}`}>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><Sparkles size={16} aria-hidden="true" /> Player dashboard</p>
            <h1 className={styles.heroTitle}>Welcome back, {profile.displayName || profile.username}!</h1>
            <p className={styles.heroText}>Your next Scripture quest is ready. Play, learn, and keep building your progress.</p>
            <div className={styles.actions}>
              {heroAction && <Link href={heroAction.href} prefetch={false} className={styles.primary}><Play size={18} fill="currentColor" aria-hidden="true" /> {heroAction.label}</Link>}
              <Link href="/daily" className={styles.secondary}><CalendarDays size={18} aria-hidden="true" /> Daily Challenge</Link>
            </div>
            {heroAction && <div className={styles.heroAttempt}>
              <p>{heroAction.detail}</p>
              {heroAction.attempt && <div className={styles.attemptTrack} role="progressbar" aria-label="Saved game progress"
                aria-valuenow={heroAction.attempt.answered} aria-valuemin={0} aria-valuemax={heroAction.attempt.total}>
                <span style={{ width: `${100 * heroAction.attempt.answered / heroAction.attempt.total}%` }} />
              </div>}
            </div>}
            {quests.isPending && <p role="status">Loading saved games…</p>}
            {quests.isError && <p role="alert">Could not load saved games. <button className="underline" onClick={() => void quests.refetch()}>Try again</button></p>}
          </div>
          <Image className={styles.guideHero} src="/assets/illustrations/jesus-guide.webp" alt="" width={480} height={720} />
        </section>

        <div className={styles.dashGrid}>
          <div className={styles.stack}>
            <section>
              <p className={styles.kicker}>Game modes</p>
              <h2 className={styles.sectionTitle}>Choose your next activity</h2>
              <div className={`${styles.modeGrid} mt-4`}>
                {gameModes.map(mode => {
                  const status = quests.data?.modes.find(s => s.mode === mode.mode);
                  const attempt = quests.data?.attempts.find(a => a.mode === mode.mode && a.level === status?.level);
                  const action = status ? modeAction(status, quests.data?.attempts ?? []) : null;
                  const href = mode.href ?? action?.href;
                  const content = <>
                    <span className={styles.icon}><mode.icon size={23} aria-hidden="true" /></span>
                    <h3 className={styles.cardTitle}>{mode.label}</h3>
                    {status && mode.id !== 'daily' && <span className={styles.levelTag}>Level {status.level}</span>}
                    <p className={styles.muted}>{mode.description}</p>
                    {status && (mode.id === 'quiz' || mode.id === 'matching') && <p className={styles.modeMeta}>Difficulty · {mode.id === 'matching' ? matchingDifficulty(status.level) : levelDifficulty(status.level)}</p>}
                    {attempt && <div className={styles.cardAttempt}>
                      <p>{attemptLabel(attempt)}</p>
                      <div className={styles.attemptTrack} role="progressbar" aria-label={`${mode.label} saved progress`}
                        aria-valuenow={attempt.answered} aria-valuemin={0} aria-valuemax={attempt.total}>
                        <span style={{ width: `${100 * attempt.answered / attempt.total}%` }} />
                      </div>
                    </div>}
                    <span className={styles.cardLink}>{mode.id === 'history' ? 'View history' : mode.id === 'daily' ? (attempt ? 'Resume daily challenge' : 'View challenge') : action?.label ?? 'Loading…'} <ArrowRight size={16} aria-hidden="true" /></span>
                  </>;
                  return href ? <Link key={mode.id} href={href} prefetch={false} className={`${styles.card} ${styles.modeCard}`} data-mode={mode.id}>{content}</Link>
                    : <div key={mode.id} className={`${styles.card} ${styles.modeCard}`}>{content}</div>;
                })}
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
