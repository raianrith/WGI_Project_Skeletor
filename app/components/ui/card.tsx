import type { ReactNode } from "react";

export function Card({
  title,
  actions,
  footer,
  children,
  label,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section className="ui-card" aria-label={label}>
      {title || actions ? (
        <header className="ui-card-head">
          <div className="ui-card-title">{title}</div>
          {actions ? <div className="ui-card-actions">{actions}</div> : null}
        </header>
      ) : null}
      <div className="ui-card-body">{children}</div>
      {footer ? <footer className="ui-card-foot">{footer}</footer> : null}
    </section>
  );
}
