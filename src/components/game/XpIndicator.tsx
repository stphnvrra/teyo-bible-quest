'use client';

import { useEffect, useRef, useState } from 'react';
import { XpCoin as Coins } from '@/components/icons/game-icons';
import { useMotion } from '@/components/providers/MotionProvider';
import styles from './play.module.css';

export function XpIndicator({ total, reward = null }: { total: number | null; reward?: { id: string; amount: number } | null }) {
  const { disabled } = useMotion();
  const [display, setDisplay] = useState<number | null>(total);
  const last = useRef<number | null>(total);
  const badge = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const previous = last.current;
    last.current = total;
    if (total === null) return;
    let frame = 0;
    const reduced = disabled || (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (previous === null || total <= previous || reduced) {
      frame = requestAnimationFrame(() => setDisplay(total));
      return () => cancelAnimationFrame(frame);
    }
    const start = performance.now();
    const animate = (now: number) => {
      const p = Math.min(1, (now - start) / 500);
      setDisplay(Math.round(previous + (total - previous) * p));
      if (p < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    badge.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 350 });
    return () => cancelAnimationFrame(frame);
  }, [total, disabled]);
  useEffect(() => {
    if (typeof Element.prototype.animate !== 'function' || !reward || reward.amount <= 0 || disabled || (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const source = document.querySelector('[data-xp-source]')?.getBoundingClientRect();
    const target = badge.current?.getBoundingClientRect();
    if (!source || !target) return;
    const coins = Array.from({ length: 3 }, (_, i) => {
      const coin = document.createElement('span');
      coin.className = styles.flyingCoin;
      const artwork = badge.current?.querySelector('svg')?.cloneNode(true);
      if (artwork) coin.appendChild(artwork);
      coin.setAttribute('aria-hidden', 'true');
      const x = source.left + source.width / 2, y = source.top + source.height / 2;
      Object.assign(coin.style, { left: x + 'px', top: y + 'px' });
      document.body.appendChild(coin);
      const dx = target.left + target.width / 2 - x, dy = target.top + target.height / 2 - y;
      const animation = coin.animate([
        { transform: 'translate(-50%,-50%) scale(.55)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .18 },
        { transform: `translate(calc(-50% + ${dx * .45}px),calc(-50% + ${dy * .45 - 45 - i * 12}px)) rotate(${60 + i * 30}deg)`, opacity: 1, offset: .5 },
        { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.45) rotate(180deg)`, opacity: 0 },
      ], { duration: 750, delay: i * 90, easing: 'ease-in-out', fill: 'both' });
      animation.onfinish = () => coin.remove();
      return coin;
    });
    return () => coins.forEach(coin => coin.remove());
  }, [reward, disabled]);
  return <span ref={badge} className={styles.xpBadge} role="status" aria-label={total === null ? 'XP loading' : `${total} XP`}>
    <Coins size={17} aria-hidden="true" /> <span aria-hidden="true">{display ?? '—'} XP</span>
    <span className="sr-only">{total === null ? 'XP loading' : `${total} XP`}</span>
  </span>;
}
