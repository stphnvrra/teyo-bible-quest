'use client';

import Link from 'next/link';
import { Lock, Play, RotateCcw, ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CategoryLevelState = 'locked' | 'available' | 'in_progress' | 'completed';

export interface CategoryCardProps {
  title: string;
  level: number;
  completedCount: number;
  totalCount: number;
  state: CategoryLevelState;
  headerColor?: string;
  icon: LucideIcon;
  href: string;
  lockReason?: string;
}

/**
 * Category & Level Card inspired by the reference quiz game's level list.
 * Colorful header + white content panel + progress indicator + action button.
 */
export function CategoryCard({
  title,
  level,
  completedCount,
  totalCount,
  state,
  headerColor = 'bg-[#FF922E]',
  icon: Icon,
  href,
  lockReason = 'Complete the previous level to unlock',
}: CategoryCardProps) {
  const isLocked = state === 'locked';
  const isCompleted = state === 'completed';
  const progressPct = totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 0;

  return (
    <div
      className={cn(
        'rounded-2xl bg-white border-2 border-[#E4C34C] overflow-hidden shadow-sm transition-transform',
        !isLocked && 'hover:-translate-y-0.5'
      )}
    >
      {/* Colorful Category Header */}
      <div className={cn('px-4 py-2 flex items-center justify-between', isLocked ? 'bg-[#69758B]' : headerColor)}>
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
          <span className="font-display font-bold text-xs sm:text-sm uppercase tracking-wide text-white">
            {title}
          </span>
        </div>
        <span className="text-[11px] font-bold text-white/95 bg-black/15 px-2 py-0.5 rounded-full">
          Level {level}
        </span>
      </div>

      {/* White Content Panel */}
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-sm sm:text-base text-[#17264A] truncate">
            {title} — Level {level}
          </p>
          {isLocked ? (
            <p className="text-xs text-[#69758B] mt-0.5">{lockReason}</p>
          ) : (
            <>
              <p className="text-xs font-semibold text-[#43516B] mt-0.5">
                COMPLETED {completedCount}/{totalCount}
              </p>
              <div className="mt-2 h-2 w-full rounded-full bg-[#FFF1B8] overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    isCompleted ? 'bg-[#8AD927]' : 'bg-[#2879D8]'
                  )}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </>
          )}
        </div>

        {/* Action Button */}
        {isLocked ? (
          <div
            className="w-11 h-11 rounded-full bg-[#F0E4B8] border-2 border-[#E4C34C] text-[#69758B] flex items-center justify-center shrink-0"
            aria-label="Locked"
          >
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
        ) : (
          <Link
            href={href}
            className={cn(
              'w-11 h-11 rounded-full border-2 border-[#17264A] flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-sm',
              isCompleted
                ? 'bg-[#FFD43B] hover:bg-[#E8B900] text-[#17264A]'
                : 'bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A]'
            )}
            aria-label={
              isCompleted
                ? `Replay ${title} Level ${level}`
                : state === 'in_progress'
                  ? `Continue ${title} Level ${level}`
                  : `Start ${title} Level ${level}`
            }
          >
            {isCompleted ? (
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            ) : state === 'in_progress' ? (
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
            )}
          </Link>
        )}
      </div>
    </div>
  );
}
