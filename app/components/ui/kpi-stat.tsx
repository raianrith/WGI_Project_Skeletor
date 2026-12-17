import type { ReactNode } from "react";
import type { DeltaSense } from "@/lib/paid/delta";
import { DeltaPill } from "./delta-pill";

export function KpiStat({
  label,
  value,
  delta,
  comparison,
  sparkline,
  size = "large",
  sense = "higher",
}: {
  label: string;
  value: ReactNode;
  delta?: number | null;
  comparison?: string;
  sparkline?: ReactNode;
  size?: "large" | "small";
  sense?: DeltaSense;
}) {
  return (
    <div className={`ui-kpi ${size}`}>
      <p>{label}</p>
      <div className="ui-kpi-row">
        <strong>{value}</strong>
        {sparkline}
      </div>
      {delta != null ? <DeltaPill value={delta} sense={sense} /> : null}
      {comparison ? <span className="ui-kpi-compare">{comparison}</span> : null}
    </div>
  );
}
