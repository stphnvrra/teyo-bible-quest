'use client';

import { useGameAudio } from '@/hooks/use-game-audio';
import { Button } from '@/components/ui/Button';
import { Separator } from '@/components/ui/Separator';
import { Volume2, X } from 'lucide-react';
import { useAmbientMusic } from '@/components/providers/AmbientMusicProvider';

interface AudioSettingsPanelProps {
  className?: string;
  onClose?: () => void;
}

/**
 * Audio Settings Panel
 * Provides controls for sound effects toggle, volume slider, and mute toggle
 */
export function AudioSettingsPanel({ className = '', onClose }: AudioSettingsPanelProps) {
  const music = useAmbientMusic();
  const { 
    volume, 
    enabled, 
    toggleAudio, 
    setVolume,
    playCorrect,
    playIncorrect,
    playClick,
    playXP,
    playLevelUp,
    playAchievement,
    playCompletion,
    playStreak,
    playMatch,
  } = useGameAudio();

  const handleVolumeChange = (value: number) => {
    setVolume(value / 100);
  };

  return (
    <div className={`ui-panel max-w-2xl p-3 sm:p-5 ${className}`}>
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Audio Settings</h3>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
          )}
        </div>

        {/* Master Toggle */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex-shrink-0">
                <Volume2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium">Sound Effects</p>
                <p className="text-slate-400 text-sm">Enable or disable all game sound effects</p>
              </div>
            </div>
            <button
              onClick={toggleAudio}
              aria-label="Sound effects"
              className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-border transition-colors focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 ${enabled ? 'bg-primary' : 'bg-background-tertiary'}`}
              role="switch"
              aria-checked={enabled}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${enabled ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <Separator className="my-4" />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">Background Music</p>
                <p className="text-sm text-text-secondary">Play the ambient soundtrack throughout the site and games.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Background music"
                aria-checked={music.playing}
                onClick={music.toggle}
                className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${music.playing ? 'bg-primary' : 'bg-background-tertiary'}`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow ${music.playing ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>
            <label className="flex items-center justify-between text-sm" htmlFor="ambient-music-volume">
              Music volume <span>{Math.round(music.volume * 100)}%</span>
            </label>
            <input
              id="ambient-music-volume"
              type="range"
              min="0"
              max="100"
              value={Math.round(music.volume * 100)}
              onChange={(event) => music.setVolume(Number(event.target.value) / 100)}
              className="w-full cursor-pointer accent-primary"
            />
          </div>

          <Separator className="my-4" />

          {/* Volume Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.47l-3.54 3.54a.75.75 0 01-1.06 0l-2.5-2.5a.75.75 0 010-1.06l3.54-3.54a.75.75 0 011.06 0l4.5 4.5a.75.75 0 010 1.06l-3 3a.75.75 0 01-1.06 0l-1.5-1.5a.75.75 0 010-1.06l3.54-3.54a.75.75 0 011.06 0l1.5 1.5a.75.75 0 001.06 0z" />
                </svg>
                <span className="font-medium">Volume</span>
              </div>
              <span className="text-sm text-slate-400 font-mono">{Math.round(volume * 100)}%</span>
            </div>
            
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(volume * 100)}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-full appearance-none cursor-pointer accent-blue-500"
              aria-label="Volume"
            />
            
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Mute</span>
              <span>Max</span>
            </div>
          </div>

          <Separator className="my-4" />

          {/* Test Sound Buttons */}
          <div className="space-y-2">
            <p className="text-xs text-slate-500 mb-2">Test Sounds</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <Button 
                variant="outline"
                className="w-full py-2 px-3 rounded-lg bg-slate-800/50 border border-slate-700 hover:bg-slate-700/50 text-sm font-medium transition-colors text-left justify-start"
                onClick={playCorrect}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>Correct</span>
                </span>
              </Button>
              <Button 
                variant="outline"
                className="w-full py-2 px-3 rounded-lg bg-slate-800/50 border border-slate-700 hover:bg-slate-700/50 text-sm font-medium transition-colors text-left justify-start"
                onClick={playIncorrect}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  <span>Incorrect</span>
                </span>
              </Button>
              <Button 
                variant="outline"
                className="w-full py-2 px-3 rounded-lg bg-slate-800/50 border border-slate-700 hover:bg-slate-700/50 text-sm font-medium transition-colors text-left justify-start"
                onClick={playClick}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.5 6.5a1 1 0 01-1.414 0L3 14.172a1 1 0 010-1.414l6.5-6.5a1 1 0 011.414 0l2.5 2.5a1 1 0 001.414 0l4.5-4.5a1 1 0 011.414 0l3.5 3.5a1 1 0 010 1.414z" /></svg>
                  <span>Click</span>
                </span>
              </Button>
              <Button 
                variant="outline"
                className="w-full py-2 px-3 rounded-lg bg-slate-800/50 border border-slate-700 hover:bg-slate-700/50 text-sm font-medium transition-colors text-left justify-start"
                onClick={playXP}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>XP Gain</span>
                </span>
              </Button>
              <Button variant="outline" onClick={playLevelUp} className="text-xs min-h-[44px]">
                Level Up
              </Button>
              <Button variant="outline" onClick={playAchievement} className="text-xs min-h-[44px]">
                Achievement
              </Button>
              <Button variant="outline" onClick={playCompletion} className="text-xs min-h-[44px]">
                Complete
              </Button>
              <Button variant="outline" onClick={playStreak} className="text-xs min-h-[44px]">
                Streak
              </Button>
              <Button variant="outline" onClick={playMatch} className="text-xs min-h-[44px]">
                Match
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
