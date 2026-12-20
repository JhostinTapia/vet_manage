import type { ReactNode } from 'react';

export type StatusTagTone = 'success' | 'warning' | 'neutral' | 'danger' | 'info';

type StatusTagProps = {
  tone: StatusTagTone;
  children: ReactNode;
  showDot?: boolean;
};

export function StatusTag({ tone, children, showDot = true }: StatusTagProps) {
  return (
    <span className={`vm-tag vm-tag--${tone}`}>
      {showDot && <span className="vm-tag__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
