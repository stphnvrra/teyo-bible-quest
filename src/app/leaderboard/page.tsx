'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Trophy,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/Button';
import { cn, formatNumber, getInitials } from '@/lib/utils';

interface LeaderboardEntry {
  rank: number;
  displayName: string;
  avatarUrl: string | null;
  totalXp: number;
  isCurrentUser: boolean;
}

interface LeaderboardMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  myEntry: LeaderboardEntry | null;
  optedIn: boolean;
  noticeSeen: boolean;
}

const PAGE_SIZE = 20;

function getRankBadgeStyle(rank: number): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  if (rank === 1) {
    return {
      bg: 'bg-[#FFD43B]',
      text: 'text-[#17264A]',
      border: 'border-[#E8B900]',
      label: '1st',
    };
  }
  if (rank === 2) {
    return {
      bg: 'bg-[#C5CFDC]',
      text: 'text-[#17264A]',
      border: 'border-[#A7B5C7]',
      label: '2nd',
    };
  }
  if (rank === 3) {
    return {
      bg: 'bg-[#D99455]',
      text: 'text-[#17264A]',
      border: 'border-[#B8773B]',
      label: '3rd',
    };
  }
  return {
    bg: 'bg-[#FFF1B8]',
    text: 'text-[#17264A]',
    border: 'border-[#E4C34C]',
    label: `#${rank}`,
  };
}

