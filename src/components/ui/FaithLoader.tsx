'use client';

import { cn } from '@/lib/utils';
import { GameSpinner } from './GameSpinner';
import { CenteredLoading, LoadingMessage } from './CenteredLoading';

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
    <div className={cn('ui-loader', fullScreen && 'ui-loader-page', size === 'sm' && 'ui-loader-small', className)}>
      {fullScreen ? <CenteredLoading message={message} /> : <LoadingMessage message={message} />}
    </div>
  );
}

export function InlineLoader({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return <span aria-hidden="true" className={className}><GameSpinner size={size} /></span>;
}
