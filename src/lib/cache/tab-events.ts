// Cross-tab invalidation signals contain no user data or credentials.
export const PLAYER_EVENT_KEY = 'teyo-player-event-v1';
export type PlayerEvent = 'changed' | 'signed-out';

export function notifyPlayerTabs(event: PlayerEvent) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PLAYER_EVENT_KEY, JSON.stringify({ event, nonce: `${Date.now()}-${Math.random()}` }));
  } catch {
    // Storage can be disabled. The current tab still updates normally.
  }
}

export function subscribePlayerTabs(callback: (event: PlayerEvent) => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PLAYER_EVENT_KEY || !event.newValue) return;
    try {
      const value = JSON.parse(event.newValue) as { event?: unknown };
      if (value.event === 'changed' || value.event === 'signed-out') callback(value.event);
    } catch { /* Ignore malformed or obsolete signals. */ }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
