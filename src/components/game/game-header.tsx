'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Settings, Plus, Coins, Sparkles } from 'lucide-react';
import { cn, formatNumber, getInitials } from '@/lib/utils';

export interface GameHeaderProps {
  displayName: string;
  avatarUrl?: string | null;
  level: number;
  coins?: number;
  totalXp?: number;
  title?: string;
  onCoinsClick?: () => void;
  className?: string;
}

/**
 * Reusable Game HUD / Player Header inspired by mobile quiz game UI.
 * Displays real player profile, level, coin balance, and settings link
 * using the TEYO BIBLE QUEST yellow-first design system.
 */
export function GameHeader({
  displayName,
  avatarUrl,
  level,
  coins = 0,
  totalXp,
  title,
  onCoinsClick,
  className,
}: GameHeaderProps) {
  return (
    <header
      className={cn(
        'w-full bg-white border-2 border-[#E4C34C] rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm flex items-center justify-between gap-2',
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
              alt={displayName}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover border-2 border-[#2879D8]"
            />
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#2879D8] text-white font-display font-bold text-sm sm:text-base flex items-center justify-center border-2 border-[#17264A]">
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
        <div className="flex items-center gap-1.5 bg-[#FFF9E8] border-2 border-[#E4C34C] rounded-full pl-2 pr-1 py-1">
          <Coins className="w-4 h-4 text-[#FF922E] shrink-0" aria-hidden="true" />
          <span className="font-display font-bold text-xs sm:text-sm text-[#17264A] tabular-nums">
            {formatNumber(coins)}
          </span>
          {onCoinsClick ? (
            <button
              type="button"
              onClick={onCoinsClick}
              className="w-6 h-6 rounded-full bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A] flex items-center justify-center transition-colors"
              aria-label="Earn more coins"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/daily"
              className="w-6 h-6 rounded-full bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A] flex items-center justify-center transition-colors"
              aria-label="Earn coins in Daily Challenge"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
            </Link>
          )}
        </div>

        <Link
          href="/settings"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF1B8] hover:bg-[#FFE782] border-2 border-[#E4C34C] text-[#17264A] flex items-center justify-center transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
