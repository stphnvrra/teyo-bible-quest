'use client';

import { publicImage } from '@/lib/public-image';

import { cn, getInitials } from '@/lib/utils';
import { XpCoin } from '@/components/icons/game-icons';
import Image from 'next/image';

export interface GameHeaderProps {
  displayName: string;
  avatarUrl?: string | null;
  level: number;
  xp: number;
  className?: string;
}

export function GameHeader({ displayName, avatarUrl, level, xp, className }: GameHeaderProps) {
  return (
    <header className={cn('ui-player-summary-header flex w-full items-center justify-between gap-2 rounded-2xl border border-border-light bg-white px-3 py-2.5 shadow-sm sm:px-4 sm:py-3', className)}>
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="relative shrink-0">
          {avatarUrl ? (
            <Image unoptimized width={44} height={44} src={avatarUrl} alt="" className="h-10 w-10 rounded-xl border-2 border-[#17264A] object-cover sm:h-11 sm:w-11" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#17264A] bg-primary font-display text-sm font-bold text-primary-foreground sm:h-11 sm:w-11">
              {getInitials(displayName || 'Player')}
            </div>
          )}
          <span className="absolute -bottom-1.5 -right-1.5 rounded-md border border-white bg-[#17264A] px-1.5 py-0.5 font-display text-[10px] font-bold leading-none text-[#FFD43B]">Lv.{level}</span>
        </div>
        <p className="truncate font-display text-sm font-bold text-[#17264A] sm:text-base">{displayName || 'Player'}</p>
      </div>
      <Image src={publicImage("/teyo-logo.png")} alt="TEYO Bible Quest" width={38} height={38}
        className="ui-player-summary-logo" />
      <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#b88920] bg-[#fff1bd] px-2 py-1.5 font-display text-sm font-bold text-[#17264A] sm:gap-2 sm:px-3">
        <XpCoin size={22} aria-hidden="true" />
        <span>{xp.toLocaleString()} XP</span>
      </div>
    </header>
  );
}
