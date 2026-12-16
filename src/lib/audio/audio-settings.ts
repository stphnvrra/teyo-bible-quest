/**
 * Bible Quest - Audio Settings
 * 
 * Manages audio preferences persistence and default settings.
 */

// Storage keys
const AUDIO_ENABLED_KEY = 'bible-quest-audio-enabled';
const VOLUME_KEY = 'bible-quest-volume';

// Default settings
export const DEFAULT_AUDIO_SETTINGS = {
  enabled: true,
  volume: 0.65, // 65% default volume
};

/**
 * Load audio settings from localStorage
 */
export function loadAudioSettings(): { enabled: boolean; volume: number } {
  if (typeof window === 'undefined') {
    return { enabled: true, volume: 0.65 };
  }

  try {
    const enabled = localStorage.getItem('bible-quest-audio-enabled');
    const volume = localStorage.getItem('bible-quest-volume');

    return {
      enabled: enabled !== 'false', // Default to true
      volume: volume ? parseFloat(volume) : 0.65,
    };
  } catch (error) {
    console.warn('Failed to load audio settings:', error);
    return { enabled: true, volume: 0.65 };
  }
}

/**
 * Save audio settings to localStorage
 */
export function saveAudioSettings(settings: { enabled: boolean; volume: number }): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('bible-quest-audio-enabled', String(settings.enabled));
    localStorage.setItem('bible-quest-volume', String(settings.volume));
  } catch (error) {
    console.warn('Failed to save audio settings:', error);
  }
}

/**
 * Get default audio settings
 */
export function getDefaultAudioSettings() {
  return {
    enabled: true,
    volume: 0.65,
  };
}