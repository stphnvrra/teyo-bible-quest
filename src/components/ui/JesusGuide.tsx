'use client';

import { publicImage } from '@/lib/public-image';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import styles from './jesus-guide.module.css';
import { MotionDisclosure } from './MotionDisclosure';

const subscribeToMount = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const messages: Record<string, string> = {
  '/': 'Welcome to Bible Quest. Let’s explore Scripture together!',
  '/login': 'Welcome back. Your next quest awaits.',
  '/register': 'Every great quest begins with a first step.',
  '/dashboard': 'Choose a quest and keep growing in Scripture.',
  '/quiz': 'Take your time and read each answer carefully.',
  '/matching': 'Look for the connection between each pair.',
  '/daily': 'Come back each day for a new challenge.',
  '/achievements': 'Celebrate the milestones you have earned.',
  '/leaderboard': 'Celebrate the community’s progress together.',
  '/history': 'Look back at what you have learned.',
  '/settings': 'Make your quest experience your own.',
};

export function JesusGuide() {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(subscribeToMount, getClientSnapshot, getServerSnapshot);
  const [open, setOpen] = useState(false);
  const guideRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const message = messages[pathname] ?? 'Welcome to Bible Quest.';

  useEffect(() => {
    const guide = guideRef.current;
    if (!guide) return;
    let nav: HTMLElement | null = null;
    const update = () => {
      const height = nav?.getBoundingClientRect().height ?? 0;
      if (height > 0) guide.style.setProperty('--guide-nav-height', `${height}px`);
      else guide.style.removeProperty('--guide-nav-height');
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    // The app shell can hydrate after the guide. Observe the navbar once it mounts.
    const findNav = () => {
      const next = document.querySelector<HTMLElement>('.ui-bottom-nav');
      if (!next || next === nav) return;
      if (nav) observer?.unobserve(nav);
      nav = next;
      observer?.observe(nav);
      update();
      mutations?.disconnect();
    };
    const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(findNav);
    findNav();
    if (!nav && document.body) mutations?.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      observer?.disconnect();
      mutations?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [pathname, mounted]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  function closeGuide() {
    setOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  }

  if (!mounted) return null;

  // Mount at the document root so fixed positioning always uses the viewport,
  // even when a page or provider establishes a containing block.
  return createPortal(
    <aside ref={guideRef} className={styles.guide} aria-label="Jesus guide"
      onKeyDown={event => { if (event.key === 'Escape' && open) closeGuide(); }}>
      <MotionDisclosure open={open} id="jesus-guide-message" className={styles.disclosure}>
        <div className={styles.message}>
          <button ref={closeRef} className={styles.close} onClick={closeGuide} aria-label="Close guide"><X size={17} /></button>
          <Image src={publicImage("/assets/illustrations/jesus-guide.webp")} width={480} height={720} alt="" className={styles.figure} />
          <div><strong>Jesus guide</strong><p>{message}</p></div>
        </div>
      </MotionDisclosure>
      <button ref={toggleRef} className={styles.toggle} title="Jesus guide" aria-label={open ? 'Hide Jesus guide' : 'Open Jesus guide'}
        aria-expanded={open} aria-controls="jesus-guide-message" onClick={() => open ? closeGuide() : setOpen(true)}>
        <Image src={publicImage("/assets/illustrations/jesus-portrait.webp")} width={160} height={160} alt="" className={styles.portrait} />
      </button>
    </aside>,
    document.body
  );
}
