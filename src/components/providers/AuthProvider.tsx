'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearDailyRewardPrompt } from '@/lib/cache/daily-reward-prompt';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { notifyPlayerTabs, subscribePlayerTabs } from '@/lib/cache/tab-events';
import { useRouter } from 'next/navigation';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';

type User = SupabaseUser;
import { createBrowserClient } from '@supabase/ssr';
import { fetchWithTimeout } from '@/lib/network-request';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  initializationError: boolean;
  retryInitialization: () => Promise<void>;
  signOut: () => Promise<void>;
  clearLocalSession: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const previousUserId = useRef<string | undefined>(undefined);
  const initializationDeadline = useRef<number | undefined>(undefined);
  const clearPrivateData = useCallback(async (id: string) => {
    clearDailyRewardPrompt(id);
    for (const key of ['user', 'history', 'attempts', 'quest-progress', 'daily-login']) {
      await queryClient.cancelQueries({ queryKey: [key, id] });
      queryClient.removeQueries({ queryKey: [key, id] });
    }
    await queryClient.cancelQueries({ queryKey: ['leaderboard'] });
    queryClient.removeQueries({ queryKey: ['leaderboard'] });
    await clearPlayerSnapshot(id);
  }, [queryClient]);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [initializationError, setInitializationError] = useState(false);

  const [supabase] = useState(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ));

  const fetchUser = useCallback(async () => {
    try {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const { data: { session }, error } = await Promise.race([
        supabase.auth.getSession(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Session initialization timed out')), 15000);
        }),
      ]).finally(() => { if (timer) clearTimeout(timer); });
      if (error) throw error;
      const oldId = previousUserId.current;
      if (oldId && oldId !== session?.user.id) await clearPrivateData(oldId);
      previousUserId.current = session?.user.id;
      setSession(session);
      setUser(session?.user ?? null);
      setInitializationError(false);
      if (initializationDeadline.current) window.clearTimeout(initializationDeadline.current);
      return !!session;
    } catch {
      setSession(null);
      setUser(null);
      setInitializationError(true);
      return false;
    } finally {
      setLoading(false);
    }
  }, [supabase, clearPrivateData]);

  useEffect(() => {
    // Supabase emits INITIAL_SESSION after registering the subscription.
    const deadline = window.setTimeout(() => {
      setInitializationError(true);
      setLoading(false);
    }, 15000);
    initializationDeadline.current = deadline;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.clearTimeout(deadline);
      const oldId = previousUserId.current;
      const newId = session?.user.id;
      if (oldId && oldId !== newId) {
        void clearPrivateData(oldId);
      }
      previousUserId.current = newId;
      setSession(session);
      setUser(session?.user ?? null);
      setInitializationError(false);
      setLoading(false);
    });

    return () => { window.clearTimeout(deadline); subscription.unsubscribe(); };
  }, [supabase, clearPrivateData]);

  useEffect(() => subscribePlayerTabs(event => {
    const id = previousUserId.current;
    if (!id) return;
    if (event === 'signed-out') {
      previousUserId.current = undefined;
      setUser(null);
      setSession(null);
      void clearPrivateData(id);
      router.replace('/login');
      return;
    }
    void clearPlayerSnapshot(id);
    for (const key of ['user', 'history', 'attempts', 'quest-progress', 'daily-login']) {
      void queryClient.invalidateQueries({ queryKey: [key, id] });
    }
    void queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
  }), [clearPrivateData, queryClient, router]);

  const clearLocalSession = useCallback(async () => {
    const id = previousUserId.current;
    previousUserId.current = undefined;
    setUser(null);
    setSession(null);
    notifyPlayerTabs('signed-out');
    if (id) await clearPrivateData(id);
  }, [clearPrivateData]);

  const signOut = async () => {
    const response = await fetchWithTimeout('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (!response?.ok) throw new Error('Could not log out. Please try again.');
    await clearLocalSession();
  };

  const refreshUser = () => fetchUser();
  const retryInitialization = async () => {
    setLoading(true);
    await fetchUser();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, initializationError, retryInitialization, signOut, clearLocalSession, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
