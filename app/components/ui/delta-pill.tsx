export function DeltaPill({ value, label }: { value: number | null; label?: string }) {
  if (value == null || !Number.isFinite(value)) {
    return <span className="ui-delta neutral">—</span>;
  }
  const tone = value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
  const arrow = value > 0 ? "↑" : value < 0 ? "↓" : "";
  const text = `${arrow} ${Math.abs(value).toFixed(1)}%`.trim();
  return <span className={`ui-delta ${tone}`} aria-label={label ?? text}>{text}</span>;
}
