import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="vm-empty">
      <p className="vm-empty__title">{title}</p>
      {description && <p className="vm-empty__description">{description}</p>}
      {action && <div className="vm-empty__action">{action}</div>}
    </div>
  );
}
