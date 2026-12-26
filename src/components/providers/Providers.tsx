'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AudioProvider } from './AudioProvider';
import { MotionProvider } from './MotionProvider';
import { SiteDecor } from './SiteDecor';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          <MotionProvider>

            {children}
            <SiteDecor />
          </MotionProvider>
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
