'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { LevelEmblem, XpCoin } from '@/components/icons/game-icons';
import { PASS_SCORE } from '@/lib/game/levels';
import { ResultsArtwork } from './ResultsArtwork';
import styles from './quiz-results.module.css';

export function CompactResults({ title, correct, total, accuracy, xp, level, passed, next, primary, onReview, reviewOpen, children, daily = false, pair = false, homePrimary = false }: {
  title: string; correct: number; total: number; accuracy: number; xp: number; level: number;
  passed?: boolean; next?: number | null; primary: ReactNode; onReview?: () => void;
  reviewOpen?: boolean; children?: ReactNode; daily?: boolean; pair?: boolean; homePrimary?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return <div className={styles.results} data-quiz-results>
    <section className={styles.hero} aria-label="Round results">
      <h1 ref={heading} className={styles.resultTitle} tabIndex={-1}>{title}</h1>
      <ResultsArtwork passed={passed === true} />
    </section>
    <section className={styles.metrics} aria-label="Results summary">
      <div className={styles.metric}><Check size={21} aria-hidden="true" /><div><strong>{correct}/{total}</strong><span>{pair ? 'Matched' : 'Correct'}</span></div></div>
      <div className={styles.metric}><span className={styles.ring} aria-hidden="true" style={{ background: 'conic-gradient(#b7860c ' + accuracy + '%, #e9e0c9 0)' }} /><div><strong>{accuracy}%</strong><span>Accuracy</span></div></div>
      <div className={styles.metric}><XpCoin size={25} aria-hidden="true" /><div><strong>+{xp}</strong><span>XP earned</span></div></div>
    </section>
    {passed === false && <section className={styles.progress} aria-label="Level progress">
      <div className={styles.progressHeading}><strong>Level {level}</strong><span>{accuracy}% / {PASS_SCORE}% required</span></div>
      <div className={styles.progressTrack} role="progressbar" aria-label="Level accuracy" aria-valuenow={accuracy} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: accuracy + '%' }} /><i style={{ left: PASS_SCORE + '%' }} />
      </div>
      <p>{level < 5 && !daily ? PASS_SCORE + '% required to unlock Level ' + (level + 1) : PASS_SCORE + '% required to pass'}</p>
    </section>}
    {passed && next && !daily && <p className={styles.unlockStatus}><LevelEmblem size={24} /> Level {next} available</p>}
    {passed && next && daily && <p className={styles.dailyNote}>Return after the next UTC day begins to play the next daily challenge.</p>}
    <div className={styles.actions}>
      {primary}
      {onReview && <button className={styles.secondary} aria-expanded={!!reviewOpen} aria-controls="answer-review" onClick={onReview}>Review Answers</button>}
      {!homePrimary && <Link className={styles.secondary} href="/dashboard">Home</Link>}
    </div>
    {children}
  </div>;
}
