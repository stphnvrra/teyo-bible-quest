import { AppShell } from '@/components/layout/app-shell';
import { FullPageLoading } from './CenteredLoading';
import { ComponentSkeleton, type SkeletonKind } from './Skeletons';
import styles from './loading.module.css';

type Shape = SkeletonKind | 'game' | 'public';

export function RouteSkeleton({ shape = 'collection', scene, shell = false, message = 'Loading your quest…' }: {
  shape?: Shape; scene?: 'login' | 'signup' | 'game' | 'app'; shell?: boolean; message?: string;
}) {
  const content = shape === 'public'
    ? <main className={styles.loadingRegion} data-loading-shape={shape} data-loading-scene={scene ?? 'app'}>
        <FullPageLoading message={message} />
      </main>
    : <main className={shell ? 'page-container' : styles.loadingRegion} data-loading-shape={shape}
        data-loading-scene={scene ?? (shape === 'game' || shape === 'trivia' || shape === 'matching' ? 'game' : 'app')}>
        <ComponentSkeleton kind={shape === 'game' ? 'trivia' : shape} message={message} />
      </main>;
  return shell ? <AppShell>{content}</AppShell> : content;
}
