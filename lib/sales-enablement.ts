import { periodBuckets, type Bucket } from "./period-buckets";
import { stageLabel, stageOrder } from "./pipeline";
import { salesDeals, salesFrom, salesTo, type SalesPipeline } from "./sales-enablement-data";
import type { Grain, Span as PeriodSpan } from "./spans";

export { salesFrom, salesTo };
export type { SalesPipeline };

export type Span = { from: string; to: string };

export const pipelineOrder: SalesPipeline[] = ["oven", "parts", "onsite", "retrofit"];
export const pipelineName: Record<SalesPipeline, string> = { oven: "New ovens", parts: "Parts", onsite: "Onsite visits", retrofit: "Retrofits" };
const pipelineId: Record<SalesPipeline, string> = { oven: "default", parts: "758093326", onsite: "758300570", retrofit: "758300571" };

export const complexityOrder = ["1a", "1b", "3a", "3b", "4", "5", ""];
export const complexityName: Record<string, string> = { "1a": "Type 1A", "1b": "Type 1B", "3a": "Type 3A", "3b": "Type 3B", "4": "Type 4", "5": "Type 5", "": "Not set" };

const ovenQuoting = new Set(["qualifiedtobuy", "1250711101", "presentationscheduled", "decisionmakerboughtin", "contractsent"]);

type Row = (typeof salesDeals)[number];
const created = (row: Row) => row[0];
const pipeline = (row: Row) => row[1];
const stage = (row: Row) => row[2];
const status = (row: Row) => row[3];
const amount = (row: Row) => row[4];
const closed = (row: Row) => row[5];
const complexity = (row: Row) => row[6];
const flags = (row: Row) => row[7];
const sent = (row: Row) => (row[8] && row[8] >= row[0] && row[0] >= salesFrom ? row[8] : null);
const stageSince = (row: Row) => row[9];

export const fields = [
  { bit: 1, name: "Deal amount", scope: "all" },
  { bit: 64, name: "Contact attached", scope: "all" },
  { bit: 4, name: "Deal owner", scope: "all" },
  { bit: 8, name: "Notes or logged activity", scope: "all" },
  { bit: 16, name: "Next step", scope: "all" },
  { bit: 2, name: "Expected close date", scope: "open" },
  { bit: 32, name: "Reason won or lost", scope: "closed" },
] as const;

export type FieldStat = { name: string; scope: "all" | "open" | "closed"; filled: number; of: number };
export type PipelineSpeed = { id: SalesPipeline; opened: number; sent: number; days: number | null; withinWeek: number };
export type ComplexitySpeed = { id: string; sent: number; days: number | null; amount: number | null };
export type StageRow = { name: string; deals: number; value: number; days: number | null; order: number };
export type Outcome = { id: SalesPipeline; closed: number; won: number; lost: number; wonAmount: number };
export type SalesPoint = Omit<Bucket, "span"> & { opened: Record<SalesPipeline, number>; total: number; sent: number };

function clip(span: Span, start: string, end: string) {
  const from = span.from < start ? start : span.from;
  const to = span.to > end ? end : span.to;
  return from <= to ? { from, to } : null;
}

function within(date: string | null, span: Span | null) {
  return Boolean(date && span) && date! >= span!.from && date! <= span!.to;
}

