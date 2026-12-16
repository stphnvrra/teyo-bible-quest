/**
 * Bible Quest - Sound Effects
 * 
 * Procedurally generated sound effects using Web Audio API.
 * All sounds are synthesized programmatically - no external audio files needed.
 */

import {
  getAudioContext,
  masterGainNode,
} from './audio-engine';

/**
 * Play correct answer sound - pleasant ascending chime
 * Two or three pleasant ascending notes with a sparkle effect
 * Duration: ~400-650ms
 */
export function playCorrectSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Play ascending major chord (C-E-G) for a pleasant, rewarding sound
  const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5

  // Play each note with slight delay for a chime effect
  frequencies.forEach((freq, index) => {
    const delay = index * 0.08; // 80ms between notes

    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.01 + index * 0.08);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6 + index * 0.08);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.5 + index * 0.08);
  });
}

/**
 * Play incorrect answer sound - gentle low tone
 * Gentle low-pitched tone with soft descending notes
 * Duration: ~250-400ms
 */
export function playIncorrectSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Low descending tone - gentle, not harsh
  const frequencies = [220, 164.81]; // A3 to E3 descending

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.1;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.5 + delay);
  });
}

/**
 * Play button click sound - short soft pop
 * Duration: ~60-120ms
 */
export function playClickSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  const oscNode = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscNode.type = 'sine';
  oscNode.frequency.value = 800; // High-pitched click

  const now = ctx.currentTime;
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(0.3, now + 0.005);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  oscNode.connect(gainNode);
  gainNode.connect(masterGainNode!);

  oscNode.start(now);
  oscNode.stop(now + 0.08);
}

/**
 * Play XP reward sound - ascending collection tones
 * Bright, sparkling ascending tones
 * Duration: ~350-600ms
 */
export function playXPSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Ascending pentatonic scale for rewarding feel
  const frequencies = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.06;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.5 + delay);
  });
}

/**
 * Play level up sound - celebratory ascending musical notes
 * 3-5 ascending notes with final sustained note
 * Duration: ~900-1500ms
 */
export function playLevelUpSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Major chord arpeggio ascending + final chord
  const frequencies = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.12;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.02 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 1.5 + delay);
  });

  // Final chord
  setTimeout(() => {
    [523.25, 659.25, 783.99].forEach((freq, index) => {
      const oscNode = ctx.createOscillator();
      const gainNode = ctx.createGain();

      if (!masterGainNode) return;

      oscNode.type = 'sine';
      oscNode.frequency.value = freq;

      const delay = index * 0.02;
      const now = ctx.currentTime;

      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.15, now + 0.01 + delay);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.5 + delay);

      oscNode.connect(gainNode);
      gainNode.connect(masterGainNode!);

      oscNode.start(now + delay);
      oscNode.stop(now + 2 + delay);
    });
  }, 800);
}

/**
 * Play achievement unlocked sound - magical shimmering effect
 * Multiple soft bell-like tones with premium feel
 * Duration: ~800-1200ms
 */
export function playAchievementSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Ethereal bell-like tones - multiple harmonics
  const baseFreqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

  baseFreqs.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.15;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 1.5 + delay);
  });

  // Add a subtle shimmer with a higher harmonic
  setTimeout(() => {
    const harmonicFreqs = [1046.50, 1318.51, 1567.98]; // C6, E6, G6
    harmonicFreqs.forEach((freq, index) => {
      const oscNode = ctx.createOscillator();
      const gainNode = ctx.createGain();

      if (!masterGainNode) return;

      oscNode.type = 'sine';
      oscNode.frequency.value = freq;

      const now = ctx.currentTime;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.08, now + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      oscNode.connect(gainNode);
      gainNode.connect(masterGainNode!);

      oscNode.start(now);
      oscNode.stop(now + 1.0);
    });
  }, 400);
}

/**
 * Play quiz completion sound - celebratory musical phrase
 * More elaborate than correct answer sound
 * Duration: ~1000-1800ms
 */
export function playCompletionSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Celebratory major scale run + final chord
  const melodyNotes = [
    { freq: 523.25, delay: 0, dur: 0.2 },
    { freq: 587.33, delay: 0.12, dur: 0.2 },
    { freq: 659.25, delay: 0.24, dur: 0.2 },
    { freq: 698.46, delay: 0.36, dur: 0.2 },
    { freq: 783.99, delay: 0.48, dur: 0.2 },
    { freq: 880.00, delay: 0.60, dur: 0.2 },
    { freq: 987.77, delay: 0.72, dur: 0.2 },
    { freq: 1046.50, delay: 0.84, dur: 0.4 },
  ];

  // Play melody
  melodyNotes.forEach(note => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = note.freq;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + note.delay);
    gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.01 + note.delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + note.delay + note.dur);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + note.delay);
    oscNode.stop(ctx.currentTime + note.delay + note.dur);
  });

  // Final major chord
  setTimeout(() => {
    [523.25, 659.25, 783.99].forEach((freq, index) => {
      const oscNode = ctx.createOscillator();
      const gainNode = ctx.createGain();

      if (!masterGainNode) return;

      oscNode.type = 'sine';
      oscNode.frequency.value = freq;

      const delay = index * 0.02;
      const now = ctx.currentTime;

      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.15, now + 0.01 + delay);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.0 + delay);

      oscNode.connect(gainNode);
      gainNode.connect(masterGainNode!);

      oscNode.start(now + delay);
      oscNode.stop(now + 2 + delay);
    });
  }, 1000);
}

/**
 * Play streak reward sound - repeating ascending notes with bright chime
 * Duration: ~500-800ms
 */
export function playStreakSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Three ascending notes with final bright chime
  const frequencies = [659.25, 783.99, 1046.50]; // E5, G5, C6

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.1;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.5 + delay);
  });

  // Final bright chime
  setTimeout(() => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    if (!masterGainNode) return;

    oscNode.type = 'sine';
    oscNode.frequency.value = 1318.51; // E6 - bright high note

    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(now);
    oscNode.stop(now + 1.0);
  }, 500);
}

/**
 * Play correct match sound - harmonious pair confirmation
 * Two quick harmonious tones
 * Duration: ~200-350ms
 */
export function playMatchSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Perfect fifth interval - very satisfying
  const frequencies = [523.25, 783.99]; // C5 to G5 (perfect fifth)

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.05;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.3 + delay);
  });
}

/**
 * Play mismatch sound - gentle low double tone
 * Short, non-punishing
 * Duration: ~200-300ms
 */
export function playMismatchSound(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGainNode) return;

  // Gentle low double tone - not harsh
  const frequencies = [196.00, 164.81]; // G3 to E3 descending

  frequencies.forEach((freq, index) => {
    const oscNode = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscNode.type = 'sine';
    oscNode.frequency.value = freq;

    const delay = index * 0.08;

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01 + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25 + delay);

    oscNode.connect(gainNode);
    gainNode.connect(masterGainNode!);

    oscNode.start(ctx.currentTime + delay);
    oscNode.stop(ctx.currentTime + 0.3 + delay);
  });
}