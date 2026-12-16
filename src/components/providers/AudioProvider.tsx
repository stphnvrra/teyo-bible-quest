'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { initializeAudio } from '@/lib/audio';

interface AudioProviderProps {
  children: React.ReactNode;
}

/**
 * AudioProvider
 * Initializes the Web Audio API on first user interaction.
 * Must wrap the application to handle browser autoplay policies.
 */
export function AudioProvider({ children }: AudioProviderProps) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const handleUserInteraction = async () => {
      // Initialize audio on first user interaction
      await initializeAudio();
      setInitialized(true);
      
      // Remove listeners after first interaction
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
    };

    // Add event listeners for user interaction
    document.addEventListener('click', handleUserInteraction, { once: true, passive: true });
    document.addEventListener('keydown', handleUserInteraction, { once: true, passive: true });
    document.addEventListener('touchstart', handleUserInteraction, { once: true, passive: true });
  }, []);

  return <>{children}</>;
}