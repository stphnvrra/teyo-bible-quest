'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { Button } from '@/components/ui/Button';

const protectedPages = ['/dashboard', '/quiz', '/matching', '/daily', '/history', '/leaderboard', '/achievements', '/settings'];

export function ProtectedSessionGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { initializationError, loading, retryInitialization } = useAuth();
  const protectedPage = protectedPages.some(path => pathname === path || pathname.startsWith(path + '/'));
  if (!initializationError || !protectedPage) return children;
  return <main className="page-container">
    <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
      <h1 className="font-display text-2xl font-bold">Unable to restore your session</h1>
      <p role="alert">Check your connection and try again, or log in again.</p>
      <div className="flex flex-wrap gap-3">
        <Button loading={loading} onClick={() => void retryInitialization()}>Try again</Button>
        <Link href="/login" className="inline-flex items-center px-4">Log in</Link>
      </div>
    </section>
  </main>;
}
