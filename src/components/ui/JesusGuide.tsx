'use client';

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
    const toggle = toggleRef.current;
    if (!guide || !toggle) return;
    let frame = 0;
    const position = () => {
      // Tablet and desktop keep the guide anchored to the viewport corner.
      // The mobile layout also accounts for the fixed bottom navigation.
      if (window.matchMedia('(min-width: 768px)').matches) {
        guide.removeAttribute('data-obstructed');
        guide.style.setProperty('--guide-nav-height', '0px');
        guide.style.setProperty('--guide-lift', '0px');
        guide.style.setProperty('--panel-space', 'calc(100dvh - 120px)');
        return;
      }
      const nav = document.querySelector<HTMLElement>('.ui-bottom-nav');
      const navRect = nav?.getBoundingClientRect();
      const navHeight = navRect && navRect.height > 0 ? navRect.height : 0;
      guide.style.setProperty('--guide-nav-height', `${navHeight}px`);
      guide.style.setProperty('--guide-lift', '0px');
      const rect = toggle.getBoundingClientRect();
      if (!rect.width) return;
      let top = rect.top;
      const controls = Array.from(document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [role="button"]'))
        .filter(el => !guide.contains(el) && getComputedStyle(el).visibility !== 'hidden')
        .map(el => el.getBoundingClientRect())
        .filter(box => box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight &&
          box.right > rect.left - 8 && box.left < rect.right + 8);
      for (let i = 0; i <= controls.length; i++) {
        const overlap = controls.filter(box => box.bottom > top - 8 && box.top < top + rect.height + 8);
        if (!overlap.length) break;
        top = Math.min(...overlap.map(box => box.top)) - rect.height - 8;
      }
      if (top < 8) guide.setAttribute('data-obstructed', '');
      else guide.removeAttribute('data-obstructed');
      const lift = Math.max(0, rect.top - Math.max(8, top));
      guide.style.setProperty('--guide-lift', `${lift}px`);
      guide.style.setProperty('--panel-space', `${Math.max(60, top - 24)}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(position);
    };
    const observer = new ResizeObserver(schedule);
    if (document.querySelector('.ui-bottom-nav')) observer.observe(document.querySelector('.ui-bottom-nav')!);
    observer.observe(document.body);
    const contentObserver = new MutationObserver(records => {
      if (records.some(record => !guide.contains(record.target))) schedule();
    });
    contentObserver.observe(document.body, { childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      contentObserver.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [pathname, open, mounted]);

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
          <Image src="/assets/illustrations/jesus-guide.webp" width={480} height={720} alt="" className={styles.figure} />
          <div><strong>Jesus guide</strong><p>{message}</p></div>
        </div>
      </MotionDisclosure>
      <button ref={toggleRef} className={styles.toggle} title="Jesus guide" aria-label={open ? 'Hide Jesus guide' : 'Open Jesus guide'}
        aria-expanded={open} aria-controls="jesus-guide-message" onClick={() => open ? closeGuide() : setOpen(true)}>
        <Image src="/assets/illustrations/jesus-portrait.webp" width={160} height={160} alt="" className={styles.portrait} />
      </button>
    </aside>,
    document.body
  );
}
