'use client';

import { type ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AudioProvider } from './AudioProvider';
import { JesusGuide } from '@/components/ui/JesusGuide';
import { MotionProvider } from './MotionProvider';
import { QuestAtmosphere } from '@/components/ui/QuestAtmosphere';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AudioProvider>
          <MotionProvider>
            <QuestAtmosphere />
            {children}
            <JesusGuide />
          </MotionProvider>
        </AudioProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
