'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  loading?: boolean;
  fullWidth?: boolean;
}

/**
 * TEYO BIBLE QUEST — Primary button component.
 *
 * Variants:
 * - primary:   TEYO Blue fill, white text (default actions)
 * - secondary: Surface Elevated fill, primary text, border
 * - success:   Brand Green fill, Deep Navy text (correct/confirm actions)
 * - warning:   Brand Orange fill, Deep Navy text (retry/bonus actions)
 * - danger:    Brand Red fill, white text (destructive actions)
 * - outline:   Transparent with border
 * - ghost:     Text-only, subtle hover
 *
 * Sizes map to touch-friendly heights: sm 36px, md 44px, lg 52px, xl 56px.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, fullWidth = false, disabled, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-bold rounded-xl transition-[background-color,border-color,transform,box-shadow] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary-hover motion-reduce:transition-none motion-reduce:transform-none disabled:opacity-50 disabled:cursor-not-allowed select-none';

    const variantStyles = {
      primary: 'bg-primary text-primary-foreground border border-[#bd8b13] shadow-[0_3px_0_#bd8b13] hover:bg-primary-hover active:shadow-none',
      secondary: 'bg-surface text-text-primary border border-border hover:bg-surface-secondary active:bg-background-tertiary',
      outline: 'bg-transparent border-2 border-deep-navy/20 text-text-primary hover:bg-surface hover:border-deep-navy/40',
      ghost: 'bg-transparent text-text-secondary hover:bg-surface-secondary hover:text-text-primary',
      danger: 'bg-danger text-white hover:bg-red-400 active:bg-red-600',
      success: 'bg-success text-text-primary hover:bg-green-400 active:bg-green-600',
      warning: 'bg-warning text-text-primary hover:bg-orange-400 active:bg-orange-600',
    };

    const sizeStyles = {
      sm: 'h-11 px-3.5 text-sm gap-1.5',
      md: 'h-11 px-5 text-base gap-2',
      lg: 'h-[52px] px-6 text-lg gap-2',
      xl: 'h-14 px-8 text-xl gap-3',
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && 'w-full',
          className
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
