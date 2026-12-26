'use client';

import Link from 'next/link';
import { ArrowLeft, CalendarDays, Clock3, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';

export default function DailyChallengePage() {
  return (
    <AppShell>
      <main className="page-container space-y-5">
        <Link href="/dashboard" className="quest-back"><ArrowLeft size={18} /> Dashboard</Link>
        <section className="quest-lobby-hero quest-panel">
          <div className="quest-kicker"><CalendarDays size={18} /> Daily challenge</div>
          <h1 className="quest-question">Today’s Scripture quest</h1>
          <p className="max-w-lg leading-relaxed">A fresh set of ten Bible questions each day. Put your knowledge to the test and learn from each answer.</p>
          <div className="my-5 flex flex-wrap gap-3 text-sm font-semibold">
            <span className="quest-reward"><Sparkles size={16} /> Earn XP</span>
            <span className="quest-reward"><Clock3 size={16} /> Resets at midnight UTC</span>
          </div>
          <Link href="/quiz?mode=daily_challenge&count=10" className="quest-action">Start daily challenge</Link>
        </section>
      </main>
    </AppShell>
  );
}
