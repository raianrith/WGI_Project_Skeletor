import { deltaTone, type DeltaSense } from "@/lib/paid/delta";

export function DeltaPill({ value, label, sense = "higher" }: { value: number | null; label?: string; sense?: DeltaSense }) {
  if (value == null || !Number.isFinite(value)) {
    return <span className="ui-delta neutral">—</span>;
  }
  const tone = deltaTone(value, sense);
  const arrow = value > 0 ? "↑" : value < 0 ? "↓" : "";
  const text = `${arrow} ${Math.abs(value).toFixed(1)}%`.trim();
  return <span className={`ui-delta ${tone}`} aria-label={label ?? text}>{text}</span>;
}
