'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check, Gift, LockKeyhole, Star, Trophy } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import styles from './daily-login-rewards.module.css';
import { LoadingMessage } from '@/components/ui/CenteredLoading';

type Reward = { day: number; xp: number; badge: { id: string; name: string; owned: boolean } | null };
export type DailyLoginStatus = { today: string; claimedToday: boolean; lastDay: number | null; nextDay: number; nextReset: string; rewards: Reward[] };
type Claim = { claimed: boolean; awardedXp: number; awardedBadge: string | null; status: DailyLoginStatus };

async function request<T>(method: 'GET' | 'POST'): Promise<T> {
  const response = await fetchWithTimeout('/api/daily-login', { method, cache: 'no-store' });
  const json = await response.json();
  if (!response.ok || !json.success) throw new Error(json.error || 'Unable to load login rewards.');
  const status = method === 'GET' ? json.data : json.data?.status;
  if (!status || !Array.isArray(status.rewards) || typeof status.today !== 'string' ||
      typeof status.claimedToday !== 'boolean' || typeof status.nextDay !== 'number') {
    throw new Error('Invalid reward status.');
  }
  return json.data as T;
}

export function useDailyLoginStatus(refreshOnMount = true) {
  const { user } = useAuth();
  const status = useQuery({
    queryKey: ['daily-login', user?.id], queryFn: () => request<DailyLoginStatus>('GET'), enabled: !!user,
    refetchOnWindowFocus: true, refetchOnMount: refreshOnMount ? 'always' : false,
  });
  const reset = status.data?.nextReset;
  const refetch = status.refetch;
  useEffect(() => {
    if (!refreshOnMount || !reset) return;
    const timer = window.setTimeout(() => { void refetch(); }, Math.max(1000, Math.min(2147483647, Date.parse(reset) - Date.now() + 1000)));
    return () => window.clearTimeout(timer);
  }, [reset, refetch, refreshOnMount]);
  return status;
}

export function DailyLoginRewards({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ['daily-login', user?.id] as const;
  const [message, setMessage] = useState('');
  const status = useDailyLoginStatus(!compact);
  const claim = useMutation({
    mutationFn: () => request<Claim>('POST'),
    onMutate: () => setMessage(''),
    onSuccess: result => {
      client.setQueryData(key, result.status);
      setMessage(result.claimed
        ? `Collected +${result.awardedXp} XP${result.awardedBadge ? ` and the ${result.awardedBadge} badge` : ''}.`
        : 'You already collected today’s reward.');
      if (result.claimed && user) {
        void clearPlayerSnapshot(user.id);
        void client.invalidateQueries({ queryKey: ['user', user.id] });
        void client.invalidateQueries({ queryKey: ['leaderboard'] });
        notifyPlayerTabs('changed');
      }
    },
    onError: () => { void status.refetch(); },
  });
  const data = status.data;
  const completed = data ? (data.claimedToday ? (data.lastDay ?? 0) : data.lastDay === 7 ? 0 : (data.lastDay ?? 0)) : 0;

  const actions = data && <>
    <div className={styles.actions}>
      <button className={styles.claim} disabled={data.claimedToday || claim.isPending}
        onClick={() => claim.mutate()}>
        {claim.isPending ? 'Collecting…' : data.claimedToday ? 'Collected' : `Claim Day ${data.nextDay} · +${data.rewards.find(r => r.day === data.nextDay)?.xp ?? 0} XP`}
      </button>
    </div>
    {message && <p className={styles.notice} role="status">{message}</p>}
    {claim.isError && <p className={styles.error} role="alert">Could not confirm the claim. Your reward status is being refreshed.</p>}
    {status.isError && <p className={styles.error} role="alert">Could not refresh rewards. <button onClick={() => void status.refetch()}>Try again</button></p>}
  </>;

  return (
    <section className={`${styles.rewards} ${compact ? styles.compact : ''}`} aria-labelledby="daily-login-title">
      <div className={styles.heading}>
        <span className={styles.headingIcon}><Gift size={25} aria-hidden="true" /></span>
        <div><p className={styles.eyebrow}>Seven-day reward cycle</p>
          <h2 id="daily-login-title">Daily login rewards</h2>
          <p className={styles.description}>Collect XP each day and earn reader badges along the way. Missed days pause your progress.</p>
        </div>
      </div>
      {!user || status.isPending ? <p className={styles.notice}><LoadingMessage message="Loading rewards…" /></p> :
        status.isError && !data ? <div className={styles.notice} role="alert">
          <p>Rewards could not be loaded.</p><button className={styles.secondary} onClick={() => void status.refetch()}>Try again</button>
        </div> : data && <>
          <div className={styles.progress}><span>Cycle progress</span><strong>{completed} / 7 collected</strong></div>
          <progress className={styles.bar} value={completed} max={7} aria-label="Daily reward cycle progress" />
          {compact && actions}
          <ol className={styles.days} aria-label="Daily rewards">
            {data.rewards.map(reward => {
              const collected = reward.day <= completed;
              const current = reward.day === (data.claimedToday ? data.lastDay : data.nextDay);
              const Icon = reward.badge ? (reward.day === 7 ? Trophy : reward.day === 5 ? Star : BookOpen) : Gift;
              return <li key={reward.day} className={styles.day} data-state={collected ? 'collected' : current ? 'current' : 'locked'}>
                <div className={styles.dayTop}><strong>Day {reward.day}</strong>
                  {collected ? <Check size={16} aria-label="Collected" /> : current ? <span className={styles.today}>Today</span> : <LockKeyhole size={14} aria-label="Upcoming" />}
                </div>
                <span className={styles.rewardIcon}><Icon size={25} aria-hidden="true" /></span>
                <strong className={styles.xp}>+{reward.xp} XP</strong>
                {reward.badge && <span className={styles.badge}>{reward.badge.name}{reward.badge.owned ? ' · Owned' : ' badge'}</span>}
              </li>;
            })}
          </ol>
          {!compact && actions}
        </>}
    </section>
  );
}