function LeaderboardRow({ entry }: { entry: LeaderboardEntry }) {
  const badge = getRankBadgeStyle(entry.rank);
  const isTopThree = entry.rank <= 3;

  return (
    <li
      className={cn(
        'flex items-center justify-between gap-3 rounded-xl border px-3 py-3 sm:px-4 transition-colors',
        entry.isCurrentUser
          ? 'bg-[#2879D8]/10 border-[#2879D8] ring-2 ring-[#2879D8]/30'
          : isTopThree
            ? 'bg-[#FFF9E8] border-[#E4C34C]'
            : 'bg-white border-[#F0E4B8]'
      )}
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {/* Rank badge */}
        <div
          className={cn(
            'w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center font-display font-bold text-sm shrink-0',
            badge.bg,
            badge.text,
            badge.border
          )}
          aria-label={`Rank ${entry.rank}`}
        >
          {entry.rank}
        </div>

        {/* Avatar or initials */}
        {entry.avatarUrl ? (
          <img
            src={entry.avatarUrl}
            alt={entry.displayName}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border border-[#E4C34C] shrink-0"
          />
        ) : (
          <div
            className={cn(
              'w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display font-bold text-sm shrink-0',
              entry.isCurrentUser
                ? 'bg-[#2879D8] text-white'
                : 'bg-[#17264A] text-white'
            )}
            aria-hidden="true"
          >
            {getInitials(entry.displayName)}
          </div>
        )}

        {/* Public display name */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#17264A] truncate text-sm sm:text-base">
              {entry.displayName}
            </span>
            {entry.isCurrentUser && (
              <span className="inline-flex items-center rounded-full bg-[#2879D8] px-2 py-0.5 text-[11px] font-bold text-white shrink-0">
                You
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Total XP */}
      <div className="text-right shrink-0">
        <span className="font-display font-bold text-base sm:text-lg text-[#17264A]">
          {formatNumber(entry.totalXp)}
        </span>
        <span className="ml-1 text-xs font-bold uppercase tracking-wide text-[#43516B]">
          XP
        </span>
      </div>
    </li>
  );
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [meta, setMeta] = useState<LeaderboardMeta | null>(null);
  const [period, setPeriod] = useState<'all_time' | 'weekly' | 'monthly'>('all_time');
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingConsent, setUpdatingConsent] = useState(false);

  const fetchLeaderboard = useCallback(async (pageOffset: number, activePeriod: 'all_time' | 'weekly' | 'monthly') => {
    try {
      const res = await fetch(
        `/api/leaderboard?limit=${PAGE_SIZE}&offset=${pageOffset}&period=${activePeriod}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Unable to load leaderboard.');
      }
      setError(null);
      setEntries(json.data || []);
      setMeta(json.meta || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
      void fetchLeaderboard(offset, period);
    });
    return () => { active = false; };
  }, [fetchLeaderboard, offset, period]);

  const handleJoinLeaderboard = async () => {
    setUpdatingConsent(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leaderboardOptedIn: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Could not update preference.');
      }
      await fetchLeaderboard(offset, period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update preference.');
    } finally {
      setUpdatingConsent(false);
    }
  };

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / PAGE_SIZE)) : 1;
  const myEntryInCurrentPage = entries.some((e) => e.isCurrentUser);

  return (
    <AppShell>
      <main className="page-container max-w-3xl mx-auto px-3 sm:px-6 py-6">
        {/* Header */}
        <header className="mb-6 flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white border-2 border-[#E4C34C] flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
            <Image
              src="/images/leaderboard-trophy.jpg"
              alt="TEYO Leaderboard Trophy"
              width={64}
              height={64}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#17264A] shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17264A] tracking-tight">
                TEYO LEADERBOARD
              </h1>
            </div>
            <p className="text-[#43516B] text-sm sm:text-base mt-0.5">
              See who&apos;s leading in Bible Quest!
            </p>
          </div>
        </header>

        {/* Opted-out / Consent Notice */}
        {!loading && meta && !meta.optedIn && (
          <section
            aria-label="Leaderboard visibility notice"
            className="mb-5 rounded-2xl bg-white border-2 border-[#2879D8] p-4 sm:p-5 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2879D8]/10 text-[#2879D8] flex items-center justify-center shrink-0">
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-lg font-bold text-[#17264A]">
                  Leaderboard Visibility is Disabled
                </h2>
                <p className="text-sm text-[#43516B] mt-1">
                  Your personal XP and progress are safely saved, but your display name and
                  score are currently hidden from the public TEYO leaderboard.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    onClick={handleJoinLeaderboard}
                    disabled={updatingConsent}
                    size="sm"
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    {updatingConsent ? 'Joining...' : 'Join Leaderboard'}
                  </Button>
                  <Link href="/settings">
                    <Button variant="outline" size="sm">
                      Manage in Settings
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Period Tabs: All Time / Weekly / Monthly */}
        <div className="mb-4 flex items-center gap-2" role="tablist" aria-label="Leaderboard timeframe">
          {(
            [
              { id: 'all_time', label: 'All Time' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ] as const
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setOffset(0);
                  setPeriod(tab.id);
                }}
                className={cn(
                  'px-4 py-2 rounded-xl font-display font-bold text-xs sm:text-sm border-2 border-[#17264A] transition-all',
                  active
                    ? 'bg-[#2879D8] text-white shadow-[0_3px_0_#17264A]'
                    : 'bg-white text-[#17264A] hover:bg-[#FFF9E8]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main White Leaderboard Panel */}
        <section className="rounded-2xl bg-white border-2 border-[#E4C34C] p-4 sm:p-6 shadow-sm">
          {/* Loading State */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <RefreshCw
                className="w-8 h-8 text-[#2879D8] animate-spin mb-3"
                aria-hidden="true"
              />
              <p className="font-semibold text-[#17264A]">Loading rankings...</p>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="py-10 flex flex-col items-center justify-center text-center">
              <AlertCircle className="w-10 h-10 text-[#F04455] mb-3" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#17264A]">
                Could not load leaderboard
              </h2>
              <p className="text-sm text-[#43516B] mt-1 max-w-md">{error}</p>
              <Button
                onClick={() => fetchLeaderboard(offset, period)}
                className="mt-4"
                size="sm"
              >
                <RefreshCw className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Try Again
              </Button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && entries.length === 0 && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Trophy className="w-12 h-12 text-[#E8B900] mb-3" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#17264A]">
                No Eligible Players Yet
              </h2>
              <p className="text-sm text-[#43516B] mt-1 max-w-md">
                No registered TEYO players have opted into the public leaderboard yet.
                Join the leaderboard and complete Bible quizzes to claim the top spot!
              </p>
            </div>
          )}

          {/* Success State */}
          {!loading && !error && entries.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#F0E4B8]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#43516B]">
                  <ShieldCheck className="w-4 h-4 text-[#2879D8]" aria-hidden="true" />
                  <span>
                    {formatNumber(meta?.total ?? entries.length)} ranked{' '}
                    {(meta?.total ?? entries.length) === 1 ? 'player' : 'players'}
                  </span>
                </div>
                <Link
                  href="/settings"
                  className="text-xs font-bold text-[#2879D8] hover:underline"
                >
                  Visibility Settings
                </Link>
              </div>

              <ol className="space-y-2.5" aria-label="TEYO Leaderboard Rankings">
                {entries.map((entry, idx) => (
                  <LeaderboardRow
                    key={`${entry.rank}-${entry.displayName}-${idx}`}
                    entry={entry}
                  />
                ))}
              </ol>

              {/* Pinned Current Player Position when outside current page */}
              {meta?.optedIn && meta.myEntry && !myEntryInCurrentPage && (
                <div className="mt-5 pt-4 border-t-2 border-dashed border-[#E4C34C]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#43516B] mb-2">
                    Your Current Position
                  </p>
                  <ul className="list-none p-0 m-0">
                    <LeaderboardRow entry={meta.myEntry} />
                  </ul>
                </div>
              )}

              {/* Server-side Pagination */}
              {meta && meta.total > PAGE_SIZE && (
                <nav
                  className="mt-6 pt-4 border-t border-[#F0E4B8] flex items-center justify-between gap-2"
                  aria-label="Leaderboard pagination"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={offset === 0}
                    onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                    Previous
                  </Button>
                  <span className="text-xs sm:text-sm font-semibold text-[#43516B]">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasMore}
                    onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </main>
    </AppShell>
  );
}
