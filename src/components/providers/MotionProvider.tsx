'use client';

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';

type MotionContextValue = { disabled: boolean; setDisabled: (value: boolean) => void };
const MotionContext = createContext<MotionContextValue | null>(null);
const key = 'teyo-reduce-motion';
const eventName = 'teyo-motion-change';
let memoryPreference = false;

function getPreference() {
  try { return localStorage.getItem(key) === 'true'; } catch { return memoryPreference; }
}
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(eventName, callback);
  };
}
function setPreference(value: boolean) {
  memoryPreference = value;
  try { localStorage.setItem(key, String(value)); } catch { /* Keep the in-memory setting. */ }
  window.dispatchEvent(new Event(eventName));
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const disabled = useSyncExternalStore(subscribe, getPreference, () => false);
  useEffect(() => {
    document.documentElement.dataset.motion = disabled ? 'off' : 'on';
  }, [disabled]);
  return <MotionContext.Provider value={{ disabled, setDisabled: setPreference }}>{children}</MotionContext.Provider>;
}

export function useMotion() {
  const context = useContext(MotionContext);
  if (!context) throw new Error('useMotion requires MotionProvider');
  return context;
}
