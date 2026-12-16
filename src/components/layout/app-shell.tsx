'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Gamepad2,
  CalendarDays,
  Award,
  Trophy,
  User,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandWordmark } from './brand-wordmark';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Full desktop navigation. Mobile bottom nav uses a subset (max 5). */
const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Play', href: '/quiz', icon: Gamepad2 },
  { label: 'Daily Challenge', href: '/daily', icon: CalendarDays },
  { label: 'Achievements', href: '/achievements', icon: Award },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'Profile', href: '/settings', icon: User },
];

const MOBILE_NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Play', href: '/quiz', icon: Gamepad2 },
  { label: 'Daily', href: '/daily', icon: CalendarDays },
  { label: 'Ranks', href: '/leaderboard', icon: Trophy },
  { label: 'Profile', href: '/settings', icon: User },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(href + '/');
}

/**
 * AppShell — consistent authenticated layout.
 * - Desktop (≥1024px): left sidebar with brand, nav, active highlighting.
 * - Mobile: compact bottom navigation bar with icons + labels.
 * Game screens (quiz, matching) intentionally do NOT use the shell.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen min-h-[100dvh] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 border-r-2 border-[#17264A] bg-white/95 backdrop-blur sticky top-0 h-screen">
        <div className="p-6">
          <BrandWordmark size="default" />
        </div>
        <nav className="flex-1 px-3 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] font-display font-bold transition-all',
                  active
                    ? 'bg-[#2879D8] text-white border-2 border-[#17264A] shadow-[0_3px_0_#17264A]'
                    : 'text-[#43516B] hover:bg-[#FFF9E8] hover:text-[#17264A] border-2 border-transparent'
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-[#F0E4B8] space-y-2">
          <button
            type="button"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.assign('/login');
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-display font-bold text-[#F04455] hover:bg-[#F04455]/10 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            Log Out
          </button>
          <p className="px-2 text-xs text-text-muted">
            Grow in the Word. Play. Learn. Be Inspired.
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 pb-20 lg:pb-0">
        {/* Mobile top bar with brand + Log Out */}
        <div className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur border-b-2 border-[#17264A] px-4 h-14 flex items-center justify-between gap-2">
          <BrandWordmark size="compact" />
          <button
            type="button"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.assign('/login');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#17264A] bg-[#F04455]/10 px-3 py-1.5 text-xs font-display font-bold text-[#F04455] active:scale-95"
            aria-label="Log Out"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Log Out
          </button>
        </div>
        {children}
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-surface border-t border-border safe-bottom"
        aria-label="Main navigation"
      >
        <ul className="flex items-stretch">
          {MOBILE_NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1 py-2.5 min-h-[56px] text-[11px] font-semibold transition-colors touch-target',
                    active ? 'text-primary' : 'text-text-muted hover:text-text-secondary'
                  )}
                >
                  <item.icon className="w-6 h-6" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}