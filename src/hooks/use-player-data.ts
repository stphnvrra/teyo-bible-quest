'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import { readPlayerSnapshot, writePlayerSnapshot } from '@/lib/cache/player-snapshot';

export function usePlayerData<T>() {
  const { user } = useAuth();
  const client = useQueryClient();
  const userId = user?.id;
  const query = useQuery<T>({
    queryKey: ['user', userId],
    enabled: !!userId,
    queryFn: async ({ signal }) => {
      const response = await fetchWithTimeout('/api/user', { signal });
      const result = await response.json();
      if (!response.ok || !result.success || result.data?.profile?.id !== userId) {
        throw new Error('Could not load player data.');
      }
      if (userId && !signal.aborted) void writePlayerSnapshot(userId, result.data);
      return result.data as T;
    },
  });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void readPlayerSnapshot(userId).then(snapshot => {
      if (active && snapshot && !client.getQueryData(['user', userId])) {
        client.setQueryData(['user', userId], snapshot.data, { updatedAt: snapshot.savedAt });
      }
    });
    return () => { active = false; };
  }, [client, userId]);

  return query;
}
