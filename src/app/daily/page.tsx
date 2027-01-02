'use client';

import { publicImage } from '@/lib/public-image';

import { fetchWithTimeout } from '@/lib/network-request';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import { ArrowLeft, CheckCircle2, Clock3, Sparkles } from 'lucide-react';
import { DailyEmblem as CalendarDays, TrophyEmblem as Trophy } from '@/components/icons/game-icons';
import { AppShell } from '@/components/layout/app-shell';
import { useQuestOverview } from '@/hooks/use-quest-overview';
import { attemptHref } from '@/lib/game/quest-overview';
import { usePlayerData } from '@/hooks/use-player-data';
import styles from '../entry.module.css';
import { DailyLoginRewards } from '@/components/game/DailyLoginRewards';
import { LoadingMessage } from '@/components/ui/CenteredLoading';

type DailyHistory = { date: string; score: number; xpEarned: number };

export default function DailyChallengePage() {
  const { user } = useAuth();
  const quests = useQuestOverview();
  const dailyAttempt = quests.data?.attempts.find(a => a.mode === 'daily_challenge');
  const progress = useQuery<{ mode: string; level: number; passed: boolean }[]>({
    queryKey: ['quest-progress', user?.id], enabled: !!user,
    queryFn: async () => {
      const response = await fetchWithTimeout('/api/quests', { cache: 'no-store' });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error('Unable to load daily progress.');
      return json.data;
    },
  });
  const nextLevel = Math.min(5, 1 + Math.max(0, ...(progress.data ?? [])
    .filter(p => p.mode === 'daily_challenge' && p.passed).map(p => p.level)));
  const player = usePlayerData<{ dailyChallengeHistory: DailyHistory[] }>();
  const today = new Date().toISOString().slice(0, 10);
  const completion = player.data?.dailyChallengeHistory?.find(item => item.date === today);
  return (
    <AppShell>
      <main className="page-container space-y-5" data-card-theme="daily">
        <Link href="/dashboard" className={styles.cardLink}><ArrowLeft size={17} aria-hidden="true" /> Dashboard</Link>
        <section className={`${styles.hero} ${styles.dashboardHero}`}>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><CalendarDays size={16} aria-hidden="true" /> {new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'})} · UTC</p>
            <h1 className={styles.heroTitle}>{completion ? 'Challenge Complete' : 'Daily Challenge'}</h1>
            <p className={styles.heroText}>{completion ? `${completion.score}% · +${completion.xpEarned} XP` : '10 Bible questions'}</p>
            {player.isPending ? <LoadingMessage message="Loading challenge status…" /> : player.isError && !player.data ? (
              <button className={styles.primary} onClick={() => void player.refetch()}>Retry loading status</button>
            ) : completion ? (
              <Link href="/history" className={styles.primary}><CheckCircle2 size={18} aria-hidden="true" /> View History</Link>
            ) : dailyAttempt ? (
              <Link href={attemptHref('daily_challenge', dailyAttempt.level, dailyAttempt)} prefetch={false} className={styles.primary}>Resume Challenge · {dailyAttempt.answered}/{dailyAttempt.total}</Link>
            ) : progress.isError || quests.isError ? (
              <button className={styles.primary} onClick={() => { void progress.refetch(); void quests.refetch(); }}>Retry loading progress</button>
            ) : !progress.data || !quests.data ? <LoadingMessage message="Loading daily progress…" /> : (
              <Link href={`/quiz?mode=daily_challenge&level=${nextLevel}`} prefetch={false} className={styles.primary}>Start Challenge · Level {nextLevel}</Link>
            )}
          </div>
          <Image className={styles.guideHero} src={publicImage("/assets/illustrations/jesus-guide.webp")} alt="" width={480} height={720} />
        </section>
        <DailyLoginRewards />
        <section className={styles.panel}>
          <h2 className={styles.cardTitle}>Challenge details</h2>
          <div className={`${styles.modeGrid} mt-4`}>
            <div className={styles.activity}>
              <span className={styles.icon}><Sparkles size={20} aria-hidden="true" /></span>
              <div><p className="font-bold">Earn XP</p><p className={styles.muted}>Answer questions to earn rewards.</p></div>
            </div>
            <div className={styles.activity}>
              <span className={styles.icon}><Clock3 size={20} aria-hidden="true" /></span>
              <div><p className="font-bold">Daily reset</p><p className={styles.muted}>A new challenge at midnight UTC.</p></div>
            </div>
          </div>
          {completion && <p className={`${styles.muted} mt-3`}><Trophy size={16} className="inline" aria-hidden="true" /> Today’s score {completion.score}% · +{completion.xpEarned} XP</p>}
        </section>
      </main>
    </AppShell>
  );
}
