'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, Sparkles, Trophy } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { usePlayerData } from '@/hooks/use-player-data';
import styles from '../entry.module.css';

type DailyHistory = { date: string; score: number; xpEarned: number };

export default function DailyChallengePage() {
  const { data } = usePlayerData<{ dailyChallengeHistory: DailyHistory[] }>();
  const today = new Date().toISOString().slice(0, 10);
  const completion = data?.dailyChallengeHistory?.find(item => item.date === today);
  return (
    <AppShell>
      <main className="page-container space-y-5">
        <Link href="/dashboard" className={styles.cardLink}><ArrowLeft size={17} aria-hidden="true" /> Dashboard</Link>
        <section className={`${styles.hero} ${styles.dashboardHero}`}>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><CalendarDays size={16} aria-hidden="true" /> Daily challenge</p>
            <h1 className={styles.heroTitle}>Today’s Scripture quest</h1>
            <p className={styles.heroText}>A fresh set of ten Bible questions awaits. Learn from each answer and build your daily streak.</p>
            {completion ? (
              <Link href="/history" className={styles.primary}><CheckCircle2 size={18} aria-hidden="true" /> Completed · View history</Link>
            ) : (
              <Link href="/quiz?mode=daily_challenge&count=10" prefetch={false} className={styles.primary}>Start daily challenge</Link>
            )}
          </div>
          <Image className={styles.heroArt} src="/assets/illustrations/scripture-reward.webp" alt="" width={380} height={250} />
        </section>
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
