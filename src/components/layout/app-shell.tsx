'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Ellipsis, X, type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { usePlayerData } from '@/hooks/use-player-data';
import { BibleEmblem, MatchingEmblem, DailyEmblem, LevelEmblem, TrophyEmblem, HomeGameIcon, HistoryGameIcon, ProfileGameIcon, LogoutEmblem } from '@/components/icons/game-icons';
import { BrandWordmark } from './brand-wordmark';

interface NavItem { label: string; href: string; icon: LucideIcon }

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: HomeGameIcon },
  { label: 'Quiz', href: '/quiz', icon: BibleEmblem },
  { label: 'Match Pairs', href: '/matching', icon: MatchingEmblem },
  { label: 'Daily Challenge', href: '/daily', icon: DailyEmblem },
  { label: 'Achievements', href: '/achievements', icon: LevelEmblem },
  { label: 'Leaderboard', href: '/leaderboard', icon: TrophyEmblem },
  { label: 'History', href: '/history', icon: HistoryGameIcon },
  { label: 'Profile', href: '/settings', icon: ProfileGameIcon },
];

const MOBILE_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: HomeGameIcon }, { label: 'Quiz', href: '/quiz', icon: BibleEmblem },
  { label: 'Daily', href: '/daily', icon: DailyEmblem }, { label: 'Ranks', href: '/leaderboard', icon: TrophyEmblem },
];

function active(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}

function NavigationIcon({ item, avatarUrl, size }: { item: NavItem; avatarUrl?: string | null; size: number }) {
  const Icon = item.icon;
  if (item.href === '/settings' && avatarUrl) {
    return <Image unoptimized src={avatarUrl} alt="" aria-hidden="true" width={size} height={size} className="ui-nav-avatar" />;
  }
  return <Icon size={size} aria-hidden="true" />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut } = useAuth();
  const { data: player } = usePlayerData<{ profile: { avatarUrl: string | null } }>();
  const moreDialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState('');
  const moreActive = ['/matching', '/achievements', '/history', '/settings'].some(href => active(pathname, href));

  async function logout() {
    try {
      await signOut();
      router.replace('/login');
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
          {NAV_ITEMS.map(item => (
            <Link key={item.href} href={item.href} className="ui-nav-link" title={item.label}
              aria-current={active(pathname, item.href) ? 'page' : undefined}>
              <NavigationIcon item={item} avatarUrl={player?.profile.avatarUrl} size={21} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="ui-sidebar-footer">
          <button type="button" onClick={() => void logout()} className="ui-nav-link ui-logout" title="Log out">
            <LogoutEmblem size={24} aria-hidden="true" /><span>Log out</span>
          </button>
          {logoutError && <p role="alert" className="ui-nav-error">{logoutError}</p>}
        </div>
      </aside>
      <div className="ui-shell-content">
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
            {NAV_ITEMS.map(item => (
              <Link key={item.href} href={item.href} className="ui-nav-link"
                aria-current={active(pathname, item.href) ? 'page' : undefined}
                onClick={() => moreDialog.current?.close()}>
                <NavigationIcon item={item} avatarUrl={player?.profile.avatarUrl} size={20} /><span>{item.label}</span>
              </Link>
            ))}
          </nav>
          <button type="button" onClick={() => void logout()} className="ui-nav-link ui-logout">
            <LogoutEmblem size={24} aria-hidden="true" /><span>Log out</span>
          </button>
          {logoutError && <p role="alert" className="ui-nav-error">{logoutError}</p>}
        </div>
      </dialog>
    </div>
  );
}
