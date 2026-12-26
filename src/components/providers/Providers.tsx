'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AudioProvider } from './AudioProvider';
import { AmbientMusicProvider } from './AmbientMusicProvider';
import { MotionProvider } from './MotionProvider';
import { SiteDecor } from './SiteDecor';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          <AmbientMusicProvider>
            <MotionProvider>
              {children}
              <SiteDecor />
            </MotionProvider>
          </AmbientMusicProvider>
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
