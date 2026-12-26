'use client';

import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, Flame, Heart, Lightbulb, Quote, Sparkles, Star, Trophy, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { CollectionHero } from '@/components/ui/CollectionHero';
import styles from '@/components/ui/collection-ui.module.css';
import { usePlayerData } from '@/hooks/use-player-data';
import { formatRelativeTime } from '@/lib/utils';

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  xpReward: number;
  earnedAt: string;
}

const icons: Record<string, typeof Trophy> = {
  'play-circle': BookOpen, 'book-open': BookOpen, 'check-circle': CheckCircle2,
  flame: Flame, heart: Heart, users: Users, sparkles: Sparkles, quote: Quote,
  lightbulb: Lightbulb, award: Award, star: Star,
};

export default function AchievementsPage() {
  const { data, isPending, error, refetch } = usePlayerData<{ achievements: Achievement[] | null }>();
  const achievements = data?.achievements ?? [];
  const bonus = achievements.reduce((sum, a) => sum + (a.xpReward || 0), 0);

  return (
    <AppShell>
      <main className="page-container space-y-5">
        <CollectionHero eyebrow="Player collection" title="Achievements" description="Your earned badges and milestones, collected in one place." icon={Award} image="/assets/illustrations/scripture-reward.webp" />
        {isPending ? (
          <div className="ui-skeleton h-28" role="status" aria-label="Loading achievements" />
        ) : error && !data ? (
          <div className={styles.empty} role="alert">
            <p>Achievements could not be loaded.</p>
            <button className={styles.link} onClick={() => void refetch()}>Try again</button>
          </div>
        ) : achievements.length === 0 ? (
          <section className={styles.empty}>
            <div className={styles.emptyIcon}><Award size={28} aria-hidden="true" /></div>
            <h2 className="font-display text-xl font-bold">Your first badge awaits</h2>
            <p className="text-text-secondary my-2">Complete a quiz or matching game to start your collection.</p>
            <Link className={styles.link} href="/quiz"><BookOpen size={18} /> Play a quiz</Link>
          </section>
        ) : (
          <>
            <section className={styles.record} aria-label="Achievement totals">
              <div className={styles.tile + ' ' + styles.gold}><Trophy size={24} aria-hidden="true" /></div>
              <div className={styles.recordBody}>
                <h2 className="font-display text-xl font-bold">{achievements.length} badges unlocked</h2>
                <p className="text-text-secondary text-sm">{bonus.toLocaleString()} bonus XP earned</p>
              </div>
            </section>
            <section aria-label="Earned badges" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {achievements.map(a => {
                const Icon = icons[a.icon ?? ''] ?? Trophy;
                return (
                  <article key={a.id} className={styles.panel + ' p-5 ui-enter'}>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className={styles.tile + ' ' + styles.gold}><Icon size={24} aria-hidden="true" /></div>
                      <span className={styles.chip}><CheckCircle2 size={14} /> Unlocked</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-text-primary">{a.name}</h3>
                    <p className="text-sm text-text-secondary mt-1">{a.description}</p>
                    <p className="text-xs text-text-secondary mt-4">Earned {formatRelativeTime(a.earnedAt)} · +{a.xpReward} XP</p>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
