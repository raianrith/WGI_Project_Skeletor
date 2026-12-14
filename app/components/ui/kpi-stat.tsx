import type { ReactNode } from "react";
import { DeltaPill } from "./delta-pill";

export function KpiStat({
  label,
  value,
  delta,
  comparison,
  sparkline,
  size = "large",
}: {
  label: string;
  value: ReactNode;
  delta?: number | null;
  comparison?: string;
  sparkline?: ReactNode;
  size?: "large" | "small";
}) {
  return (
    <div className={`ui-kpi ${size}`}>
      <p>{label}</p>
      <div className="ui-kpi-row">
        <strong>{value}</strong>
        {sparkline}
      </div>
      {delta !== undefined ? <DeltaPill value={delta} /> : null}
      {comparison ? <span className="ui-kpi-compare">{comparison}</span> : null}
    </div>
  );
}
