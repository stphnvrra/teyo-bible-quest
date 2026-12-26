'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './play.module.css';

export function useReadingTimer(questionId: string | null) {
  const deadline = useRef(0);
  const [tick, setTick] = useState<{ id: string; seconds: number } | null>(null);
  useEffect(() => {
    if (!questionId) return;
    deadline.current = Date.now() + 3000;
    let last = 3;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      if (seconds !== last) { last = seconds; setTick({ id: questionId, seconds }); }
      if (seconds === 0) window.clearInterval(timer);
    };
    const timer = window.setInterval(update, 100);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, [questionId]);
  const seconds = questionId ? (tick?.id === questionId ? tick.seconds : 3) : 3;
  return { seconds, ready: seconds === 0, canAdvance: () => !!questionId && Date.now() >= deadline.current && deadline.current > 0 };
}

export function ReadingProgress({ seconds }: { seconds: number }) {
  return <div className={styles.readingTrack} aria-hidden="true"><span style={{ width: `${(3 - seconds) / 3 * 100}%` }} /></div>;
}
