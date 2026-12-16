'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AudioProvider } from './AudioProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          {children}
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}