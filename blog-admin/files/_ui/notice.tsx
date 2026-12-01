import type { ReactNode } from 'react';
import { NOTICE } from './styles';

/**
 * A live region (`role="status"`) for what an action answered: saved, when it goes live, scheduled, a conflict, still
 * in use, not configured. It is always there, so a screen reader hears a notice when one appears; empty, it draws
 * nothing.
 */
export function Notice({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div role="status" className={className}>
      {children ? <div className={NOTICE}>{children}</div> : null}
    </div>
  );
}
