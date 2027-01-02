'use client';

import { publicImage } from '@/lib/public-image';

import { useEffect } from 'react';
import { useQuestOverview } from '@/hooks/use-quest-overview';
import { homeAction, modeAction, attemptLabel, levelItemCount } from '@/lib/game/quest-overview';
import { type QuestMode } from '@/lib/game/levels';
import { usePlayerData } from '@/hooks/use-player-data';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import styles from '../entry.module.css';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { ComponentSkeleton } from '@/components/ui/Skeletons';
import { LoadingMessage } from '@/components/ui/CenteredLoading';
import { DailyRewardModal } from '@/components/game/DailyRewardModal';
import { GameHeader } from '@/components/game/game-header';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { ArrowRight, Play, type LucideIcon } from 'lucide-react';
import { achievementEmblem } from '@/components/icons/achievement-icon';
import { BibleEmblem, MatchingEmblem, StreakEmblem, LevelEmblem, AccuracyEmblem, DailyEmblem, ReviewEmblem, TrophyEmblem } from '@/components/icons/game-icons';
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
  icon?: string | null;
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
  return <><DailyRewardModal /><DashboardContent /></>;
}

function DashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const quests = useQuestOverview();
  const { data: userData, isPending: loading, error: loadError, refetch } = usePlayerData<UserData>();

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [authLoading, user, router]);

  if (authLoading || (user && loading)) {
    return <AppShell><main className="page-container"><ComponentSkeleton kind="dashboard" message="Preparing your quest…" /></main></AppShell>;
  }

  if (!userData) {
    return <AppShell><main className="page-container"><div className={styles.panel} role="alert">
      <p>{loadError ? 'Could not load your dashboard.' : 'Your session is being restored.'}</p>
      <button className={styles.secondary} onClick={() => void refetch()}>Try again</button>
    </div></main></AppShell>;
  }

  const { profile, stats, levelProgress, recentActivity, achievements } = userData;
  const xpProgress = levelProgress ? xpForNextLevel(userData.stats?.totalXp || 0) : { current: 0, next: 100, progress: 0 };
  const currentLevel = userData.stats?.level || 1;

  const quickStats: { label: string; value: string; icon: LucideIcon; accent: string }[] = [

    { label: 'Streak', value: `${stats?.currentStreak || 0} ${stats?.currentStreak === 1 ? 'day' : 'days'}`, icon: StreakEmblem, accent: 'text-accent bg-accent/15 border-accent/40' },
    { label: 'Accuracy', value: `${stats?.accuracy || 0}%`, icon: AccuracyEmblem, accent: 'text-success bg-success/15 border-success/40' },
  ];

  const heroAction = quests.data ? homeAction(quests.data) : null;
  const gameModes: { id: string; mode?: QuestMode; label: string; description: string; icon: LucideIcon; href?: string }[] = [
    { id: 'quiz', mode: 'quiz', label: 'Bible Trivia', description: 'Choose the right answer.', icon: BibleEmblem },
    { id: 'matching', mode: 'matching', label: 'Match Pairs', description: 'Pair Bible people, places and ideas.', icon: MatchingEmblem },
    { id: 'daily', mode: 'daily_challenge', label: 'Daily Challenge', description: 'New questions every day.', icon: DailyEmblem, href: '/daily' },
    { id: 'practice', mode: 'practice_mistakes', label: 'Practice Mistakes', description: 'Retry missed questions.', icon: ReviewEmblem },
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
      icon: BibleEmblem as LucideIcon,
    })),
    ...(recentActivity?.matching || []).filter(m => !!m.completed_at).slice(0, 2).map(m => ({
      id: m.id,
      title: 'Match Pairs',
      topic: `${m.pairs_matched ?? 0}/${m.total_pairs ?? 0} pairs`,
      score: `${m.score ?? 0}%`,
      xp: m.xp_earned ?? 0,
      date: m.completed_at || m.started_at || '',
      accent: 'text-brand-purple bg-brand-purple/15 border-brand-purple/40',
      icon: MatchingEmblem as LucideIcon,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <AppShell>
      <main className={`page-container space-y-6 ${styles.dashboardLayout}`} data-dashboard>
        <GameHeader
          displayName={profile.displayName || profile.username}
          avatarUrl={profile.avatarUrl}
          level={currentLevel}
          xp={stats?.totalXp ?? 0}
        />

        <section className={`${styles.hero} ${styles.dashboardHero}`} data-dashboard-hero>
          <div className={styles.heroContent}>

            <h1 className={styles.heroTitle}>Welcome back, {profile.displayName || profile.username}!</h1>

            <div className={styles.actions}>
              {heroAction && <Link href={heroAction.href} prefetch={false} className={styles.primary}><Play size={18} fill="currentColor" aria-hidden="true" /> {heroAction.label}</Link>}
              <Link href="/daily" className={styles.secondary}><DailyEmblem size={18} aria-hidden="true" /> Daily Challenge</Link>
            </div>
            {heroAction && <div className={styles.heroAttempt}>
              <p>{heroAction.detail}</p>
            </div>}
            {quests.isPending && <LoadingMessage message="Loading saved games…" />}
            {quests.isError && <p role="alert">Could not load saved games. <button className="underline" onClick={() => void quests.refetch()}>Try again</button></p>}
          </div>
          <Image className={styles.guideHero} src={publicImage("/assets/illustrations/jesus-guide.webp")} alt="" width={480} height={720} sizes="(max-width: 767px) 30vw, 260px" loading="eager" />
        </section>

        <div className={styles.dashGrid}>
          <div className={styles.stack}>
            <section>

              <h2 className={styles.sectionTitle}>Game Modes</h2>
              <div className={`${styles.modeGrid} mt-4`}>
                {gameModes.map(mode => {
                  const status = quests.data?.modes.find(s => s.mode === mode.mode);
                  const attempt = quests.data?.attempts.find(a => a.mode === mode.mode && a.level === status?.level);
                  const action = status ? modeAction(status, quests.data?.attempts ?? []) : null;
                  const href = mode.href ?? action?.href;
                  const hasLevelProgress = !!status && status.maxLevel !== 0 && (mode.id === 'quiz' || mode.id === 'matching');
                  const total = attempt?.total || (status ? levelItemCount(status) : 0);
                  const answered = Math.min(attempt?.answered ?? 0, total);
                  const content = <>
                    <div className={styles.modeHeader}>
                      <span className={styles.icon}><mode.icon size={36} aria-hidden="true" /></span>
                      {status && status.maxLevel !== 0 && mode.id !== 'daily' && <span className={styles.levelTag}>Level {status.level}</span>}
                    </div>
                    <h3 className={styles.cardTitle}>{mode.label}</h3>
                    <p className={styles.muted}>{mode.description}</p>
                    {hasLevelProgress && <div className={styles.cardAttempt}>
                      <p>{attempt ? attemptLabel(attempt) : mode.id === 'matching' ? `${total} pairs` : `${total} questions`}</p>
                      {attempt && total > 0 && <div className={styles.modeProgress} role="progressbar"
                        aria-label={`${mode.label} progress`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}>
                        <span style={{ width: `${100 * answered / total}%` }} />
                      </div>}
                    </div>}
                    <span className={styles.modeAction}>{mode.id === 'daily' ? (attempt ? 'Resume daily challenge' : 'View challenge') : action?.label ?? 'Loading…'} <ArrowRight size={18} aria-hidden="true" /></span>
                  </>;
                  return href ? <Link key={mode.id} href={href} prefetch={false} className={`${styles.card} ${styles.modeCard}`} data-mode={mode.id} data-card-theme={mode.id}>{content}</Link>
                    : <div key={mode.id} className={`${styles.card} ${styles.modeCard}`} data-mode={mode.id} data-card-theme={mode.id}>{content}</div>;
                })}
              </div>
            </section>
            <section className={styles.panel} data-card-theme="history">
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
          <aside className={`${styles.stack} ${styles.dashboardAside}`}>
            <section className={styles.panel}>
              <p className={styles.kicker}><LevelEmblem size={16} aria-hidden="true" /> Player progress</p>
              <p className={`${styles.muted} mb-3`}>{xpProgress.current.toLocaleString()} / {xpProgress.next.toLocaleString()} XP to next level</p>
              <Progress value={xpProgress.progress * 100} max={100} size="md" color="xp" />
              <div className={`${styles.statGrid} mt-4`}>
                {quickStats.map(stat => <div key={stat.label} className={styles.stat}>
                  <stat.icon size={18} aria-hidden="true" className="text-[#246bc2]" />
                  <strong>{stat.value}</strong><span>{stat.label}</span>
                </div>)}
              </div>
            </section>
            <Link href="/leaderboard" className={styles.card} data-card-theme="leaderboard">
              <span className={styles.icon}><TrophyEmblem size={36} aria-hidden="true" /></span>
              <h2 className={styles.cardTitle}>Leaderboard</h2>
              <p className={styles.muted}>See the rankings and manage your visibility.</p>
              <span className={styles.cardLink}>View rankings <ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
            <section className={styles.panel} data-card-theme="achievements">
              <div className="flex items-center justify-between gap-2">
                <h2 className={styles.cardTitle}>Achievements</h2>
                <Link href="/achievements" className={styles.cardLink}>View all <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              {achievements?.length ? achievements.slice(0, 3).map(achievement => {
                const AchievementIcon = achievementEmblem(achievement);
                return <div key={achievement.id} className={styles.activity}>
                <span className={styles.icon}><AchievementIcon size={20} aria-hidden="true" /></span>
                <div><p className="font-bold">{achievement.name}</p><Badge variant="success" size="sm">+{achievement.xpReward} XP</Badge></div>
              </div>; }) : <p className={`${styles.muted} mt-3`}>Play a game to start unlocking achievements.</p>}
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
