'use client';

import { publicImage } from '@/lib/public-image';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, ChevronRight, Compass, LayoutDashboard, ListChecks, Menu, Trophy, X, Play, RotateCcw, UserRound } from 'lucide-react';
import { LevelEmblem } from './artwork';
import { authHref } from '@/lib/auth/return-path';
import { homeAction, modeAction } from '@/lib/game/quest-overview';
import type { QuestMode } from '@/lib/game/levels';
import { useLandingPlayer } from './player-context';
import styles from './landing.module.css';
import { MotionDisclosure } from '@/components/ui/MotionDisclosure';
import { LoadingMessage } from '@/components/ui/CenteredLoading';

const anchors = [
  { href: '#modes', label: 'Game Modes', icon: BookOpen },
  { href: '#how-to-play', label: 'How to Play', icon: ListChecks },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

function PlayerAvatar({ name, url }: { name: string; url?: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <span className={styles.playerAvatar} aria-hidden="true">
    {url && failedUrl !== url
      ? <Image src={url} width={40} height={40} alt="" unoptimized onError={() => setFailedUrl(url)} />
      : <span>{name.trim().charAt(0).toUpperCase() || <UserRound size={19} />}</span>}
  </span>;
}

export function LandingNavigation() {
  const { status, player, retry } = useLandingPlayer();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
    }, { rootMargin: '-15% 0px -55% 0px' });
    document.querySelectorAll('main section').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() { setOpen(false); }
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);
  const links = anchors.map(({ icon: Icon, ...item }) => <Link key={item.href} aria-current={item.href === '#' + active || (active === 'community' && item.href === '/leaderboard') ? 'location' : undefined} href={item.href === '/leaderboard' && status === 'ready' && !player
    ? authHref('/login', item.href) : item.href} onClick={close} prefetch={false}>
    <Icon className={styles.navIcon} size={19} aria-hidden="true" />{item.label}
  </Link>);
  const actions = status === 'loading' ? <span className={styles.placeholder} aria-hidden="true" />
    : status === 'error' ? <button className={styles.navRetry} onClick={retry}>Retry account check</button>
    : player ? <>
      <Link className={styles.navDashboard} href="/dashboard" onClick={close}>Dashboard</Link>
      <Link className={styles.profile} href="/settings" aria-label={`Player profile, ${player.name}`} onClick={close}><PlayerAvatar name={player.name} url={player.avatarUrl} />
        <span>{player.name}</span></Link>
    </> : <>
      <Link className={styles.navDashboard} href={authHref('/login', '/quiz')} onClick={close}>Log In</Link>
      <Link className={styles.primary} href={authHref('/register', '/quiz')} onClick={close}>Join Quest <ArrowRight size={16} aria-hidden="true" /></Link>
    </>;
  return <header className={styles.header}>
    <div className={styles.navInner}>
      <Link href="/" className={styles.brand} onClick={close}>
        <Image src={publicImage("/teyo-logo.png")} alt="" width={42} height={42} />
        <span className="teyo-wordmark teyo-wordmark-lockup">
          <span className="teyo-wordmark-title"><span className="teyo-wordmark-teyo">TEYO</span> <strong className="teyo-wordmark-quest">Bible Quest</strong></span>
          {' '}<span className="teyo-wordmark-subtitle">Scripture Adventure</span>
        </span>
        <span className="sr-only"> home</span>
      </Link>
      <nav className={styles.desktopNav} aria-label="Landing navigation">{links}</nav>
      <div className={styles.desktopActions}>{actions}</div>
      {status === 'ready' && <div className={styles.mobileAccount}>
        <Link href={player ? '/dashboard' : authHref('/login', '/quiz')} className={styles.mobileAccountLink} onClick={close} aria-label={player ? 'Dashboard' : 'Log In'}>
          {player ? <LayoutDashboard size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
          <span>{player ? 'Dashboard' : 'Log In'}</span>
        </Link>
      </div>}
      <button ref={toggle} type="button" className={styles.menuToggle} aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen(!open)}>
        {open ? <X size={23} /> : <Menu size={23} />}
      </button>
    </div>
    <div className={styles.mobileMenu}><MotionDisclosure open={open} id="landing-menu">
    <nav className={styles.mobileNav} aria-label="Mobile landing navigation">
      <div className={styles.menuHeading}><Compass size={17} aria-hidden="true" /> Explore</div>
      <div className={styles.mobileLinks}>{links}</div>
      {player && <Link href="/settings" className={styles.menuProfile} onClick={close}>
        <PlayerAvatar name={player.name} url={player.avatarUrl} />
        <span><strong>{player.name}</strong><small>Player profile</small></span><ChevronRight size={18} aria-hidden="true" />
      </Link>}
      {!player && <div className={styles.mobileActions}>{actions}</div>}
    </nav></MotionDisclosure></div>
  </header>;
}

