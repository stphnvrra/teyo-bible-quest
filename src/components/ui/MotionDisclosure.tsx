import type { ReactNode } from 'react';

export function MotionDisclosure({ open, id, className = '', children }: {
  open: boolean; id: string; className?: string; children: ReactNode;
}) {
  return <div id={id} className={`motion-disclosure ${className}`} data-open={open} aria-hidden={!open} inert={!open}>
    <div className="motion-disclosure-clip">{children}</div>
  </div>;
}
