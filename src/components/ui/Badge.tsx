'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', dot = false, children, ...props }, ref) => {
    const variantStyles = {
      default: 'bg-surface-secondary text-text-secondary border border-border-light',
      primary: 'bg-primary/15 text-[#805507] border border-primary/40',
      success: 'bg-success/15 text-green-600 border border-success/50',
      warning: 'bg-warning/15 text-orange-600 border border-warning/50',
      danger: 'bg-danger/10 text-red-600 border border-danger/40',
      accent: 'bg-special/15 text-purple-600 border border-special/50',
      outline: 'bg-transparent text-text-secondary border border-border',
    };

    const sizeStyles = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-sm',
      lg: 'px-3 py-1.5 text-base',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center font-medium rounded-full',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full mr-1.5',
              variant === 'success' && 'bg-success',
              variant === 'warning' && 'bg-warning',
              variant === 'danger' && 'bg-danger',
              variant === 'accent' && 'bg-accent',
              variant === 'primary' && 'bg-primary',
              variant === 'default' && 'bg-text-muted',
            )}
          />
        )}
        {children}
      </span>
    )
  }
);

Badge.displayName = 'Badge';