import { AppShell } from '@/components/layout/app-shell';
import { Sparkles } from 'lucide-react';

type Shape = 'dashboard' | 'collection' | 'form' | 'game' | 'public' | 'lobby';

export function RouteSkeleton({ shape = 'collection', shell = false }: { shape?: Shape; shell?: boolean }) {
  const content = (
    <main className="page-container space-y-5" role="status" aria-label="Loading page">
      <span className="sr-only">Loading page</span>
      <div aria-hidden="true" className="space-y-5">
        <div className="quest-loading-label"><Sparkles size={18} className="quest-loading-star" /> Preparing your quest</div>
        <div className="ui-skeleton h-36 sm:h-40 rounded-3xl" />
        {shape === 'dashboard' ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className="ui-skeleton h-32 rounded-2xl" />)}
          </div>
        ) : shape === 'game' ? (
          <div className="ui-panel max-w-2xl mx-auto p-5 space-y-3">
            <div className="ui-skeleton h-10 w-4/5" />
            {Array.from({ length: 4 }, (_, i) => <div key={i} className="ui-skeleton h-12" />)}
          </div>
        ) : shape === 'form' || shape === 'public' ? (
          <div className="ui-panel max-w-xl mx-auto p-5 space-y-4">
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="ui-skeleton h-12" />)}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: shape === 'lobby' ? 2 : 4 }, (_, i) => <div key={i} className="ui-skeleton h-24 rounded-2xl" />)}
          </div>
        )}
      </div>
    </main>
  );
  return shell ? <AppShell>{content}</AppShell> : content;
}
