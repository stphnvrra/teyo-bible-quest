'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Menu, X, Play, RotateCcw, UserRound } from 'lucide-react';
import { authHref } from '@/lib/auth/return-path';
import { homeAction, modeAction } from '@/lib/game/quest-overview';
import type { QuestMode } from '@/lib/game/levels';
import { useLandingPlayer } from './player-context';
import styles from './landing.module.css';

const anchors = [
  { href: '#modes', label: 'Game Modes' },
  { href: '#how-to-play', label: 'How to Play' },
  { href: '/leaderboard', label: 'Leaderboard' },
];

export function LandingNavigation() {
  const { status, player, retry } = useLandingPlayer();
  const [open, setOpen] = useState(false);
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
  const links = anchors.map(item => <Link key={item.href} href={item.href === '/leaderboard' && status === 'ready' && !player
    ? authHref('/login', item.href) : item.href} onClick={close} prefetch={false}>{item.label}</Link>);
  const actions = status === 'loading' ? <span className={styles.placeholder} aria-label="Checking account" />
    : status === 'error' ? <button className={styles.navRetry} onClick={retry}>Retry account check</button>
    : player ? <>
      <Link className={styles.navDashboard} href="/dashboard" onClick={close}>Dashboard</Link>
      <Link className={styles.profile} href="/settings" onClick={close}><UserRound size={17} aria-hidden="true" />
        <span>{player.name}</span></Link>
    </> : <>
      <Link className={styles.navDashboard} href={authHref('/login', '/quiz')} onClick={close}>Log In</Link>
      <Link className={styles.primary} href={authHref('/register', '/quiz')} onClick={close}>Join Quest <ArrowRight size={16} aria-hidden="true" /></Link>
    </>;
  return <header className={styles.header}>
    <div className={styles.navInner}>
      <Link href="/" className={styles.brand} aria-label="TEYO Bible Quest home" onClick={close}>
        <Image src="/teyo-logo.png" alt="" width={42} height={42} />
        <span>TEYO <strong>Bible Quest</strong></span>
      </Link>
      <nav className={styles.desktopNav} aria-label="Landing navigation">{links}</nav>
      <div className={styles.desktopActions}>{actions}</div>
      <button ref={toggle} type="button" className={styles.menuToggle} aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen(!open)}>
        {open ? <X size={23} /> : <Menu size={23} />}
      </button>
    </div>
    <nav id="landing-menu" className={styles.mobileNav} aria-label="Mobile landing navigation" hidden={!open}>
      {links}<div className={styles.mobileActions}>{actions}</div>
    </nav>
  </header>;
}

export function LandingActions({ variant = 'hero' }: { variant?: 'hero' | 'closing' }) {
  const { status, player, retry } = useLandingPlayer();
  if (status === 'loading') return <div className={styles.actionPlaceholder} role="status" aria-label="Checking account" />;
  if (status === 'error') return <div className={styles.actionRow}><button className={styles.secondary} onClick={retry}>Retry account check</button>
    <a className={styles.secondary} href="#preview">Explore the Game</a></div>;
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
      action = { label: nextAction.label, href: nextAction.href, detail: `${next.mode === 'matching' ? 'Match Pairs' : 'Bible Trivia'} · Level ${next.level}`, attempt: nextAction.attempt };
    }
  }
  const href = player ? allComplete ? '/dashboard' : action?.href ?? '/dashboard' : authHref('/register', '/quiz');
  const label = player ? allComplete ? 'Dashboard' : action?.attempt ? (variant === 'closing' ? 'Resume Your Journey' : 'Resume')
    : (variant === 'closing' ? 'Resume Your Journey' : 'Continue Playing') : variant === 'closing' ? 'Join the Quest' : 'Start Playing';
  return <div>
    <div className={styles.actionRow}>
      <Link className={styles.primary} href={href} prefetch={false}>
        {player && action?.attempt ? <RotateCcw size={18} aria-hidden="true" /> : <Play size={17} fill="currentColor" aria-hidden="true" />}
        {label}<ArrowRight className={styles.arrow} size={18} aria-hidden="true" />
      </Link>
      {variant === 'hero' ? <a className={styles.secondary} href="#preview">Explore the Game</a> :
        <Link className={styles.secondary} href={player ? '/dashboard' : authHref('/login', '/quiz')}>{player ? 'Go to Dashboard' : 'Log In'}</Link>}
    </div>
    {player && !allComplete && action && <p className={styles.playerDetail}>{action.detail}</p>}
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
  const label = mode === 'quiz' ? 'Explore Trivia' : mode === 'matching' ? 'Explore Match Pairs' : 'Explore Daily Challenge';
  return status === 'loading' ? <span className={styles.placeholder} aria-label="Checking account" /> :
    status === 'error' ? <button className={styles.featureLink} onClick={retry}>Retry account check</button> :
    <Link className={styles.featureLink} href={href} prefetch={false}>
      {label}<ArrowRight size={18} className={styles.arrow} aria-hidden="true" />
    </Link>;
}

export function LandingFooter() {
  const { player, status } = useLandingPlayer();
  return <footer className={styles.footer}>
    <div className={styles.footerInner}>
      <div><Link href="/" className={styles.brand}><Image src="/teyo-logo.png" alt="" width={38} height={38} /><span>TEYO <strong>Bible Quest</strong></span></Link>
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
  if (status === 'loading') return <span className={styles.placeholder} aria-label="Checking account" />;
  if (status === 'error') return <button className={styles.featureLink} onClick={retry}>Retry account check</button>;
  return <Link className={styles.featureLink} href={player ? '/leaderboard' : authHref('/login', '/leaderboard')}>
    View Leaderboard <ArrowRight size={18} aria-hidden="true" />
  </Link>;
}
