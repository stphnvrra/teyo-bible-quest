'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home, Gamepad2, CalendarDays, Award, Trophy, User, LogOut, History,
  Link2, Ellipsis, X, Map, type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { usePlayerData } from '@/hooks/use-player-data';
import { XpIndicator } from '@/components/game/XpIndicator';
import { BrandWordmark } from './brand-wordmark';

interface NavItem { label: string; href: string; icon: LucideIcon }

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Quest levels', href: '/levels', icon: Map },
  { label: 'Quiz', href: '/quiz', icon: Gamepad2 },
  { label: 'Match Pairs', href: '/matching', icon: Link2 },
  { label: 'Daily Challenge', href: '/daily', icon: CalendarDays },
  { label: 'Achievements', href: '/achievements', icon: Award },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'History', href: '/history', icon: History },
  { label: 'Profile', href: '/settings', icon: User },
];

const MOBILE_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home }, { label: 'Play', href: '/levels', icon: Gamepad2 },
  { label: 'Daily', href: '/daily', icon: CalendarDays }, { label: 'Ranks', href: '/leaderboard', icon: Trophy },
];

function active(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const { data } = usePlayerData<{ stats: { totalXp: number } | null }>();
  const moreDialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState('');
  const moreActive = ['/matching', '/achievements', '/history', '/settings'].some(href => active(pathname, href));

  async function logout() {
    try {
      await signOut();
      window.location.assign('/login');
    } catch {
      setLogoutError('Could not log out. Please try again.');
    }
  }

  return (
    <div className="ui-shell">
      <aside className="ui-sidebar">
        <div className="ui-sidebar-brand">
          <div className="ui-brand-full"><BrandWordmark size="default" /></div>
          <div className="ui-brand-compact"><BrandWordmark size="compact" /></div>
        </div>
        <nav className="ui-sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="ui-nav-link" title={label}
              aria-current={active(pathname, href) ? 'page' : undefined}>
              <Icon size={21} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="ui-sidebar-footer">
          <button type="button" onClick={() => void logout()} className="ui-nav-link ui-logout" title="Log out">
            <LogOut size={20} aria-hidden="true" /><span>Log out</span>
          </button>
          {logoutError && <p role="alert" className="ui-nav-error">{logoutError}</p>}
        </div>
      </aside>
      <div className="ui-shell-content">
        <header className="ui-player-header">
          <XpIndicator total={data?.stats?.totalXp ?? null} />
        </header>
        {children}
      </div>
      <nav className="ui-bottom-nav" aria-label="Mobile navigation">
        {MOBILE_ITEMS.map(({ label, href, icon: Icon }) => (
          <Link key={href} href={href} className="ui-bottom-link"
            aria-current={active(pathname, href) ? 'page' : undefined}>
            <Icon size={21} aria-hidden="true" /><span>{label}</span>
          </Link>
        ))}
        <button type="button" className="ui-bottom-link" data-active={moreActive || undefined}
          aria-haspopup="dialog" onClick={() => moreDialog.current?.showModal()}>
          <Ellipsis size={22} aria-hidden="true" /><span>More</span>
        </button>
      </nav>
      <dialog ref={moreDialog} className="ui-more-dialog" aria-labelledby="ui-more-title"
        onClick={event => { if (event.target === event.currentTarget) moreDialog.current?.close(); }}>
        <div className="ui-more-inner">
          <div className="ui-more-heading">
            <h2 id="ui-more-title">Explore</h2>
            <button type="button" className="ui-icon-button" aria-label="Close menu" onClick={() => moreDialog.current?.close()}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="More navigation" className="ui-more-nav">
            {NAV_ITEMS.map(({ label, href, icon: Icon }) => (
              <Link key={href} href={href} className="ui-nav-link"
                aria-current={active(pathname, href) ? 'page' : undefined}
                onClick={() => moreDialog.current?.close()}>
                <Icon size={20} aria-hidden="true" /><span>{label}</span>
              </Link>
            ))}
          </nav>
          <button type="button" onClick={() => void logout()} className="ui-nav-link ui-logout">
            <LogOut size={20} aria-hidden="true" /><span>Log out</span>
          </button>
          {logoutError && <p role="alert" className="ui-nav-error">{logoutError}</p>}
        </div>
      </dialog>
    </div>
  );
}
