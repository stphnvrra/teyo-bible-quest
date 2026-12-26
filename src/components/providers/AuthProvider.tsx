'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';

type User = SupabaseUser;
import { createBrowserClient } from '@supabase/ssr';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | undefined>(undefined);
  const clearPrivateData = useCallback(async (id: string) => {
    for (const key of ['user', 'history', 'leaderboard', 'attempts']) {
      await queryClient.cancelQueries({ queryKey: [key, id] });
      queryClient.removeQueries({ queryKey: [key, id] });
    }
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
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
    } catch (error) {
      console.error('Error fetching user:', error);
      setSession(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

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

  const signOut = async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (previousUserId.current) await clearPrivateData(previousUserId.current);
    if (!response?.ok) throw new Error('Could not log out. Please try again.');
    previousUserId.current = undefined;
    setUser(null);
    setSession(null);
  };

  const refreshUser = async () => {
    await fetchUser();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut, refreshUser }}>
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
