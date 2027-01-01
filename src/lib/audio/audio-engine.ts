/**
 * Bible Quest - Audio Engine
 * 
 * A reusable Web Audio API engine for generating procedural sound effects.
 * Handles AudioContext lifecycle, gain control, and sound effect scheduling.
 */

// Audio settings keys
const AUDIO_ENABLED_KEY = 'bible-quest-audio-enabled';
const VOLUME_KEY = 'bible-quest-volume';

// Check if Web Audio API is available
const isAudioSupported = typeof window !== 'undefined' && 
  !! (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);

// Safe defaults
const DEFAULT_VOLUME = 0.65;
const MAX_VOLUME = 1.0;
const MIN_VOLUME = 0.0;

// AudioContext singleton
let audioContext: AudioContext | null = null;
export let masterGainNode: GainNode | null = null;
let isAudioInitialized = false;
let isMuted = false;
let currentVolume = DEFAULT_VOLUME;

/**
 * Get or create the shared AudioContext instance.
 * Must be called after a user interaction due to autoplay policies.
 */
export function getAudioContext(): AudioContext | null {
  if (!isAudioSupported) {
    return null;
  }

  if (!audioContext) {
    try {
      const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      audioContext = new AudioContextConstructor();
      
      // Create master gain node for global volume control
      masterGainNode = audioContext.createGain();
      masterGainNode.gain.value = currentVolume;
      masterGainNode.connect(audioContext.destination);
      
      // Handle suspended state (autoplay policy)
      if (audioContext.state === 'suspended') {
        // Will be resumed on first user interaction
      }
    } catch (error) {
      console.warn('Failed to create AudioContext:', error);
      return null;
    }
  }

  return audioContext;
}

/**
 * Initialize the audio system. Must be called after user interaction.
 */
export async function initializeAudio(): Promise<boolean> {
  if (isAudioInitialized) return true;
  if (!isAudioSupported) return false;

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    // Resume if suspended (autoplay policy)
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Load saved settings
    loadAudioSettings();
    applyVolume();
    applyMuteState();

    isAudioInitialized = true;
    return true;
  } catch (error) {
    console.warn('Failed to initialize audio:', error);
    return false;
  }
}

/**
 * Load audio settings from localStorage
 */
function loadAudioSettings(): void {
  if (typeof window === 'undefined') return;

  try {
    const savedMuted = localStorage.getItem('bible-quest-audio-muted');
    const savedVolume = localStorage.getItem('bible-quest-volume');

    isMuted = savedMuted === 'true';
    currentVolume = DEFAULT_VOLUME;

    if (savedVolume !== null) {
      const parsed = parseFloat(savedVolume);
      if (!isNaN(parsed)) {
        currentVolume = Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, parsed));
      }
    }
  } catch (error) {
    console.warn('Failed to load audio settings:', error);
  }
}

// Storage events fire in other tabs, so reload the engine before reading its state.
export function syncAudioPreferences(): void {
  loadAudioSettings();
  applyVolume();
}

/**
 * Save audio settings to localStorage
 */
function saveAudioSettings(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('bible-quest-audio-muted', String(isMuted));
    localStorage.setItem('bible-quest-volume', String(currentVolume));
  } catch (error) {
    console.warn('Failed to save audio settings:', error);
  }
}

/**
 * Apply current volume to master gain node
 */
function applyVolume(): void {
  if (masterGainNode) {
    masterGainNode.gain.value = isMuted ? 0 : currentVolume;
  }
}

/**
 * Apply mute state
 */
function applyMuteState(): void {
  applyVolume();
}

/**
 * Get current audio state
 */
export function getAudioState(): {
  enabled: boolean;
  volume: number;
  muted: boolean;
  supported: boolean;
  initialized: boolean;
} {
  return {
    enabled: !isMuted,
    volume: currentVolume,
    muted: isMuted,
    supported: isAudioSupported,
    initialized: isAudioInitialized,
  };
}

/**
 * Toggle audio on/off
 */
export function toggleAudio(): boolean {
  isMuted = !isMuted;
  saveAudioSettings();
  applyMuteState();
  return !isMuted;
}

/**
 * Set master volume (0.0 to 1.0)
 */
export function setVolume(volume: number): void {
  currentVolume = Math.max(0, Math.min(1, volume));
  saveAudioSettings();
  applyVolume();
}

