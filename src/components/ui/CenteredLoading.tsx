'use client';

import { useEffect, useState } from 'react';
import { devotionalMessages, selectDevotionalIndex } from '@/lib/devotional-messages';
import { GameSpinner } from './GameSpinner';
import styles from './loading.module.css';

// Updated only after hydration. No random values are rendered on the server.
let lastReflection: number | null = null;

export function FullPageLoading({ message = 'Loading your quest…' }: { message?: string }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let active = true;
    const advance = () => {
      if (!active) return;
      lastReflection = selectDevotionalIndex(lastReflection);
      setIndex(lastReflection);
    };
    queueMicrotask(advance);
    const timer = window.setInterval(advance, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return <div className={styles.fullPage} data-full-page-loading>
    <div className={styles.fullPageContent}>
      <GameSpinner size="lg" />
      <p className={styles.reflection} aria-hidden="true">{devotionalMessages[index].message}</p>
      <span className={styles.status} role="status">{message}</span>
    </div>
  </div>;
}

// Kept for callers that need a full-page status.
export const CenteredLoading = FullPageLoading;

export function LoadingMessage({ message }: { message: string }) {
  return <span className={styles.inlineLoading} role="status">
    <WaveDots /> {message}
  </span>;
}

export function WaveDots() {
  return <span className={styles.waveDots} aria-hidden="true">
    {[0, 1, 2, 3, 4].map(index => <span key={index} style={{ '--dot-index': index } as React.CSSProperties} />)}
  </span>;
}
