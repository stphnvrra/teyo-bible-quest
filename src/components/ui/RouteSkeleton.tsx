import { AppShell } from '@/components/layout/app-shell';
import { GameSpinner } from './GameSpinner';
import { devotionalMessages, type DevotionalMessage } from '@/lib/devotional-messages';
import styles from './loading.module.css';
import dashboardStyles from '@/app/entry.module.css';

type Shape = 'dashboard' | 'collection' | 'form' | 'game' | 'public' | 'lobby' | 'leaderboard' | 'history';

/** Layout placeholders are decorative; the status is announced once. */
export function RouteSkeleton({ shape = 'collection', shell = false, message = 'Preparing your quest…', devotional }: {
  shape?: Shape; shell?: boolean; message?: string; devotional?: DevotionalMessage;
}) {
  const content = <main className={`page-container ${styles.loadingRegion}`}>
    <div className={styles.loadingLabel} role="status"><GameSpinner /> <span>{message}</span></div>
    {devotional && <p className={styles.devotional} aria-hidden="true">{devotionalMessages[devotional]}</p>}
    <div role="region" aria-label="Loading content" aria-busy="true">
    <div aria-hidden="true" className={styles.placeholders}>
      {shape === 'dashboard' ? <>
        <div className={styles.skeletonRow}><div className="ui-skeleton h-10 w-10 rounded-full" />
          <div className={styles.skeletonLines}><div className="ui-skeleton h-4 w-1/3" /><div className="ui-skeleton h-3 w-1/5" /></div>
          <div className="ui-skeleton h-8 w-20 rounded-xl" />
        </div>
        <div className={`ui-skeleton ${styles.dashboardHero}`} />
        <div className={dashboardStyles.dashGrid}>
          <div className={dashboardStyles.stack}>
            <div className="ui-skeleton h-7 w-2/5" />
            <div className={dashboardStyles.modeGrid}>
              {Array.from({ length: 4 }, (_, i) => <div key={i} className={styles.skeletonCard}>
                <div className="ui-skeleton h-10 w-10 rounded-lg" /><div className="ui-skeleton h-5 w-3/5" />
                <div className="ui-skeleton h-4 w-4/5" /><div className="ui-skeleton h-8 w-2/3" />
              </div>)}
            </div>
            <div className={styles.skeletonCard}><div className="ui-skeleton h-5 w-1/3" /><div className="ui-skeleton h-10" /></div>
          </div>
          <div className={dashboardStyles.stack}>
            {Array.from({ length: 3 }, (_, i) => <div key={i} className={styles.skeletonCard}>
              <div className="ui-skeleton h-5 w-3/5" /><div className="ui-skeleton h-4 w-4/5" />
              <div className="ui-skeleton h-8" />
            </div>)}
          </div>
        </div>
      </> : shape === 'game' ? <div className="ui-panel max-w-2xl mx-auto p-5 space-y-3">
        <div className="ui-skeleton h-8 w-2/3" />
        <div className="ui-skeleton h-10 w-4/5" />
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="ui-skeleton h-12" />)}
      </div> : shape === 'leaderboard' || shape === 'history' ? <>
        <div className="ui-skeleton h-10 w-1/2 rounded-lg" />
        {Array.from({ length: 5 }, (_, i) => <div key={i} className={styles.skeletonRow}>
          <div className="ui-skeleton h-10 w-10 rounded-full shrink-0" />
          <div className={styles.skeletonLines}><div className="ui-skeleton h-4 w-3/5" /><div className="ui-skeleton h-3 w-2/5" /></div>
        </div>)}
      </> : shape === 'form' || shape === 'public' ? <div className="ui-panel max-w-xl mx-auto p-5 space-y-4">
        <div className="ui-skeleton h-10 w-3/5" />
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="ui-skeleton h-12" />)}
      </div> : <>
        <div className="ui-skeleton h-10 w-1/2 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: shape === 'lobby' ? 2 : 4 }, (_, i) => <div key={i} className="ui-skeleton h-24 rounded-2xl" />)}
        </div>
      </>}
    </div>
    </div>
  </main>;
  return shell ? <AppShell>{content}</AppShell> : content;
}
