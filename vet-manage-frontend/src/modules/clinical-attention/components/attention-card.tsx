import type { ReactNode } from 'react';

type Tone = 'blue' | 'violet' | 'amber' | 'mint';

type Props = {
  id?: string;
  icon: ReactNode;
  tone?: Tone;
  title: string;
  count?: number;
  headerRight?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AttentionCard({
  id,
  icon,
  tone = 'blue',
  title,
  count,
  headerRight,
  children,
  footer,
}: Props) {
  return (
    <section className="ca-card" aria-labelledby={id}>
      <header className="ca-card__header">
        <div className="ca-card__title-wrap">
          <span className={`ca-card__icon ca-card__icon--${tone}`} aria-hidden="true">
            {icon}
          </span>
          <h2 id={id}>{title}</h2>
          {typeof count === 'number' ? <span className="ca-card__count vm-table__num">{count}</span> : null}
        </div>
        {headerRight ? <div className="ca-card__header-right">{headerRight}</div> : null}
      </header>

      <div className="ca-card__body">{children}</div>

      {footer ? <footer className="ca-card__footer">{footer}</footer> : null}
    </section>
  );
}
