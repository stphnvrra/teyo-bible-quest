'use client';

import { useEffect, useRef } from 'react';
import { Gift, X } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { markDailyRewardPrompted, wasDailyRewardPrompted } from '@/lib/cache/daily-reward-prompt';
import { DailyLoginRewards, useDailyLoginStatus } from './DailyLoginRewards';
import styles from './daily-reward-modal.module.css';

export function DailyRewardModal() {
  const { user } = useAuth();
  return user ? <DailyRewardPrompt key={user.id} userId={user.id} /> : null;
}

function DailyRewardPrompt({ userId }: { userId: string }) {
  const status = useDailyLoginStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  const day = status.data?.today;
  const claimed = status.data?.claimedToday;
  const ready = status.isSuccess && status.isFetchedAfterMount;

  useEffect(() => {
    const element = dialog.current;
    if (!element || !ready || !day || claimed !== false || wasDailyRewardPrompted(userId, day)) return;
    if (!element.open) element.showModal();
    markDailyRewardPrompted(userId, day);
  }, [userId, day, claimed, ready]);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="daily-login-title"
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
          event.currentTarget.close();
      }}>
        <div className={styles.top}>
          <span><Gift size={17} aria-hidden="true" /> Welcome back</span>
          <button type="button" className={styles.close} aria-label="Close daily rewards" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <DailyLoginRewards compact />
        <div className={styles.footer}>
          <button type="button" onClick={() => dialog.current?.close()}>Back to home</button>
        </div>
    </dialog>
  );
}
