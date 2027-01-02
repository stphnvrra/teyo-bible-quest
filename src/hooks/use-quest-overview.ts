'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import type { QuestOverview } from '@/lib/game/quest-overview';

export function useQuestOverview() {
  const { user } = useAuth();
  return useQuery<QuestOverview>({
    queryKey: ['attempts', user?.id], enabled: !!user, staleTime: 0, refetchOnMount: 'always',
    queryFn: async () => {
      const response = await fetchWithTimeout('/api/attempts', { cache: 'no-store' });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error('Unable to load game progress.');
      return json.data;
    },
  });
}
