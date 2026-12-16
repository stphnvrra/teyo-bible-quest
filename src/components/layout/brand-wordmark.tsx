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
    compact: { w: 48, h: 48 },
    default: { w: 64, h: 64 },
    large: { w: 80, h: 80 },
  };
  const { w, h } = sizes[size];

  return (
    <Link href="/" className={cn('inline-flex items-center gap-3', className)} aria-label="TEYO Bible Quest home">
      <Image
        src="/teyo-logo.png"
        alt="TEYO Bible Quest logo"
        width={w}
        height={h}
        className={cn('shrink-0 rounded-lg shadow-sm', size === 'compact' && '')}
        priority
        style={{ display: 'block' }}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
      {size !== 'compact' && (
        <span className="teyo-wordmark text-xl sm:text-2xl whitespace-nowrap">
          <span className="teyo-wordmark-teyo">TEYO</span>{' '}
          <span className="text-text-primary">Bible</span>{' '}
          <span className="teyo-wordmark-quest">Quest</span>
        </span>
      )}
    </Link>
  );
}