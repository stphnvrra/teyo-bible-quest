'use client';

import { useCallback, useSyncExternalStore } from 'react';

const eventName = 'teyo-ui-preference-change';
const memory = new Map<string, string>();

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null) memory.clear();
    else memory.delete(event.key);
    callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(eventName, callback);
  };
}

// Store only non-sensitive display preferences. Authentication is never inferred here.
export function useStoredPreference<T extends string>(key: string, fallback: T, allowed: readonly T[]) {
  const getSnapshot = useCallback(() => {
    let value: string | null | undefined;
    try { value = memory.get(key) ?? localStorage.getItem(key); } catch { value = memory.get(key); }
    return allowed.includes(value as T) ? value as T : fallback;
  }, [key, fallback, allowed]);
  const getServerSnapshot = useCallback(() => fallback, [fallback]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setValue = useCallback((next: T) => {
    if (!allowed.includes(next)) return;
    try { localStorage.setItem(key, next); memory.delete(key); }
    catch { memory.set(key, next); }
    window.dispatchEvent(new Event(eventName));
  }, [key, allowed]);
  return [value, setValue] as const;
}
