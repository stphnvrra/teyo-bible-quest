'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="page-container">
    <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p>We couldn’t load this page. Please try again.</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className="inline-flex items-center px-4">Go home</Link>
      </div>
    </section>
  </main>;
}
