'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { BookOpen, RotateCcw, House } from 'lucide-react';
import styles from './game-unavailable.module.css';

export function GameUnavailable({ kind, finished, message, restartHref, onRetry }: {
  kind: 'quiz' | 'matching'; finished: boolean; message: string;
  restartHref: string; onRetry: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <section className={styles.card} aria-labelledby="unavailable-title">
    <div className={styles.icon}><BookOpen size={27} aria-hidden="true" /></div>
    <div className={styles.copy}>
      <p className={styles.label}>{kind === 'quiz' ? 'Bible quiz' : 'Match Pairs'}</p>
      <h1 id="unavailable-title" ref={heading} tabIndex={-1}>{finished ? 'Round ended' : kind === 'quiz' ? 'Quiz unavailable' : 'Matching unavailable'}</h1>
      <p>{finished ? 'This saved round can no longer be resumed. Return home or start an available round.' : message}</p>
    </div>
    <div className={styles.actions}>
      {finished ? <Link href={restartHref} className={styles.primary}><RotateCcw size={18} aria-hidden="true" /> {restartHref === '/daily' ? 'View daily challenge' : 'Start a new round'}</Link>
        : <button className={styles.primary} onClick={onRetry}><RotateCcw size={18} aria-hidden="true" /> Try again</button>}
      <Link href="/dashboard" className={styles.secondary}><House size={18} aria-hidden="true" /> Home</Link>
    </div>
  </section>;
}
