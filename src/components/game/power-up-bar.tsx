'use client';

import { Lightbulb, Scissors, SkipForward, Shuffle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PowerUpCounts {
  hint: number;
  removeTwo: number;
  skip: number;
  shuffle?: number;
}

export interface PowerUpBarProps {
  counts: PowerUpCounts;
  usedOnCurrentQuestion?: {
    hint?: boolean;
    removeTwo?: boolean;
  };
  showShuffle?: boolean;
  showRemoveTwo?: boolean;
  disabled?: boolean;
  onUseHint?: () => void;
  onUseRemoveTwo?: () => void;
  onUseSkip?: () => void;
  onUseShuffle?: () => void;
}

/**
 * Circular power-up buttons inspired by the bottom bar of the reference quiz UI.
 */
export function PowerUpBar({
  counts,
  usedOnCurrentQuestion,
  showShuffle = false,
  showRemoveTwo = true,
  disabled = false,
  onUseHint,
  onUseRemoveTwo,
  onUseSkip,
  onUseShuffle,
}: PowerUpBarProps) {
  return (
    <div
      className="flex items-center justify-center gap-4 py-2"
      role="toolbar"
      aria-label="Quiz power-ups"
    >
      {/* Hint */}
      {onUseHint && (
        <button
          type="button"
          onClick={onUseHint}
          disabled={disabled || counts.hint <= 0 || Boolean(usedOnCurrentQuestion?.hint)}
          className={cn(
            'relative w-13 h-13 rounded-full border-2 flex items-center justify-center transition-all shadow-sm',
            disabled || counts.hint <= 0 || usedOnCurrentQuestion?.hint
              ? 'bg-[#F0E4B8] border-[#E4C34C] text-[#69758B] opacity-60 cursor-not-allowed'
              : 'bg-[#9B75E8] hover:bg-[#875EDB] border-[#17264A] text-white active:scale-95'
          )}
          aria-label={`Use Hint (${counts.hint} left)`}
          title="Hint"
        >
          <Lightbulb className="w-6 h-6" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white border border-[#17264A] text-[#17264A] font-display font-bold text-[11px] flex items-center justify-center">
            {counts.hint}
          </span>
        </button>
      )}

      {/* Remove Two */}
      {showRemoveTwo && onUseRemoveTwo && (
        <button
          type="button"
          onClick={onUseRemoveTwo}
          disabled={disabled || counts.removeTwo <= 0 || Boolean(usedOnCurrentQuestion?.removeTwo)}
          className={cn(
            'relative w-13 h-13 rounded-full border-2 flex items-center justify-center transition-all shadow-sm',
            disabled || counts.removeTwo <= 0 || usedOnCurrentQuestion?.removeTwo
              ? 'bg-[#F0E4B8] border-[#E4C34C] text-[#69758B] opacity-60 cursor-not-allowed'
              : 'bg-[#45C7E8] hover:bg-[#2DB7DA] border-[#17264A] text-[#17264A] active:scale-95'
          )}
          aria-label={`Remove two wrong answers (${counts.removeTwo} left)`}
          title="Remove 2 Answers"
        >
          <Scissors className="w-6 h-6" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white border border-[#17264A] text-[#17264A] font-display font-bold text-[11px] flex items-center justify-center">
            {counts.removeTwo}
          </span>
        </button>
      )}

      {/* Shuffle (for Connect Letters) */}
      {showShuffle && onUseShuffle && (
        <button
          type="button"
          onClick={onUseShuffle}
          disabled={disabled}
          className={cn(
            'relative w-13 h-13 rounded-full border-2 flex items-center justify-center transition-all shadow-sm',
            disabled
              ? 'bg-[#F0E4B8] border-[#E4C34C] text-[#69758B] opacity-60 cursor-not-allowed'
              : 'bg-[#FF922E] hover:bg-[#EB7F1D] border-[#17264A] text-white active:scale-95'
          )}
          aria-label="Shuffle letters"
          title="Shuffle Letters"
        >
          <Shuffle className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {/* Skip Question */}
      {onUseSkip && (
        <button
          type="button"
          onClick={onUseSkip}
          disabled={disabled || counts.skip <= 0}
          className={cn(
            'relative w-13 h-13 rounded-full border-2 flex items-center justify-center transition-all shadow-sm',
            disabled || counts.skip <= 0
              ? 'bg-[#F0E4B8] border-[#E4C34C] text-[#69758B] opacity-60 cursor-not-allowed'
              : 'bg-[#FF922E] hover:bg-[#EB7F1D] border-[#17264A] text-white active:scale-95'
          )}
          aria-label={`Skip question (${counts.skip} left)`}
          title="Skip Question"
        >
          <SkipForward className="w-6 h-6" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white border border-[#17264A] text-[#17264A] font-display font-bold text-[11px] flex items-center justify-center">
            {counts.skip}
          </span>
        </button>
      )}
    </div>
  );
}
