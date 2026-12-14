import type { AttributionConfig } from "../config/attribution.ts";

export type AttributionBucket = "sourced" | "influenced" | "unknown" | "no_touch";

export type AttributionContact = { dates: Record<string, string | null> };

export type AttributionDeal = {
  amount: number;
  pipeline: string;
  closed: string;
  fields: Record<string, string | null>;
  contacts: AttributionContact[];
};

export type BucketTotal = { amount: number; count: number };

export type ClosedSummary = {
  sourced: BucketTotal;
  influenced: BucketTotal;
  unknown: BucketTotal;
  noTouch: BucketTotal;
  total: BucketTotal;
};

function tokens(value: string | null | undefined) {
  if (value == null) return [];
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

function same(left: string, right: string) {
  return left.toLowerCase() === right.toLowerCase();
}

function isUnknownToken(token: string, unknownValues: readonly (string | null)[]) {
  return unknownValues.some((value) => value != null && value !== "" && same(token, value));
}

function isMarketing(token: string, marketingValues: readonly string[]) {
  return marketingValues.some((value) => same(token, value));
}

function sourceKind(deal: AttributionDeal, config: AttributionConfig): "marketing" | "known" | "unknown" {
  const primary = tokens(deal.fields[config.sourced.field]);
  const primaryUnknown = !primary.length || primary.every((token) => isUnknownToken(token, config.sourced.unknownValues));
  if (!primaryUnknown) return primary.some((token) => isMarketing(token, config.sourced.marketingValues)) ? "marketing" : "known";
  for (const fallback of config.sourced.fallbackFields) {
    const next = tokens(deal.fields[fallback.field]);
    if (!next.length || next.every((token) => isUnknownToken(token, config.sourced.unknownValues))) continue;
    return next.some((token) => isMarketing(token, fallback.marketingValues)) ? "marketing" : "known";
  }
  return "unknown";
}

function influenced(deal: AttributionDeal, config: AttributionConfig) {
  if (!deal.closed) return false;
  return deal.contacts.some((contact) => config.influenced.contactDateFields.some((field) => {
    const value = contact.dates[field];
    return Boolean(value) && (value as string) < deal.closed;
  }));
}

export function pipelineAllowed(deal: AttributionDeal, config: AttributionConfig) {
  return config.closedWon.usePipelines === "all" || config.closedWon.usePipelines.includes(deal.pipeline);
}

export function classifyDeal(deal: AttributionDeal, config: AttributionConfig): AttributionBucket {
  const source = sourceKind(deal, config);
  if (source === "marketing") return "sourced";
  if (influenced(deal, config)) return "influenced";
  if (source === "unknown") return "unknown";
  return "no_touch";
}

function emptyTotal(): BucketTotal {
  return { amount: 0, count: 0 };
}

function add(total: BucketTotal, amount: number) {
  total.amount = Math.round((total.amount + amount) * 100) / 100;
  total.count += 1;
}

export function summarize(deals: AttributionDeal[], config: AttributionConfig): ClosedSummary {
  const summary: ClosedSummary = {
    sourced: emptyTotal(),
    influenced: emptyTotal(),
    unknown: emptyTotal(),
    noTouch: emptyTotal(),
    total: emptyTotal(),
  };
  for (const deal of deals) {
    if (!pipelineAllowed(deal, config)) continue;
    const bucket = classifyDeal(deal, config);
    const key = bucket === "no_touch" ? "noTouch" : bucket;
    add(summary[key], deal.amount);
    add(summary.total, deal.amount);
  }
  return summary;
}

export function sourceCoverage(summary: ClosedSummary) {
  if (!summary.total.amount) return null;
  return (summary.total.amount - summary.unknown.amount) / summary.total.amount;
}

export function coverageBand(coverage: number | null): "none" | "high" | "partial" | "low" {
  if (coverage == null) return "none";
  if (coverage >= 0.8) return "high";
  if (coverage >= 0.5) return "partial";
  return "low";
}

