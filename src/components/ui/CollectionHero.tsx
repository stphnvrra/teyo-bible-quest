import { publicImage } from '@/lib/public-image';
import Image from 'next/image';
import type { LucideIcon } from 'lucide-react';
import styles from './collection-ui.module.css';

export function CollectionHero({ eyebrow, title, description, icon: Icon, image }: {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  image?: string;
}) {
  return (
    <header className={styles.hero}>
      <div className={styles.heroText}>
        <div className={styles.eyebrow}><Icon size={16} aria-hidden="true" /> {eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {image ? (
        <div className={styles.heroArt} aria-hidden="true">
          <Image src={publicImage(image)} alt="" fill sizes="(max-width: 480px) 68px, 150px" />
        </div>
      ) : (
        <div className={styles.heroIcon} aria-hidden="true"><Icon size={32} /></div>
      )}
    </header>
  );
}
