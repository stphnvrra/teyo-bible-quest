'use client';

import Link from 'next/link';
import { useId, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Link2, type LucideIcon } from 'lucide-react';
import { XpIndicator } from './XpIndicator';
import styles from './play.module.css';

export function PlayFrame({
  kind,
  current = 0,
  total = 0,
  confirmExit = false,
  level = 1, xp = null, reward = null, earned = 0, title: customTitle,
  children,
}: {
  kind: 'quiz' | 'matching';
  current?: number;
  total?: number;
  confirmExit?: boolean;
  level?: number;
  xp?: number | null;
  reward?: { id: string; amount: number } | null;
  earned?: number;
  title?: string;
  children: React.ReactNode;
}) {
  const Icon: LucideIcon = kind === 'quiz' ? BookOpen : Link2;
  const title = customTitle || (kind === 'quiz' ? 'Bible Trivia' : 'Match Pairs');
  const percentage = total > 0 ? Math.min(100, Math.max(0, current / total * 100)) : 0;
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const dialogTitle = useId();
  const dialogDescription = useId();

  return (
    <main className={styles.frame}>
      <header className={styles.header}>
        <div className={styles.nav}>
          <Link href="/dashboard" className={styles.back} aria-label="Back to dashboard" onClick={event => {
            if (!confirmExit || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            dialog.current?.showModal();
            cancel.current?.focus();
          }}>
            <ArrowLeft size={19} aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <div className={styles.levelHeader}>
            <strong>{title}</strong><span className={styles.levelBadge}>✦ Level {level}</span>
          </div>
          <div className={styles.headerStats}><XpIndicator total={xp} reward={reward} /><span className={styles.counter} aria-label={total ? `${current} of ${total}` : 'Preparing game'}>
            {total ? `${current} / ${total}` : '—'}
          </span></div>
        </div>
        <div className={styles.track} role="progressbar" aria-label={kind === 'quiz' ? 'Quiz progress' : 'Pairs matched'}
          aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={current}>
          <span style={{ width: `${percentage}%` }} />
        </div>
      </header>
      <div className={styles.body}>
        <div className={styles.intro}>
          <span className={styles.iconTile}><Icon size={23} aria-hidden="true" /></span>
          <div>
            <p className={styles.eyebrow}>Bible Quest</p>
            <p className={styles.title}>{title}</p>
          </div>
        </div>
        {children}
      </div>
      {confirmExit && (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby={dialogTitle} aria-describedby={dialogDescription}>
          <p className={styles.eyebrow}>Leave game</p>
          <h2 id={dialogTitle} className={styles.dialogTitle}>Return to dashboard?</h2>
          <p id={dialogDescription}>This round cannot be resumed after you leave.</p>
          <div className={styles.dialogActions}>
            <button ref={cancel} className={styles.secondary} onClick={() => dialog.current?.close()}>Keep playing</button>
            <button className={styles.action} onClick={() => {
              dialog.current?.close();
              router.push('/dashboard');
            }}>Leave game</button>
          </div>
        </dialog>
      )}
    </main>
  );
}

export function PlayLoading({ kind }: { kind: 'quiz' | 'matching' }) {
  return (
    <PlayFrame kind={kind}>
      <section className={styles.panel} role="status" aria-live="polite" aria-busy="true">
        <p className={styles.eyebrow}>Preparing your {kind === 'quiz' ? 'quiz' : 'pairs'}…</p>
        <div className={styles.skeletonTitle} aria-hidden="true" />
        <div className={styles.choices} aria-hidden="true">
          {[0, 1, 2, 3].map(n => <div key={n} className={styles.skeletonChoice} />)}
        </div>
      </section>
    </PlayFrame>
  );
}
