'use client';

import { useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import styles from './jesus-guide.module.css';

const messages: Record<string, string> = {
  '/': 'Welcome to Bible Quest. Let’s explore Scripture together!',
  '/login': 'Welcome back. Your next quest awaits.',
  '/register': 'Every great quest begins with a first step.',
  '/dashboard': 'Choose a quest and keep growing in Scripture.',
  '/quiz': 'Take your time and read each answer carefully.',
  '/matching': 'Look for the connection between each pair.',
  '/daily': 'Come back each day for a new challenge.',
  '/achievements': 'Celebrate the milestones you have earned.',
  '/leaderboard': 'Celebrate the community’s progress together.',
  '/history': 'Look back at what you have learned.',
  '/settings': 'Make your quest experience your own.',
};

export function JesusGuide() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const message = messages[pathname] ?? 'Welcome to Bible Quest.';
  return (
    <aside className={styles.guide} aria-label="Jesus guide">
      {open && (
        <div className={styles.message} id="jesus-guide-message">
          <button className={styles.close} onClick={() => setOpen(false)} aria-label="Close guide"><X size={17} /></button>
          <Image src="/assets/illustrations/jesus-guide.webp" width={480} height={720} alt="" className={styles.figure} />
          <div><strong>Jesus guide</strong><p>{message}</p></div>
        </div>
      )}
      <button className={styles.toggle} title={open ? "Hide Jesus guide" : "Open Jesus guide"} aria-label={open ? 'Hide Jesus guide' : 'Open Jesus guide'}
        aria-expanded={open} aria-controls={open ? 'jesus-guide-message' : undefined} onClick={() => setOpen(!open)}>
        <Image src="/assets/illustrations/jesus-portrait.webp" width={160} height={160} alt="" className={styles.portrait} />
      </button>
    </aside>
  );
}
