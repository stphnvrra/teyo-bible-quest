import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CompletedLevelEmblem, LevelEmblem } from '@/components/icons/game-icons';
import styles from './play.module.css';

export function LevelUnlock({ level, next, href, daily = false }: { level: number; next: number; href: string; daily?: boolean }) {
  return <section className={styles.unlock} aria-label={`Level ${next} unlocked`}>
    <div className={styles.unlockPath}>
      <span><CompletedLevelEmblem size={22} /> Level {level}</span>
      <ArrowRight size={18} aria-hidden="true" />
      <span className={styles.unlockNext}><LevelEmblem size={22} /> Level {next}</span>
    </div>
    <p className="font-bold">Level {next} unlocked</p>
    {daily ? <p>Return after the next UTC day begins to play your next daily challenge.</p> :
      <Link className={styles.action} href={href} prefetch={false}>Continue to Level {next} <ArrowRight size={18} aria-hidden="true" /></Link>}
  </section>;
}
