'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { ComponentSkeleton } from '@/components/ui/Skeletons';
import { GoldMedal, SilverMedal, BronzeMedal } from '@/components/icons/game-icons';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import Link from 'next/link';
import { CollectionHero } from '@/components/ui/CollectionHero';
import styles from '@/components/ui/collection-ui.module.css';
import { RefreshCw, ChevronLeft, ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { TrophyEmblem as Trophy } from '@/components/icons/game-icons';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/Button';
import { formatNumber, getInitials } from '@/lib/utils';
import { useStoredPreference } from '@/hooks/use-stored-preference';

interface LeaderboardEntry {
  rank: number;
  displayName: string;
  avatarUrl: string | null;
  totalXp: number;
  level: number;
  isCurrentUser: boolean;
}

interface LeaderboardMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  myEntry: LeaderboardEntry | null;
}

const PAGE_SIZE = 20;
const PERIODS = ['all_time', 'weekly', 'monthly'] as const;

function PlayerAvatar({ entry }: { entry: LeaderboardEntry }) {
  const [failed, setFailed] = useState(false);
  return entry.avatarUrl && !failed ? (
    // Player images may come from user-provided hosts or embedded uploads.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={entry.avatarUrl} alt="" onError={() => setFailed(true)}
      className="w-10 h-10 rounded-full object-cover border border-border shrink-0" />
  ) : (
    <span className="grid place-items-center w-10 h-10 rounded-full bg-deep-navy text-white font-bold shrink-0" aria-hidden="true">
      {getInitials(entry.displayName)}
    </span>
  );
}