export function LandingActions({ variant = 'hero' }: { variant?: 'hero' | 'closing' }) {
  const { status, player, retry } = useLandingPlayer();
  if (status === 'loading') return <>
    <div className={styles.heroLoading}><LoadingMessage message="Checking your journey…" /></div>
    <Link className={styles.staticAction} href="/dashboard">Open Bible Quest</Link>
  </>;
  if (status === 'error') return <div className={styles.actionRow}><button className={styles.secondary} onClick={retry}>Retry account check</button>
    <a className={styles.secondary} href="#modes">Explore Game Modes</a></div>;
  let action = player?.overview ? homeAction(player.overview) : null;
  const allComplete = !action?.attempt && !!player?.overview && ['quiz', 'matching'].every(mode =>
    player.overview?.modes.find(item => item.mode === mode)?.allCompleted);
  if (player?.overview && action && !action.attempt && !allComplete) {
    const next = player.overview.modes.find(item =>
      (item.mode === 'quiz' || item.mode === 'matching') && !item.allCompleted &&
      !action?.href.startsWith(item.mode === 'matching' ? '/matching' : '/quiz'));
    const currentMode = player.overview.modes.find(item =>
      action?.href.startsWith(item.mode === 'matching' ? '/matching' : '/quiz') &&
      (item.mode === 'quiz' || item.mode === 'matching'));
    if (currentMode?.allCompleted && next) {
      const nextAction = modeAction(next, player.overview.attempts);
      if (nextAction.href) action = { label: nextAction.label, href: nextAction.href, detail: `${next.mode === 'matching' ? 'Match Pairs' : 'Bible Trivia'} · Level ${next.level}`, attempt: nextAction.attempt };
    }
  }
  const href = player ? allComplete ? '/dashboard' : action?.href ?? '/dashboard' : authHref('/register', '/quiz');
  const label = player ? allComplete ? 'Dashboard' : action?.attempt ? (variant === 'closing' ? 'Resume Your Journey' : 'Resume')
    : 'Continue Playing' : 'Start Playing';
  return <div>
    <div className={styles.actionRow}>
      <Link className={styles.primary} href={href} prefetch={false}>
        {player && action?.attempt ? <RotateCcw size={18} aria-hidden="true" /> : <Play size={17} fill="currentColor" aria-hidden="true" />}
        {label}<ArrowRight className={styles.arrow} size={18} aria-hidden="true" />
      </Link>
      {variant === 'hero' ? <a className={styles.secondary} href="#modes">Explore Game Modes</a> :
        <Link className={styles.secondary} href={player ? '/dashboard' : authHref('/login', '/quiz')}>{player ? 'Go to Dashboard' : 'Log In'}</Link>}
    </div>
    {variant === 'hero' && (!player || action) && <div className={styles.questHud}>
      <LevelEmblem level={action?.attempt?.level ?? player?.overview?.modes.find(m => m.mode === (href.startsWith('/matching') ? 'matching' : 'quiz'))?.level ?? 1} unlocked />
      <div><strong>{player ? 'Your journey' : 'Quest preview'}</strong>
        <p>{player ? allComplete ? 'All levels completed' : action?.detail : 'Bible Trivia · Level 1 · 10 questions'}</p>
        {action?.attempt && <progress aria-label="Saved progress" value={action.attempt.answered} max={action.attempt.total} />}
      </div>
    </div>}
    {player && !player.overview && <p className={styles.playerDetail}>Open your dashboard to check saved progress.</p>}
  </div>;
}

export function ModeLink({ mode }: { mode: 'quiz' | 'matching' | 'daily_challenge' }) {
  const { player, status, retry } = useLandingPlayer();
  const destination = mode === 'daily_challenge' ? '/daily' : mode === 'matching' ? '/matching' : '/quiz';
  const overview = player?.overview;
  const quest = overview?.modes.find(item => item.mode === mode as QuestMode);
  const href = !player ? authHref('/register', destination) : mode === 'daily_challenge' ? '/daily'
    : quest ? modeAction(quest, overview?.attempts ?? []).href : '/dashboard';
  const continuing = quest && mode !== 'daily_challenge' && modeAction(quest, overview?.attempts ?? []).attempt;
  const label = mode === 'daily_challenge' ? 'Open Daily Challenge' :
    (continuing ? 'Resume ' : 'Play ') + (mode === 'quiz' ? 'Trivia' : 'Match Pairs');
  const detail = mode !== 'daily_challenge' ? quest ? (quest.allCompleted ? 'All levels completed' : 'Level ' + quest.level) :
    null :
    !player ? 'New each day' : player.dailyCompleted ? 'Completed today' :
    overview?.attempts.some(a => a.mode === mode) ? 'In progress' : player.dailyCompleted === false ? 'Available today' : null;
  return status === 'loading' ? <span className={styles.placeholder} aria-hidden="true" /> :
    status === 'error' ? <button className={styles.featureLink} onClick={retry}>Retry account check</button> :
    <>{detail && <span className={styles.modeStatus}>{detail}</span>}
    {href ? <Link className={styles.featureLink} href={href} prefetch={false}>
      {label}<ArrowRight size={18} className={styles.arrow} aria-hidden="true" />
    </Link> : <span className={styles.modeStatus}>No levels available</span>}</>;
}

export function LandingFooter() {
  const { player, status } = useLandingPlayer();
  return <footer className={styles.footer}>
    <div className={styles.footerInner}>
      <div><Link href="/" className={styles.brand}><Image src={publicImage("/teyo-logo.png")} alt="" width={38} height={38} /><span>TEYO <strong>Bible Quest</strong></span></Link>
        <p>EGF New Life – Tiniwisan</p><p>Explore Scripture through interactive Bible games.</p></div>
      <nav aria-label="Footer navigation">
        <a href="#modes">Game Modes</a><a href="#how-to-play">How to Play</a>
        <Link href={player ? '/leaderboard' : authHref('/login', '/leaderboard')}>Leaderboard</Link>
        {status === 'ready' && <Link href={player ? '/dashboard' : authHref('/login', '/quiz')}>{player ? 'Dashboard' : 'Log In'}</Link>}
      </nav>
    </div>
  </footer>;
}

export function LeaderboardLink() {
  const { player, status, retry } = useLandingPlayer();
  if (status === 'loading') return <span className={styles.placeholder} aria-hidden="true" />;
  if (status === 'error') return <button className={styles.featureLink} onClick={retry}>Retry account check</button>;
  return <Link className={styles.featureLink} href={player ? '/leaderboard' : authHref('/login', '/leaderboard')}>
    View Leaderboard <ArrowRight size={18} aria-hidden="true" />
  </Link>;
}
