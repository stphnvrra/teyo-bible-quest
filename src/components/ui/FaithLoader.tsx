'use client';

import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GameSpinner } from './GameSpinner';

interface FaithLoaderProps {
  message?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
export type { FaithLoaderProps };

/** An in-flow loading state that keeps navigation and focus available. */
export function FaithLoader({
  message = 'Preparing your Scripture journey',
  fullScreen = false,
  size = 'md',
  className,
}: FaithLoaderProps) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading"
      className={cn('ui-loader', fullScreen && 'ui-loader-page', size === 'sm' && 'ui-loader-small', className)}>
      <div className="ui-loader-card">
        <span className="ui-icon-tile quest-loading-star" aria-hidden="true"><Sparkles size={22} /></span>
        <p className="font-display font-bold text-text-primary">{message}</p>
        <div className="ui-loader-lines" aria-hidden="true">
          <span className="ui-skeleton" />
          <span className="ui-skeleton" />
          <span className="ui-skeleton" />
        </div>
      </div>
    </div>
  );
}

export function InlineLoader({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return <span aria-hidden="true" className={className}><GameSpinner size={size} /></span>;
}
