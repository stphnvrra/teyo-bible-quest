'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Music2, VolumeX } from 'lucide-react';

const ENABLED_KEY = 'bible-quest-ambient-music-enabled';
const VOLUME_KEY = 'bible-quest-ambient-music-volume';
const DEFAULT_VOLUME = 0.4;

interface AmbientMusicControls {
  playing: boolean;
  volume: number;
  toggle: () => void;
  setVolume: (volume: number) => void;
}

const AmbientMusicContext = createContext<AmbientMusicControls | null>(null);

export function useAmbientMusic() {
  const context = useContext(AmbientMusicContext);
  if (!context) throw new Error('useAmbientMusic must be used inside AmbientMusicProvider');
  return context;
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Playback still works when browser storage is unavailable.
  }
}

export function AmbientMusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const enabledRef = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [volume, updateVolume] = useState(DEFAULT_VOLUME);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (audio && enabledRef.current && audio.paused) {
      // Browsers may require a user gesture before allowing audible playback.
      void audio.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let initialVolume = DEFAULT_VOLUME;
    try {
      enabledRef.current = localStorage.getItem(ENABLED_KEY) !== 'false';
      const storedVolume = localStorage.getItem(VOLUME_KEY);
      if (storedVolume !== null) {
        const parsed = Number(storedVolume);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) initialVolume = parsed;
      }
    } catch {
      enabledRef.current = true;
    }
    audio.volume = initialVolume;
    updateVolume(initialVolume);
    play();

    // Retry after interaction if autoplay was blocked. An explicit pause disables retries.
    document.addEventListener('click', play);
    document.addEventListener('keydown', play);
    return () => {
      document.removeEventListener('click', play);
      document.removeEventListener('keydown', play);
      audio.pause();
    };
  }, [play]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      enabledRef.current = false;
      savePreference(ENABLED_KEY, 'false');
      audio.pause();
    } else {
      enabledRef.current = true;
      savePreference(ENABLED_KEY, 'true');
      play();
    }
  }, [play]);

  const setVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    if (audioRef.current) audioRef.current.volume = next;
    updateVolume(next);
    savePreference(VOLUME_KEY, String(next));
  }, []);

  return (
    <AmbientMusicContext.Provider value={{ playing, volume, toggle, setVolume }}>
      <audio
        ref={audioRef}
        src="/audio/heavenly-stillness.mp3"
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {children}
      <footer className="flex justify-center px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-md:pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause background music' : 'Play background music'}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d3b86e] bg-[#fff4ce] px-4 text-sm font-bold text-[#17264a] hover:bg-[#ffe79a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17264a]"
        >
          {playing ? <Music2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
          Music {playing ? 'on' : 'off'}
        </button>
      </footer>
    </AmbientMusicContext.Provider>
  );
}
