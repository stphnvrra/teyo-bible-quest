'use client';

import Link from 'next/link';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { ComingSoon } from '@/components/layout/coming-soon';
import { Button } from '@/components/ui/Button';

/**
 * Daily Challenge page.
 *
 * The daily challenge question pipeline is not yet wired up, so this page
 * shows an honest placeholder with a link into the regular quiz flow.
 */
export default function DailyChallengePage() {
  return (
    <AppShell>
      <main className="page-container">
        <div className="mb-4">
          <Link href="/dashboard">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold text-text-primary">Daily Challenge</h1>
          <p className="text-text-secondary mt-1">A fresh set of questions every day</p>
        </header>

        <div className="game-card rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A]">
          <ComingSoon
            icon={CalendarDays}
            title="Daily Challenge is on the way"
            description="We're preparing a new curated set of questions for every day. In the meantime, keep your streak alive with a regular quiz!"
          >
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/quiz">
                <Button size="lg">Play a Quiz Now</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="secondary" size="lg">Back to Dashboard</Button>
              </Link>
            </div>
          </ComingSoon>
        </div>
      </main>
    </AppShell>
  );
}