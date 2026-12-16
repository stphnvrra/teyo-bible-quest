'use client';

import { useGameAudio } from '@/hooks/use-game-audio';
import { Button } from '@/components/ui/Button';
import { Volume2, VolumeX, Volume1 } from 'lucide-react';

interface AudioSettingsButtonProps {
  className?: string;
}

/**
 * Audio Settings Button
 * Shows volume level and toggles mute on click
 */
export function AudioSettingsButton({ className = '' }: AudioSettingsButtonProps) {
  const { volume, toggleAudio } = useGameAudio();

  const isMuted = volume === 0 || !volume;

  return (
    <Button
      variant="ghost"
      size="sm"
      className={`relative ${className}`}
      onClick={toggleAudio}
      aria-label={isMuted ? 'Unmute' : 'Mute'}
      disabled={false}
    >
      {isMuted ? (
        <VolumeX className="w-5 h-5 text-slate-400" />
      ) : volume < 0.33 ? (
        <Volume2 className="w-5 h-5 text-slate-300" />
      ) : volume < 0.66 ? (
        <Volume1 className="w-5 h-5 text-slate-300" />
      ) : (
        <Volume1 className="w-5 h-5 text-slate-300" />
      )}
    </Button>
  );
}