function LeaderboardRow({ entry }: { entry: LeaderboardEntry }) {
  return (
    <li data-you={entry.isCurrentUser || undefined} className={styles.record + (entry.isCurrentUser ? ' ring-2 ring-primary' : '')}>
      <span className={styles.podiumRank} aria-label={`Rank ${entry.rank}`}>{entry.rank}</span>
      <PlayerAvatar key={entry.avatarUrl} entry={entry} />
      <div className={styles.recordBody}>
        <h3>{entry.displayName} {entry.isCurrentUser && <span className={styles.chip}>You</span>}</h3>
        <p>Level {entry.level}</p>
      </div>
      <span className={styles.rankingXp}>{formatNumber(entry.totalXp)} XP</span>
    </li>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useStoredPreference('teyo-leaderboard-period', 'all_time', PERIODS);
  const [offset, setOffset] = useState(0);
  const [actionError, setError] = useState<string | null>(null);
  const leaderboard = useQuery<{ entries: LeaderboardEntry[]; meta: LeaderboardMeta | null }>({
    queryKey: ['leaderboard', user?.id, period, offset],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const res = await fetchWithTimeout(`/api/leaderboard?limit=${PAGE_SIZE}&offset=${offset}&period=${period}`, { signal });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Unable to load leaderboard.');
      return { entries: json.data || [], meta: json.meta || null };
    },
  });
  const entries = leaderboard.data?.entries ?? [];
  const meta = leaderboard.data?.meta ?? null;
  const loading = leaderboard.isPending;
  const error = actionError || leaderboard.error?.message || null;
  const fetchLeaderboard = async () => {
    setError(null);
    await leaderboard.refetch();
  };

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / PAGE_SIZE)) : 1;
  const myEntryInCurrentPage = entries.some(e => e.isCurrentUser);
  const podium = offset === 0 ? entries.slice(0, 3) : [];
  const remaining = podium.length ? entries.slice(podium.length) : entries;

  return (
    <AppShell>
      <main className="page-container space-y-5" data-card-theme="leaderboard">
        <CollectionHero eyebrow="Global rankings" title="Leaderboard" description="Celebrate the players leading the Bible Quest community." icon={Trophy} image="/assets/landing/leaderboard-trophy.webp" />
        {meta?.myEntry && <section className={styles.record} aria-label="Your ranking">
          <div className={styles.tile + ' ' + styles.gold}><Trophy size={22} /></div>
          <div className={styles.recordBody}><h2 className="font-display font-bold">Your rank #{meta.myEntry.rank}</h2>
            <p className="text-sm text-text-secondary">{formatNumber(meta.myEntry.totalXp)} XP</p></div>
        </section>}
        <div className={styles.tabs} aria-label="Leaderboard timeframe">
          {([{ id: 'all_time', label: 'All time' }, { id: 'weekly', label: 'Weekly' }, { id: 'monthly', label: 'Monthly' }] as const).map(tab => (
            <button key={tab.id} className={styles.tab} aria-pressed={period === tab.id} onClick={() => { setOffset(0); setPeriod(tab.id); }}>
              {tab.label}
            </button>
          ))}
        </div>
        {error && leaderboard.data && <p role="status">Rankings could not be refreshed. <button className={styles.link} onClick={() => void fetchLeaderboard()}>Try again</button></p>}
        {loading ? <ComponentSkeleton kind="leaderboard" message="Loading rankings…" /> :
          error && !leaderboard.data ? <section className={styles.empty} role="alert">
            <AlertCircle className="mx-auto mb-2 text-danger" size={28} />
            <h2 className="font-display text-xl font-bold">Rankings unavailable</h2>
            <p className="my-2">{error}</p><button className={styles.link} onClick={() => void fetchLeaderboard()}><RefreshCw size={16} /> Try again</button>
          </section> : entries.length === 0 ? <section className={styles.empty}>
            <div className={styles.emptyIcon + ' ' + styles.gold}><Trophy size={28} /></div>
            <h2 className="font-display text-xl font-bold">No ranked players yet</h2>
            <p className="my-2 text-text-secondary">Complete a quest to grow your ranking.</p>
            <Link href="/quiz" className={styles.link}>Play a quiz</Link>
          </section> : <section className={styles.panel + ' p-4 sm:p-6 space-y-5'}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold">Rankings</h2>
              <span className={styles.chip}><ShieldCheck size={14} /> {formatNumber(meta?.total ?? entries.length)} players</span>
            </div>
            {podium.length > 0 && <ol className={styles.podium} aria-label="Top ranked players">
              {podium.map((entry, i) => <li key={`${entry.rank}-${i}`} data-rank={entry.rank} data-you={entry.isCurrentUser || undefined} className={styles.podiumCard}>
                <span className={styles.podiumRank} aria-label={`Rank ${entry.rank}`}>
                  {entry.rank === 1 ? <GoldMedal size={19} /> : entry.rank === 2 ? <SilverMedal size={19} /> : entry.rank === 3 ? <BronzeMedal size={19} /> : entry.rank}
                </span>
                <PlayerAvatar key={entry.avatarUrl} entry={entry} />
                <strong>{entry.displayName} {entry.isCurrentUser && '(You)'}</strong>
                <span className="text-sm text-text-secondary">Level {entry.level} · {formatNumber(entry.totalXp)} XP</span>
              </li>)}
            </ol>}
            <ol className="space-y-2" aria-label="Player rankings">
              {remaining.map((entry, i) => <LeaderboardRow key={`${entry.rank}-${i}`} entry={entry} />)}
            </ol>
            {meta?.myEntry && !myEntryInCurrentPage && <div>
              <h3 className="font-display font-bold mb-2">Your position</h3>
              <ul><LeaderboardRow entry={meta.myEntry} /></ul>
            </div>}
            {meta && meta.total > PAGE_SIZE && <nav className="flex items-center justify-between gap-2" aria-label="Leaderboard pagination">
              <Button variant="outline" disabled={!offset} onClick={() => setOffset(p => Math.max(0, p - PAGE_SIZE))}><ChevronLeft size={16} /> Previous</Button>
              <span className="text-sm">Page {currentPage} of {totalPages}</span>
              <Button variant="outline" disabled={!meta.hasMore} onClick={() => setOffset(p => p + PAGE_SIZE)}>Next <ChevronRight size={16} /></Button>
            </nav>}
          </section>}
      </main>
    </AppShell>
  );
}
