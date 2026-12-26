'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Settings, Sparkles } from 'lucide-react';
import { cn, formatNumber, getInitials } from '@/lib/utils';

export interface GameHeaderProps {
  displayName: string;
  avatarUrl?: string | null;
  level: number;
  totalXp?: number;
  title?: string;
  className?: string;
}

/**
 * Reusable Game HUD / Player Header inspired by mobile quiz game UI.
 * Displays real player profile, level, coin balance, and settings link
 * using the shared TEYO BIBLE QUEST design system.
 */
export function GameHeader({
  displayName,
  avatarUrl,
  level,
  totalXp,
  title,
  className,
}: GameHeaderProps) {
  return (
    <header
      className={cn(
        'w-full bg-white border border-border-light rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm flex items-center justify-between gap-2',
        className
      )}
    >
      {/* Left: Clickable Player Profile */}
      <Link
        href="/settings"
        className="flex items-center gap-2.5 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2879D8] rounded-xl pr-1"
        aria-label={`Player profile: ${displayName}, Level ${level}`}
      >
        <div className="relative shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover border-2 border-[#2879D8]"
            />
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary text-primary-foreground font-display font-bold text-sm sm:text-base flex items-center justify-center border-2 border-[#17264A]">
              {getInitials(displayName || 'Player')}
            </div>
          )}
          <span className="absolute -bottom-1.5 -right-1.5 bg-[#17264A] text-[#FFD43B] text-[10px] font-display font-bold px-1.5 py-0.5 rounded-md border border-white leading-none">
            Lv.{level}
          </span>
        </div>

        <div className="min-w-0">
          <p className="font-display font-bold text-sm sm:text-base text-[#17264A] truncate group-hover:text-[#2879D8] transition-colors">
            {displayName || 'Player'}
          </p>
          {title ? (
            <p className="text-[11px] sm:text-xs font-semibold text-[#43516B] truncate">
              {title}
            </p>
          ) : totalXp !== undefined ? (
            <p className="text-[11px] sm:text-xs font-semibold text-[#43516B] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#FF922E]" aria-hidden="true" />
              {formatNumber(totalXp)} XP
            </p>
          ) : null}
        </div>
      </Link>

      {/* Right: Coin Balance + Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 bg-[#fff6d5] border border-[#ecd799] rounded-full px-3 py-1.5" aria-label={`${formatNumber(totalXp ?? 0)} experience points`}>
          <Sparkles className="w-4 h-4 text-[#A65300]" aria-hidden="true" />
          <span className="font-display font-bold text-xs sm:text-sm text-[#17264A] tabular-nums">
            {formatNumber(totalXp ?? 0)} XP
          </span>
        </div>

        <Link
          href="/settings"
          className="w-11 h-11 rounded-xl bg-background hover:bg-[#e3efff] border border-border text-[#17264A] flex items-center justify-center transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
