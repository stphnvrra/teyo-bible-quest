/**
 * Bible Quest - Game Audio Hook
 * 
 * React hook for managing game audio state and playback.
 * Provides a clean interface for playing sound effects throughout the app.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  initializeAudio as initAudioEngine,
  getAudioState,
  syncAudioPreferences,
  toggleAudio as toggleAudioEngine,
  setVolume as setVolumeEngine,
  playCorrectSound,
  playIncorrectSound,
  playClickSound,
  playXPSound,
  playLevelUpSound,
  playAchievementSound,
  playCompletionSound,
  playStreakSound,
  playMatchSound,
  playMismatchSound,
} from '@/lib/audio';

interface UseGameAudioReturn {
  // State
  enabled: boolean;
  volume: number;
  muted: boolean;
  supported: boolean;
  initialized: boolean;
  
  // Actions
  initializeAudio: () => Promise<boolean>;
  toggleAudio: () => boolean;
  setVolume: (volume: number) => void;
  
  // Sound effect functions
  playCorrect: () => void;
  playIncorrect: () => void;
  playClick: () => void;
  playXP: () => void;
  playLevelUp: () => void;
  playAchievement: () => void;
  playCompletion: () => void;
  playStreak: () => void;
  playMatch: () => void;
  playMismatch: () => void;
}

/**
 * Custom hook for managing game audio
 * Provides a clean interface for playing sound effects throughout the app
 */
export function useGameAudio(): UseGameAudioReturn {
  const [state, setState] = useState({
    enabled: true,
    volume: 0.65,
    muted: false,
    supported: false,
    initialized: false,
  });
  const mountedRef = useRef(false);

  // Initialize audio on mount
  useEffect(() => {
    mountedRef.current = true;
    syncAudioPreferences();
    queueMicrotask(() => {
      if (mountedRef.current) setState(getAudioState());
    });
    
    const initAudio = async () => {
      await initAudioEngine();
      if (mountedRef.current) {
        setState(getAudioState());
      }
    };
    
    void initAudio();
    return () => { mountedRef.current = false; };
  }, []);

  // Sync state with audio engine (for external changes like localStorage sync)
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== null && event.key !== 'bible-quest-audio-muted' && event.key !== 'bible-quest-volume') return;
      syncAudioPreferences();
      setState(getAudioState());
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Initialize audio on first user interaction
  const initializeAudio = useCallback(async () => {
    const initialized = await initAudioEngine();
    if (mountedRef.current) {
      setState(getAudioState());
    }
    return initialized;
  }, []);

  // Toggle audio on/off
  const toggleAudio = useCallback(() => {
    const newState = toggleAudioEngine();
    setState(getAudioState());
    return newState;
  }, []);

  // Set volume (0-1)
  const setVolume = useCallback((volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    setVolumeEngine(clampedVolume);
    setState(getAudioState());
  }, []);

  // Sound effect functions - wrapped to check if audio is enabled
  const playCorrect = useCallback(() => {
    playCorrectSound();
  }, []);

  const playIncorrect = useCallback(() => {
    playIncorrectSound();
  }, []);

  const playClick = useCallback(() => {
    playClickSound();
  }, []);

  const playXP = useCallback(() => {
    playXPSound();
  }, []);

  const playLevelUp = useCallback(() => {
    playLevelUpSound();
  }, []);

  const playAchievement = useCallback(() => {
    playAchievementSound();
  }, []);

  const playCompletion = useCallback(() => {
    playCompletionSound();
  }, []);

  const playStreak = useCallback(() => {
    playStreakSound();
  }, []);

  const playMatch = useCallback(() => {
    playMatchSound();
  }, []);

  const playMismatch = useCallback(() => {
    playMismatchSound();
  }, []);

  return {
    // State
    enabled: state.enabled,
    volume: state.volume,
    muted: state.muted,
    supported: state.supported,
    initialized: state.initialized,
    
    // Actions
    initializeAudio,
    toggleAudio,
    setVolume,
    
    // Sound effects
    playCorrect,
    playIncorrect,
    playClick,
    playXP,
    playLevelUp,
    playAchievement,
    playCompletion,
    playStreak,
    playMatch,
    playMismatch,
  };
}

export type { UseGameAudioReturn };
