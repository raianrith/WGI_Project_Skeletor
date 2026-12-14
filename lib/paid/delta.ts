export type DeltaSense = "higher" | "lower" | "neutral";

/** One place for whether a paid-page change is good, bad, or just a change. */
export const paidDeltaSense = {
  cost: "neutral",
  impressions: "higher",
  clicks: "higher",
  ctr: "higher",
  cpc: "lower",
  conversions: "higher",
  conversionRate: "higher",
  costPerConversion: "lower",
  contacts: "higher",
  contactsWithDeal: "higher",
  pipeline: "higher",
  won: "higher",
  costPerContactWithDeal: "lower",
} as const satisfies Record<string, DeltaSense>;

export function percentDelta(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null || !Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function deltaTone(value: number, sense: DeltaSense): "positive" | "negative" | "neutral" {
  if (sense === "neutral" || value === 0) return "neutral";
  const up = value > 0;
  if (sense === "higher") return up ? "positive" : "negative";
  return up ? "negative" : "positive";
}
