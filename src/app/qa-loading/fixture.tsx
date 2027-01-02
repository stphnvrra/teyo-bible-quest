'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { FullPageLoading } from '@/components/ui/CenteredLoading';
import { ComponentSkeleton, type SkeletonKind } from '@/components/ui/Skeletons';
import { Button } from '@/components/ui/Button';

const kinds: readonly SkeletonKind[] = ['dashboard', 'collection', 'form', 'trivia', 'matching', 'leaderboard', 'history', 'profile', 'lobby'];

function FixtureContent() {
  const params = useSearchParams();
  const type = params.get('kind') ?? 'full';
  const [loaded, setLoaded] = useState(false);
  const kind = kinds.find(k => k === type);
  if (loaded) return <main><h1>Quest ready</h1><button onClick={() => setLoaded(false)}>Load again</button></main>;
  return <main style={{ maxWidth: type === 'full' ? undefined : '68rem', margin: 'auto', padding: type === 'full' ? 0 : '1rem' }}>
    <h1 className="sr-only">Loading preview</h1>
    {type === 'full' ? <FullPageLoading message="Loading your quest…" /> :
      type === 'button' ? <Button loading>Save progress</Button> :
      kind ? <ComponentSkeleton kind={kind} message={`Loading ${kind}…`} /> : <p>Unknown fixture</p>}
    <button data-qa-control onClick={() => setLoaded(true)}>Release loading state</button>
  </main>;
}

export function LoadingFixture() {
  return <Suspense fallback={null}><FixtureContent /></Suspense>;
}
