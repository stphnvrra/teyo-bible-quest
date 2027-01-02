'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { ProtectedSessionGate } from './ProtectedSessionGate';
import { AudioProvider } from './AudioProvider';
import { AmbientMusicProvider } from './AmbientMusicProvider';
import { MotionProvider } from './MotionProvider';
import { SiteDecor } from './SiteDecor';
import { ToastProvider } from '@/components/feedback/ToastProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          <AmbientMusicProvider>
            <MotionProvider>
              <ToastProvider>
                <ProtectedSessionGate>{children}</ProtectedSessionGate>
                <SiteDecor />
              </ToastProvider>
            </MotionProvider>
          </AmbientMusicProvider>
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
