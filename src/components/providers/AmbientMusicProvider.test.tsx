import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AmbientMusicProvider, useAmbientMusic } from './AmbientMusicProvider';

function VolumeControl() {
  const { playing, toggle, volume, setVolume } = useAmbientMusic();
  return <>
    <button type="button" onClick={toggle}>{playing ? 'Pause background music' : 'Play background music'}</button>
    <input aria-label="Music volume" type="range" value={volume} min="0" max="1" step="0.1" onChange={event => setVolume(Number(event.target.value))} />
  </>;
}

describe('ambient music', () => {
  let paused: boolean;

  beforeEach(() => {
    paused = true;
    const storage = new Map<string, string>();
    vi.mocked(localStorage.getItem).mockImplementation(key => storage.get(key) ?? null);
    vi.mocked(localStorage.setItem).mockImplementation((key, value) => { storage.set(key, value); });
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      paused = false;
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      paused = true;
      this.dispatchEvent(new Event('pause'));
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('plays across the shared layout and remembers an explicit pause', () => {
    render(<AmbientMusicProvider><main>Quiz</main><VolumeControl /></AmbientMusicProvider>);
    expect(screen.getByRole('button', { name: 'Pause background music' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause background music' }));
    expect(localStorage.getItem('bible-quest-ambient-music-enabled')).toBe('false');
    fireEvent.click(screen.getByText('Quiz'));
    expect(paused).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Play background music' }));
    expect(paused).toBe(false);
  });

  it('respects saved preferences and stores volume changes', () => {
    localStorage.setItem('bible-quest-ambient-music-enabled', 'false');
    localStorage.setItem('bible-quest-ambient-music-volume', '0.2');
    const { container } = render(<AmbientMusicProvider><VolumeControl /></AmbientMusicProvider>);
    expect(paused).toBe(true);
    expect(container.querySelector('audio')?.volume).toBe(0.2);
    fireEvent.change(screen.getByLabelText('Music volume'), { target: { value: '0.6' } });
    expect(container.querySelector('audio')?.volume).toBe(0.6);
    expect(localStorage.getItem('bible-quest-ambient-music-volume')).toBe('0.6');
  });

  it('retries after a gesture when autoplay is blocked', () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error('Autoplay blocked'));
    render(<AmbientMusicProvider><main>Game</main></AmbientMusicProvider>);
    expect(paused).toBe(true);
    fireEvent.click(screen.getByText('Game'));
    expect(paused).toBe(false);
  });

  it('applies playback and volume changes from another tab', () => {
    const { container } = render(<AmbientMusicProvider><VolumeControl /></AmbientMusicProvider>);
    fireEvent(window, new StorageEvent('storage', { key: 'bible-quest-ambient-music-enabled', newValue: 'false' }));
    expect(paused).toBe(true);
    fireEvent(window, new StorageEvent('storage', { key: 'bible-quest-ambient-music-volume', newValue: '0.3' }));
    expect(container.querySelector('audio')?.volume).toBe(0.3);
    fireEvent(window, new StorageEvent('storage', { key: 'bible-quest-ambient-music-enabled', newValue: 'true' }));
    expect(paused).toBe(false);
    fireEvent(window, new StorageEvent('storage', { key: 'bible-quest-ambient-music-volume', newValue: 'NaN' }));
    expect(container.querySelector('audio')?.volume).toBe(0.4);
  });
});