function days(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const money = (rows: Row[]) => Math.round(rows.reduce((sum, row) => sum + amount(row), 0) * 100) / 100;

function quoting(span: Span | null) {
  const opened = span ? salesDeals.filter((row) => created(row) >= salesFrom && within(created(row), span)) : [];
  const out = span ? salesDeals.filter((row) => within(sent(row), span)) : [];
  const ovenOut = out.filter((row) => pipeline(row) === "oven");
  return {
    opened: opened.length,
    sent: out.length,
    ovenSent: ovenOut.length,
    ovenDays: median(ovenOut.map((row) => days(created(row), sent(row)!))),
    pipelines: pipelineOrder.map((id): PipelineSpeed => {
      const mine = out.filter((row) => pipeline(row) === id);
      const gaps = mine.map((row) => days(created(row), sent(row)!));
      return { id, opened: opened.filter((row) => pipeline(row) === id).length, sent: mine.length, days: median(gaps), withinWeek: gaps.filter((gap) => gap <= 7).length };
    }),
    complexity: complexityOrder
      .map((id): ComplexitySpeed => {
        const mine = ovenOut.filter((row) => complexity(row) === id);
        const priced = mine.filter((row) => amount(row) > 0);
        return { id, sent: mine.length, days: median(mine.map((row) => days(created(row), sent(row)!))), amount: priced.length ? money(priced) / priced.length : null };
      })
      .filter((row) => row.sent > 0),
  };
}

const openDeals = salesDeals.filter((row) => status(row) === "open");

const backlog = (() => {
  const ovenQuotes = openDeals.filter((row) => pipeline(row) === "oven" && ovenQuoting.has(stage(row)));
  const age = (row: Row) => (stageSince(row) ? days(stageSince(row)!, salesTo) : null);
  return {
    ovenQuotes: ovenQuotes.length,
    ovenQuotesOld: ovenQuotes.filter((row) => (age(row) ?? 0) >= 30).length,
  };
})();

function hygiene(span: Span | null): FieldStat[] {
  const rows = span ? salesDeals.filter((row) => created(row) >= salesFrom && within(created(row), span)) : [];
  return fields.map((field) => {
    const pool = field.scope === "open" ? rows.filter((row) => status(row) === "open") : field.scope === "closed" ? rows.filter((row) => status(row) !== "open") : rows;
    return { name: field.name, scope: field.scope, filled: pool.filter((row) => flags(row) & field.bit).length, of: pool.length };
  });
}

const movement = (() => {
  const age = (row: Row) => (stageSince(row) ? days(stageSince(row)!, salesTo) : null);
  const ovenStages = new Map<string, Row[]>();
  for (const row of openDeals) {
    if (pipeline(row) !== "oven") continue;
    ovenStages.set(stage(row), [...(ovenStages.get(stage(row)) ?? []), row]);
  }
  const stages: StageRow[] = [...ovenStages.entries()]
    .map(([id, rows]) => ({
      name: stageLabel(pipelineId.oven, id),
      deals: rows.length,
      value: money(rows),
      days: median(rows.map(age).filter((value): value is number => value != null)),
      order: stageOrder(pipelineId.oven, id),
    }))
    .sort((left, right) => left.order - right.order);
  return {
    open: openDeals.length,
    value: money(openDeals),
    unpriced: openDeals.filter((row) => !amount(row)).length,
    stuck: openDeals.filter((row) => (age(row) ?? 0) >= 90).length,
    withClose: openDeals.filter((row) => closed(row)).length,
    overdue: openDeals.filter((row) => closed(row) && closed(row)! < salesTo).length,
    byPipeline: pipelineOrder.map((id) => {
      const rows = openDeals.filter((row) => pipeline(row) === id);
      return { id, deals: rows.length, value: money(rows), stuck: rows.filter((row) => (age(row) ?? 0) >= 90).length };
    }),
    stages,
  };
})();

function outcomes(span: Span | null) {
  const rows = span ? salesDeals.filter((row) => status(row) !== "open" && within(closed(row), span)) : [];
  const won = rows.filter((row) => status(row) === "won");
  const ovenLost = rows.filter((row) => pipeline(row) === "oven" && status(row) === "lost" && created(row) >= salesFrom);
  return {
    closed: rows.length,
    won: won.length,
    lost: rows.length - won.length,
    wonAmount: money(won),
    ovenLostDays: median(ovenLost.map((row) => days(created(row), closed(row)!))),
    pipelines: pipelineOrder.map((id): Outcome => {
      const mine = rows.filter((row) => pipeline(row) === id);
      const wins = mine.filter((row) => status(row) === "won");
      return { id, closed: mine.length, won: wins.length, lost: mine.length - wins.length, wonAmount: money(wins) };
    }),
  };
}

const allOutcomes = outcomes({ from: salesFrom, to: salesTo });

export function salesView(current: Span, previous: Span) {
  const span = clip(current, salesFrom, salesTo);
  const previousSpan = previous.from >= salesFrom ? clip(previous, salesFrom, salesTo) : null;
  return {
    span,
    previousSpan,
    quoting: { now: quoting(span), then: previousSpan ? quoting(previousSpan) : null },
    backlog,
    hygiene: hygiene(span),
    allHygiene: hygiene({ from: salesFrom, to: salesTo }),
    movement,
    outcomes: { now: outcomes(span), then: previousSpan ? outcomes(previousSpan) : null, all: allOutcomes },
  };
}

export type SalesView = ReturnType<typeof salesView>;

const windowSize = 18;

export function salesSeries(grain: Grain, current: PeriodSpan): { grain: Exclude<Grain, "custom">; points: SalesPoint[]; trimmed: boolean } {
  const series = periodBuckets(grain, current, salesFrom, salesTo, "HubSpot");
  let buckets = series.buckets;
  let trimmed = false;
  if (buckets.length > windowSize) {
    const picks = buckets.map((bucket, index) => (bucket.selected ? index : -1)).filter((index) => index >= 0);
    const anchor = picks.length ? picks[picks.length - 1] : buckets.length - 1;
    const end = Math.min(buckets.length, Math.max(anchor + 1 + Math.floor(windowSize / 3), windowSize));
    buckets = buckets.slice(Math.max(0, end - windowSize), end);
    trimmed = true;
  }
  return {
    grain: series.grain,
    trimmed,
    points: buckets.map(({ span: _span, ...bucket }) => {
      const opened = { oven: 0, parts: 0, onsite: 0, retrofit: 0 };
      let total = 0;
      let out = 0;
      for (const row of salesDeals) {
        if (created(row) >= salesFrom && created(row) >= bucket.from && created(row) <= bucket.to) {
          opened[pipeline(row)] += 1;
          total += 1;
        }
        const when = sent(row);
        if (when && when >= bucket.from && when <= bucket.to) out += 1;
      }
      return { ...bucket, opened, total, sent: out };
    }),
  };
}
