import { publicImage } from '@/lib/public-image';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * TEYO BIBLE QUEST brand wordmark / logo.
 *
 * Renders the official TEYO logo image from /teyo-logo.png.
 * Falls back to a text wordmark if the image fails to load.
 *
 * Size variants:
 * - compact (sidebar/mobile nav): 48px
 * - default (page headers): 64px
 * - large (landing hero): 80px
 */
export function BrandWordmark({ 
  size = 'default', 
  className 
}: { 
  size?: 'compact' | 'default' | 'large'; 
  className?: string 
}) {
  const sizes = {
    compact: { w: 40, h: 40 },
    default: { w: 44, h: 44 },
    large: { w: 72, h: 72 },
  };
  const { w, h } = sizes[size];

  return (
    <Link href="/" className={cn('inline-flex items-center gap-2.5 min-w-0 max-w-full', className)}
      aria-label={size === 'compact' ? 'TEYO Bible Quest home' : undefined}>
      <Image
        src={publicImage("/teyo-logo.png")}
        alt=""
        width={w}
        height={h}
        className="shrink-0 rounded-xl shadow-sm"
        priority
        style={{ display: 'block' }}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
      {size !== 'compact' && (
        <span className="teyo-wordmark teyo-wordmark-lockup">
          <span className="teyo-wordmark-title">
            <span className="teyo-wordmark-teyo">TEYO</span>{' '}
            <span className="text-text-primary">Bible</span>{' '}
            <span className="teyo-wordmark-quest">Quest</span>
          </span>
          <span className="teyo-wordmark-subtitle">Scripture Adventure</span>
        </span>
      )}
    </Link>
  );
}
