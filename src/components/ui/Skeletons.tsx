import type { CSSProperties } from 'react';
import styles from './loading.module.css';

export type SkeletonKind = 'dashboard' | 'collection' | 'form' | 'trivia' | 'matching' | 'leaderboard' | 'history' | 'profile' | 'lobby';

export function SkeletonText({ width = '100%', height = '.8rem' }: { width?: string; height?: string }) {
  return <span aria-hidden="true" className={styles.bone} style={{ width, height } as CSSProperties} />;
}

export function SkeletonButton() {
  return <span aria-hidden="true" className={styles.buttonBone + ' ' + styles.bone} />;
}

function Lines() {
  return <div className={styles.lines}><SkeletonText width="72%" /><SkeletonText /><SkeletonText width="58%" /></div>;
}

export function SkeletonCard() {
  return <div aria-hidden="true" className={styles.cardBone}>
    <span className={styles.iconBone + ' ' + styles.bone} />
    <Lines /><SkeletonButton />
  </div>;
}

export function SkeletonProfile() {
  return <div aria-hidden="true" className={styles.profileBone}>
    <span className={styles.avatarBone + ' ' + styles.bone} /><Lines />
  </div>;
}

export function SkeletonLeaderboard() {
  return <div aria-hidden="true" className={styles.stack}>
    <SkeletonText width="35%" height="1.5rem" />
    {Array.from({ length: 5 }, (_, i) => <div className={styles.rowBone} key={i}>
      <SkeletonText width="1.5rem" /><span className={styles.avatarBone + ' ' + styles.bone} />
      <div className={styles.grow}><SkeletonText width="65%" /></div><SkeletonText width="3rem" />
    </div>)}
  </div>;
}

export function SkeletonHistory() {
  return <div aria-hidden="true" className={styles.stack}>
    {Array.from({ length: 3 }, (_, i) => <div className={styles.cardBone} key={i}>
      <div className={styles.rowBone}><span className={styles.iconBone + ' ' + styles.bone} /><div className={styles.grow}><Lines /></div></div>
      <SkeletonText width="35%" />
    </div>)}
  </div>;
}

export function SkeletonGame({ matching = false }: { matching?: boolean }) {
  return <div aria-hidden="true" className={styles.cardBone}>
    <SkeletonText width="74%" height="1.3rem" /><SkeletonText width="48%" height="1.1rem" />
    {matching ? <div className={styles.matchGrid}>
      {Array.from({ length: 12 }, (_, i) => <SkeletonButton key={i} />)}
    </div> : <div className={styles.stack}>
      {Array.from({ length: 4 }, (_, i) => <SkeletonButton key={i} />)}
    </div>}
  </div>;
}

function SkeletonForm() {
  return <div aria-hidden="true" className={styles.cardBone}>
    <SkeletonProfile />
    {Array.from({ length: 3 }, (_, i) => <div className={styles.lines} key={i}>
      <SkeletonText width="30%" /><SkeletonButton />
    </div>)}
    <SkeletonButton />
  </div>;
}

export function SkeletonContent({ kind }: { kind: SkeletonKind }) {
  if (kind === 'trivia' || kind === 'matching') return <SkeletonGame matching={kind === 'matching'} />;
  if (kind === 'leaderboard') return <SkeletonLeaderboard />;
  if (kind === 'history') return <SkeletonHistory />;
  if (kind === 'profile') return <SkeletonProfile />;
  if (kind === 'form') return <SkeletonForm />;
  return <div aria-hidden="true" className={styles.stack}>
    {kind === 'dashboard' && <>
      <div className={styles.heroBone}><SkeletonText width="48%" height="1.5rem" /><SkeletonButton /></div>
      <SkeletonText width="32%" height="1.4rem" />
    </>}
    <div className={styles.cardGrid}>
      {Array.from({ length: kind === 'collection' ? 3 : 4 }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  </div>;
}

export function ComponentSkeleton({ kind, message }: { kind: SkeletonKind; message: string }) {
  return <div className={styles.skeletonRegion}>
    <span className={styles.srOnly} role="status">{message}</span>
    <div aria-busy="true"><SkeletonContent kind={kind} /></div>
  </div>;
}
