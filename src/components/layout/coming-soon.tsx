import { type ReactNode } from 'react';
import { Hammer, type LucideIcon } from 'lucide-react';

/**
 * Honest "Coming Soon" state for features that are not yet available.
 * Used where the product plan defers functionality (e.g. leaderboards
 * until privacy, moderation, and anti-cheat protections exist).
 * Never fabricates player data.
 */
export function ComingSoon({
  icon: Icon = Hammer,
  title,
  description,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-4">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-surface-elevated border border-border mb-6">
        <Icon className="w-8 h-8 text-brand-cyan" aria-hidden="true" />
      </div>
      <h2 className="font-display text-2xl font-bold text-text-primary mb-2">{title}</h2>
      <p className="text-text-secondary max-w-md mx-auto mb-6">{description}</p>
      {children}
    </div>
  );
}