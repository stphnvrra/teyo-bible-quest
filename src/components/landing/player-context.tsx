'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchWithTimeout } from '@/lib/network-request';
import { useAuth } from '@/components/providers/AuthProvider';
import type { QuestOverview } from '@/lib/game/quest-overview';

type Player = { dailyCompleted: boolean | null; name: string; avatarUrl?: string | null; overview: QuestOverview | null };
type State = { key: string; status: 'ready' | 'error'; player: Player | null };
type Context = { status: 'loading' | 'ready' | 'error'; player: Player | null; retry: () => void };
const PlayerContext = createContext<Context | null>(null);

export function LandingPlayerProvider({ children }: { children: ReactNode }) {
  const { user, loading, initializationError, retryInitialization } = useAuth();
  const key = user?.id ?? 'guest';
  const [state, setState] = useState<State | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (loading) return;
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetchWithTimeout('/api/landing/player', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Account status unavailable');
        const data = await response.json();
        if (!controller.signal.aborted) setState({ key, status: 'ready', player: data.player });
      } catch {
        if (!controller.signal.aborted) setState({ key, status: 'error', player: null });
      }
    }
    void check();
    const refresh = () => { if (document.visibilityState === 'visible') void check(); };
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [key, loading, revision]);
  const current = !loading && state?.key === key ? state : null;
  return <PlayerContext.Provider value={{ status: initializationError ? 'error' : current?.status ?? 'loading', player: current?.player ?? null,
    retry: () => { if (initializationError) void retryInitialization(); setState(null); setRevision(n => n + 1); } }}>{children}</PlayerContext.Provider>;
}

export function useLandingPlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('LandingPlayerProvider is required');
  return context;
}
