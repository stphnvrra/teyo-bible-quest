'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AudioProvider } from './AudioProvider';
import { JesusGuide } from '@/components/ui/JesusGuide';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          {children}
          <JesusGuide />
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
