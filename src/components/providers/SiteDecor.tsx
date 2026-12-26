'use client';

import { usePathname } from 'next/navigation';
import { JesusGuide } from '@/components/ui/JesusGuide';
import { QuestAtmosphere } from '@/components/ui/QuestAtmosphere';

export function SiteDecor() {
  const pathname = usePathname();
  return pathname === '/' ? null : <><QuestAtmosphere /><JesusGuide /></>;
}
