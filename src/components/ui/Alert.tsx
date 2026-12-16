'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  title?: string;
  dismissible?: boolean;
  onDismiss?: () => void;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', title, dismissible = false, onDismiss, children, ...props }, ref) => {
    const variantStyles = {
      default: 'bg-surface-secondary border-border-light',
      success: 'bg-success/15 border-success/50',
      warning: 'bg-warning/15 border-warning/50',
      danger: 'bg-danger/10 border-danger/40',
      info: 'bg-primary/10 border-primary/40',
    };

    const iconMap = {
      default: <Info className="w-5 h-5 text-text-muted" />,
      success: <CheckCircle className="w-5 h-5 text-green-600" />,
      warning: <AlertTriangle className="w-5 h-5 text-orange-600" />,
      danger: <AlertCircle className="w-5 h-5 text-danger" />,
      info: <Info className="w-5 h-5 text-primary" />,
    };

    const textColor = {
      default: 'text-text-primary',
      success: 'text-green-700',
      warning: 'text-orange-700',
      danger: 'text-red-600',
      info: 'text-blue-700',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'relative flex items-start gap-3 p-4 rounded-xl border',
          variantStyles[variant],
          textColor[variant],
          className
        )}
        role="alert"
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5">{iconMap[variant]}</div>
        <div className="flex-1 min-w-0">
          {title && (
            <h4 className="font-semibold text-text-primary mb-1">{title}</h4>
          )}
          <div className="text-sm">{children}</div>
        </div>
        {dismissible && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 text-text-muted hover:text-text-primary transition-colors p-1"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    )
  }
);

Alert.displayName = 'Alert';