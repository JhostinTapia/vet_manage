import type { ReactNode } from 'react';

type PageHeaderProps = {
  breadcrumb?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ breadcrumb, title, description, actions }: PageHeaderProps) {
  return (
    <header className="vm-page-header">
      <div className="vm-page-header__content">
        {breadcrumb && <div className="vm-page-header__breadcrumb">{breadcrumb}</div>}
        <h1 className="vm-page-header__title">{title}</h1>
        {description && <p className="vm-page-header__description">{description}</p>}
      </div>
      {actions && <div className="vm-page-header__actions">{actions}</div>}
    </header>
  );
}
