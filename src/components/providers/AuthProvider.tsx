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

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
  clearLocalSession: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const previousUserId = useRef<string | undefined>(undefined);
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

  const [supabase] = useState(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ));

  const fetchUser = useCallback(async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      const oldId = previousUserId.current;
      if (oldId && oldId !== session?.user.id) await clearPrivateData(oldId);
      previousUserId.current = session?.user.id;
      setSession(session);
      setUser(session?.user ?? null);
      return !!session;
    } catch (error) {
      console.error('Error fetching user:', error);
      setSession(null);
      setUser(null);
      return false;
    } finally {
      setLoading(false);
    }
  }, [supabase, clearPrivateData]);

  useEffect(() => {
    // Supabase emits INITIAL_SESSION after registering the subscription.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const oldId = previousUserId.current;
      const newId = session?.user.id;
      if (oldId && oldId !== newId) {
        void clearPrivateData(oldId);
      }
      previousUserId.current = newId;
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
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
    const response = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (!response?.ok) throw new Error('Could not log out. Please try again.');
    await clearLocalSession();
  };

  const refreshUser = () => fetchUser();

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut, clearLocalSession, refreshUser }}>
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
