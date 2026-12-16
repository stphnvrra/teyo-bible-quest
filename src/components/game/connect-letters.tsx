'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Shuffle, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn, shuffleArray } from '@/lib/utils';

export interface ConnectLettersProps {
  questionText: string;
  answer: string;
  scriptureReference?: string;
  disabled?: boolean;
  onSubmit: (submittedAnswer: string) => void;
}

interface LetterTile {
  id: string;
  char: string;
}

/**
 * Connect Letters gameplay component inspired by the reference quiz UI.
 * Players tap letter tiles to fill answer slots; supports removing, clearing,
 * and shuffling letters without requiring drag-and-drop.
 */
export function ConnectLetters({
  questionText,
  answer,
  scriptureReference,
  disabled = false,
  onSubmit,
}: ConnectLettersProps) {
  const normalizedTarget = useMemo(
    () => answer.replace(/\s+/g, '').toUpperCase(),
    [answer]
  );

  const initialTiles = useMemo<LetterTile[]>(() => {
    const chars = normalizedTarget.split('');
    return shuffleArray(
      chars.map((char, index) => ({
        id: `tile-${index}-${char}`,
        char,
      }))
    );
  }, [normalizedTarget]);

  const [tiles, setTiles] = useState<LetterTile[]>(initialTiles);
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>(
    () => Array(normalizedTarget.length).fill(null)
  );

  const usedTileIds = useMemo(
    () => new Set(selectedIds.filter((id): id is string => id !== null)),
    [selectedIds]
  );

  const handleSelectTile = (tile: LetterTile) => {
    if (disabled || usedTileIds.has(tile.id)) return;
    const nextEmptyIndex = selectedIds.findIndex((id) => id === null);
    if (nextEmptyIndex === -1) return;

    const updated = [...selectedIds];
    updated[nextEmptyIndex] = tile.id;
    setSelectedIds(updated);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    if (disabled || selectedIds[slotIndex] === null) return;
    const updated = [...selectedIds];
    updated[slotIndex] = null;
    setSelectedIds(updated);
  };

  const handleClear = () => {
    if (disabled) return;
    setSelectedIds(Array(normalizedTarget.length).fill(null));
  };

  const handleShuffle = () => {
    if (disabled) return;
    setTiles((prev) => shuffleArray([...prev]));
  };

  const currentAnswer = selectedIds
    .map((id) => tiles.find((t) => t.id === id)?.char ?? '')
    .join('');

  const isComplete = selectedIds.every((id) => id !== null);

  return (
    <div className="space-y-5">
      <div className="text-center space-y-1.5">
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#17264A]">
          {questionText}
        </h2>
        {scriptureReference && (
          <p className="text-xs font-semibold text-[#43516B]">{scriptureReference}</p>
        )}
      </div>

      {/* Answer Slots */}
      <div
        className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-2"
        role="group"
        aria-label="Answer letter slots"
      >
        {selectedIds.map((tileId, idx) => {
          const tile = tileId ? tiles.find((t) => t.id === tileId) : null;
          return (
            <button
              key={`slot-${idx}`}
              type="button"
              onClick={() => handleRemoveSlot(idx)}
              disabled={disabled || !tile}
              aria-label={tile ? `Remove letter ${tile.char} from slot ${idx + 1}` : `Empty slot ${idx + 1}`}
              className={cn(
                'w-10 h-11 sm:w-12 sm:h-12 rounded-xl font-display font-bold text-lg sm:text-xl flex items-center justify-center border-2 transition-all',
                tile
                  ? 'bg-[#8AD927] border-[#6CB514] text-[#17264A] shadow-sm active:scale-95'
                  : 'bg-[#17264A]/10 border-[#17264A]/30 text-transparent'
              )}
            >
              {tile?.char ?? '_'}
            </button>
          );
        })}
      </div>

      {/* Available Letter Tiles */}
      <div
        className="flex flex-wrap items-center justify-center gap-2 pt-1"
        role="group"
        aria-label="Available letter tiles"
      >
        {tiles.map((tile) => {
          const isUsed = usedTileIds.has(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handleSelectTile(tile)}
              disabled={disabled || isUsed}
              aria-label={`Select letter ${tile.char}`}
              className={cn(
                'w-11 h-11 sm:w-12 sm:h-12 rounded-xl font-display font-bold text-lg sm:text-xl flex items-center justify-center border-2 transition-all',
                isUsed
                  ? 'bg-[#F0E4B8]/60 border-[#E4C34C]/50 text-[#69758B]/40 cursor-not-allowed'
                  : 'bg-[#9B75E8] hover:bg-[#875EDB] border-[#774EC9] text-white shadow-sm active:scale-95'
              )}
            >
              {tile.char}
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2.5 pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={disabled || usedTileIds.size === 0}
        >
          <RotateCcw className="w-4 h-4 mr-1" aria-hidden="true" />
          Clear
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleShuffle}
          disabled={disabled}
        >
          <Shuffle className="w-4 h-4 mr-1" aria-hidden="true" />
          Shuffle
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => onSubmit(currentAnswer)}
          disabled={disabled || !isComplete}
        >
          <Check className="w-4 h-4 mr-1" aria-hidden="true" />
          Submit
        </Button>
      </div>
    </div>
  );
}
