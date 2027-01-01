import { AppShell } from '@/components/layout/app-shell';
import { CenteredLoading } from './CenteredLoading';
import type { DevotionalMessage } from '@/lib/devotional-messages';
import styles from './loading.module.css';

type Shape = 'dashboard' | 'collection' | 'form' | 'game' | 'public' | 'lobby' | 'leaderboard' | 'history';

/** Keep route loading quiet while preserving the application navigation. */
export function RouteSkeleton({ shape = 'collection', scene, shell = false, message = 'Preparing your quest…', devotional }: {
  shape?: Shape; scene?: 'login' | 'signup' | 'game' | 'app'; shell?: boolean; message?: string; devotional?: DevotionalMessage;
}) {
  const content = <main className={styles.loadingRegion} data-loading-shape={shape} data-loading-scene={scene ?? (shape === 'game' ? 'game' : 'app')}>
    <CenteredLoading message={message} devotional={devotional} />
  </main>;
  return shell ? <AppShell>{content}</AppShell> : content;
}
