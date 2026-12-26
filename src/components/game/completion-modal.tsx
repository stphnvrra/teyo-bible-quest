'use client';

import Link from 'next/link';
import { Sparkles, CheckCircle2, ArrowRight, RotateCcw, LayoutGrid } from 'lucide-react';
import { TrophyEmblem as Trophy, XpCoin as Coins } from '@/components/icons/game-icons';
import { Button } from '@/components/ui/Button';
import { formatNumber } from '@/lib/utils';

export interface CompletionModalProps {
  categoryName: string;
  levelNumber?: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  xpEarned: number;
  coinsEarned?: number;
  onNextLevel?: () => void;
  onReviewAnswers?: () => void;
  returnHref?: string;
}

/**
 * Dedicated Level Completion Screen inspired by the reference Congratulations popup.
 */
export function CompletionModal({
  categoryName,
  levelNumber = 1,
  score,
  correctCount,
  totalQuestions,
  xpEarned,
  coinsEarned = 0,
  onNextLevel,
  onReviewAnswers,
  returnHref = '/dashboard',
}: CompletionModalProps) {
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl bg-white border-2 border-[#E4C34C] overflow-hidden shadow-lg">
      {/* Header Banner */}
      <div className="bg-[#FFD43B] border-b-2 border-[#E4C34C] px-6 py-5 text-center">
        <div className="w-16 h-16 mx-auto mb-2 rounded-2xl bg-white border-2 border-[#17264A] flex items-center justify-center shadow-sm">
          <Trophy className="w-9 h-9 text-[#FF922E]" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#17264A] tracking-tight">
          CONGRATULATIONS!
        </h2>
        <p className="text-sm font-bold text-[#43516B] mt-0.5">
          {categoryName} — Level {levelNumber}
        </p>
      </div>

      {/* Stats */}
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#FFF9E8] border border-[#E4C34C] p-3 text-center">
            <p className="text-xs font-bold uppercase text-[#43516B]">Accuracy</p>
            <p className="font-display text-2xl font-bold text-[#17264A] mt-0.5">
              {accuracy}%
            </p>
            <p className="text-xs text-[#69758B]">
              {correctCount}/{totalQuestions} correct
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9E8] border border-[#E4C34C] p-3 text-center">
            <p className="text-xs font-bold uppercase text-[#43516B]">Score</p>
            <p className="font-display text-2xl font-bold text-[#17264A] mt-0.5">
              {formatNumber(score)}
            </p>
            <p className="text-xs text-[#69758B]">Points</p>
          </div>
        </div>

        {/* Rewards */}
        <div className="flex items-center justify-center gap-4 py-2 px-4 rounded-2xl bg-[#FFF1B8]/60 border border-[#E4C34C]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-[#FF922E]" aria-hidden="true" />
            <span className="font-display font-bold text-lg text-[#17264A]">
              +{formatNumber(xpEarned)} XP
            </span>
          </div>
          {coinsEarned > 0 && (
            <div className="flex items-center gap-1.5 pl-4 border-l border-[#E4C34C]">
              <Coins className="w-5 h-5 text-[#FF922E]" aria-hidden="true" />
              <span className="font-display font-bold text-lg text-[#17264A]">
                +{formatNumber(coinsEarned)}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2.5">
          {onNextLevel && (
            <Button onClick={onNextLevel} className="w-full" size="lg">
              Next Level
              <ArrowRight className="w-4 h-4 ml-1.5" aria-hidden="true" />
            </Button>
          )}
          {onReviewAnswers && (
            <Button onClick={onReviewAnswers} variant="outline" className="w-full">
              <CheckCircle2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Review Answers
            </Button>
          )}
          <Link href={returnHref} className="block">
            <Button variant="ghost" className="w-full">
              <LayoutGrid className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Return to Categories
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