/**
 * Get current volume
 */
export function getVolume(): number {
  return currentVolume;
}

/**
 * Check if audio is muted
 */
export function isAudioMuted(): boolean {
  return isMuted;
}

/**
 * Clean up audio resources
 */
export function cleanupAudio(): void {
  if (audioContext && audioContext.state !== 'closed') {
    audioContext.close().catch(console.warn);
    audioContext = null;
    masterGainNode = null;
    isAudioInitialized = false;
  }
}

/**
 * Create a gain envelope for smooth attack/release
 */
export function createGainEnvelope(
  audioContext: AudioContext,
  attackTime: number = 0.01,
  decayTime: number = 0.1,
  sustainLevel: number = 0.7,
  releaseTime: number = 0.2
): GainNode {
  const gainNode = audioContext.createGain();
  const now = audioContext.currentTime;

  // Attack
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(1, now + attackTime);

  // Decay to sustain level
  gainNode.gain.linearRampToValueAtTime(sustainLevel, now + attackTime + decayTime);

  // Release will be triggered by caller
  (gainNode as GainNode & { release: (time?: number) => void }).release = (releaseTimeMs: number = releaseTime) => {
    const now = audioContext.currentTime;
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(0, now + releaseTimeMs);
  };

  return gainNode;
}

/**
 * Schedule a gain node to stop and clean up
 */
export function scheduleGainCleanup(gainNode: GainNode, delay: number): void {
  setTimeout(() => {
    try {
      gainNode.disconnect();
    } catch (e) {
      // Ignore cleanup errors
    }
  }, delay * 1000 + 100);
}

/**
 * Create an oscillator with the specified parameters
 */
export function createOscillator(
  audioContext: AudioContext,
  frequency: number,
  type: OscillatorType = 'sine',
  detune: number = 0
): OscillatorNode {
  const oscillator = audioContext.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.detune.value = detune;
  return oscillator;
}

/**
 * Play a simple tone with envelope
 */
export function playTone(
  audioContext: AudioContext,
  frequency: number,
  duration: number,
  options: {
    type?: OscillatorType;
    volume?: number;
    attackTime?: number;
    releaseTime?: number;
    detune?: number;
  } = {}
): OscillatorNode | null {
  if (!audioContext || audioContext.state === 'closed') return null;

  const {
    type = 'sine',
    volume = 0.5,
    attackTime = 0.01,
    releaseTime = 0.1,
    detune = 0,
  } = options;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = 'sine'; // Always use sine for clean tones
  oscillator.frequency.value = frequency;
  oscillator.detune.value = detune;

  const now = audioContext.currentTime;
  gainNode.gain.setValueAtTime(0, audioContext.currentTime);
  gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.01);
  gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + duration);

  oscillator.connect(gainNode);
  if (masterGainNode) {
    gainNode.connect(masterGainNode);
  }

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);

  // Cleanup
  setTimeout(() => {
    try {
      oscillator.disconnect();
      gainNode.disconnect();
    } catch (e) {
      // Ignore cleanup errors
    }
  }, (duration + 0.1) * 1000);

  return oscillator;
}

/**
 * Play a chord (multiple frequencies simultaneously)
 */
export function playChord(
  audioContext: AudioContext,
  frequencies: number[],
  duration: number,
  options: {
    volume?: number;
    attackTime?: number;
    releaseTime?: number;
  } = {}
): OscillatorNode[] {
  if (!audioContext || audioContext.state === 'closed') return [];

  const { volume = 0.3, attackTime = 0.02, releaseTime = 0.15 } = options;
  const oscillators: OscillatorNode[] = [];

  frequencies.forEach((freq, index) => {
    const oscillator = createOscillator(audioContext, freq, 'sine', 0);
    const gainNode = audioContext.createGain();

    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(volume / frequencies.length, now + 0.02);
    gainNode.gain.linearRampToValueAtTime(0, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(masterGainNode!);

    // Stagger start slightly for richness
    const delay = index * 0.02;
    oscillator.start(audioContext.currentTime + delay);
    oscillator.stop(audioContext.currentTime + duration + delay);

    oscillators.push(oscillator);

    // Cleanup
    setTimeout(() => {
      try {
        oscillator.disconnect();
      } catch (e) {
        // Ignore cleanup errors
      }
    }, (duration + 0.1) * 1000);
  });

  return oscillators;
}
