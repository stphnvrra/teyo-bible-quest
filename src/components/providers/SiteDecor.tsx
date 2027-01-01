'use client';

import { usePathname } from 'next/navigation';
import { JesusGuide } from '@/components/ui/JesusGuide';
import { QuestAtmosphere } from '@/components/ui/QuestAtmosphere';

export function SiteDecor() {
  const pathname = usePathname();
  if (pathname === '/') return null;
  const isAuthPage = pathname === '/login' || pathname === '/register';
  return <><QuestAtmosphere />{!isAuthPage && <JesusGuide />}</>;
}
