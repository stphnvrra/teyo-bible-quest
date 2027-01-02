'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, AlertTriangle, Award, CheckCircle2, Info, LockOpen, Sparkles, WifiOff, X } from 'lucide-react';
import styles from './toast.module.css';

export type ToastKind = 'success' | 'info' | 'warning' | 'error' | 'xp' | 'achievement' | 'unlock';
export type ToastInput = {
  kind: ToastKind;
  title: string;
  message?: string;
  /** Stable event ID, particularly useful for confirmed rewards. */
  key?: string;
  action?: { label: string; onClick: () => void };
};
type Toast = ToastInput & { id: number; dedupeKey: string };
type ToastContextValue = { notify: (toast: ToastInput) => void; dismiss: (id: number) => void };
const ToastContext = createContext<ToastContextValue | null>(null);
const durations: Record<ToastKind, number | null> = {
  success: 4000, info: 4000, warning: 6000, error: null, xp: 3000, achievement: 5000, unlock: 5000,
};
const icons = {
  success: CheckCircle2, info: Info, warning: AlertTriangle, error: AlertCircle, xp: Sparkles, achievement: Award, unlock: LockOpen,
};
const VISIBLE = 3;
const LIMIT = 12;

function ToastItem({ toast, dismiss }: { toast: Toast; dismiss: (id: number) => void }) {
  const remaining = useRef(durations[toast.kind]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const Icon = toast.kind === 'warning' && toast.key === 'network-offline' ? WifiOff : icons[toast.kind];
  useEffect(() => {
    if (hovered || focused || remaining.current === null) return;
    const start = performance.now();
    const timer = window.setTimeout(() => dismiss(toast.id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      if (remaining.current !== null) remaining.current = Math.max(0, remaining.current - (performance.now() - start));
    };
  }, [dismiss, focused, hovered, toast.id]);
  return <li className={styles.item} data-kind={toast.kind}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    }}>
    <span className={styles.icon} aria-hidden="true"><Icon size={22} /></span>
    <div className={styles.content}>
      <div role={toast.kind === 'error' ? 'alert' : 'status'} aria-atomic="true">
        <p className={styles.title}>{toast.title}</p>
        {toast.message && <p className={styles.message}>{toast.message}</p>}
      </div>
      {toast.action && <button className={styles.action} type="button" onClick={() => {
        dismiss(toast.id); toast.action?.onClick();
      }}>{toast.action.label}</button>}
    </div>
    <button className={styles.close} type="button" aria-label={`Dismiss ${toast.title}`} onClick={() => dismiss(toast.id)}><X size={18} /></button>
  </li>;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const sequence = useRef(0);
  const notify = useCallback((input: ToastInput) => {
    const dedupeKey = input.key ?? `${input.kind}:${input.title}:${input.message ?? ''}`;
    const id = ++sequence.current;
    setToasts(current => current.some(item => item.dedupeKey === dedupeKey) ? current
      : [...current, { ...input, id, dedupeKey }].slice(0, LIMIT));
  }, []);
  const dismiss = useCallback((id: number) => setToasts(current => current.filter(item => item.id !== id)), []);
  useEffect(() => {
    let offline = false;
    const onOffline = () => {
      offline = true;
      notify({ kind: 'warning', title: 'You’re offline', message: 'Some features may be unavailable.', key: 'network-offline' });
    };
    const onOnline = () => {
      if (!offline) return;
      offline = false;
      setToasts(current => current.filter(item => item.dedupeKey !== 'network-offline'));
      notify({ kind: 'success', title: 'Connection restored', key: 'network-online' });
    };
    if (!navigator.onLine) onOffline();
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [notify]);
  return <ToastContext.Provider value={{ notify, dismiss }}>
    {children}
    {toasts.length > 0 && <ol className={styles.viewport} aria-label="Notifications">
      {toasts.slice(0, VISIBLE).map(toast => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />)}
    </ol>}
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast requires ToastProvider');
  return context;
}
