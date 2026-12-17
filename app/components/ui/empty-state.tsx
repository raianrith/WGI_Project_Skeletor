import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  explanation,
  action,
}: {
  icon: ReactNode;
  title: string;
  explanation?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ui-empty">
      <div className="ui-empty-icon" aria-hidden="true">{icon}</div>
      <strong>{title}</strong>
      {explanation ? <p>{explanation}</p> : null}
      {action}
    </div>
  );
}
