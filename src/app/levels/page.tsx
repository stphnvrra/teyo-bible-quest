'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { CollectionHero } from '@/components/ui/CollectionHero';
import { QUEST_MODES, QUEST_LEVELS, modeName, levelDifficulty, PASS_SCORE, type QuestMode } from '@/lib/game/levels';
import { Map, CheckCircle2, LockKeyhole, Play } from 'lucide-react';
import styles from '@/components/ui/collection-ui.module.css';

type Progress = { mode: QuestMode; level: number; passed: boolean; best_score: number; attempts: number };

export default function LevelsPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<QuestMode>('quiz');
  const progress = useQuery<Progress[]>({
    queryKey: ['quest-progress', user?.id], enabled: !!user,
    queryFn: async () => {
      const res = await fetch('/api/quests', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error('Unable to load levels.');
      return json.data;
    },
  });
  return <AppShell><main className="page-container space-y-5">
    <CollectionHero eyebrow="Quest map" title="Game levels" description="Complete challenges to unlock the next level. Your progress is saved to your account." icon={Map} />
    <div className={styles.tabs} aria-label="Game modes">{QUEST_MODES.map(m =>
      <button key={m} className={styles.tab} aria-pressed={mode === m} onClick={() => setMode(m)}>{modeName[m]}</button>)}</div>
    <p className="text-text-secondary">{mode === 'matching' ? 'Match every pair to pass.' : `Score at least ${PASS_SCORE}% to pass.`}
      {mode === 'daily_challenge' && ' One attempt can be started each UTC day.'}</p>
    {progress.isPending ? <p role="status">Loading levels…</p> : progress.isError ? <p role="alert">Unable to load levels. <button onClick={() => void progress.refetch()}>Try again</button></p> :
      <ol className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">{QUEST_LEVELS.map(level => {
        const record = progress.data?.find(p => p.mode === mode && p.level === level);
        const unlocked = level === 1 || !!progress.data?.some(p => p.mode === mode && p.level === level - 1 && p.passed);
        const href = mode === 'matching' ? `/matching?level=${level}` : `/quiz?mode=${mode}&level=${level}`;
        return <li key={level} className="ui-panel p-4 space-y-2">
          <div className="ui-icon-tile">{record?.passed ? <CheckCircle2 /> : unlocked ? <Play /> : <LockKeyhole />}</div>
          <h2 className="font-display font-bold text-xl">Level {level}</h2>
          <p className="text-sm">{record?.passed ? 'Completed' : unlocked ? 'Available' : 'Locked'}</p>
          <p className="text-sm text-text-secondary">{mode === 'matching' ? 'Match pairs' : levelDifficulty(level)} {record && `· Best ${record.best_score}%`}</p>
          {unlocked && <Link className="inline-flex min-h-11 items-center font-bold underline" href={href} prefetch={false}>{record?.passed ? 'Replay' : 'Play level'}</Link>}
        </li>;
      })}</ol>}
  </main></AppShell>;
}
