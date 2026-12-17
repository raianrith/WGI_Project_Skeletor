import deals from "./pipeline-deals.json";
import { fileBounds } from "./file-bounds";
import { monthName } from "./paid";

export { fileBounds };

export type DealStatus = "open" | "won" | "lost";

export type PipelineDeal = {
  id: string;
  name: string;
  pipeline: string;
  stage: string;
  amount: number;
  source: string;
  lead: string;
  created: string;
  closed: string;
  status: DealStatus;
  business: string;
  complexity: string;
  contacts: number;
  prior: boolean;
};

export const pipelineDeals = deals as PipelineDeal[];

if (typeof window === "undefined") {
  const closedWonByYear = new Map<string, { count: number; amount: number }>();
  for (const row of pipelineDeals) {
    if (row.status !== "won" || !row.closed) continue;
    const year = row.closed.slice(0, 4);
    const bucket = closedWonByYear.get(year) ?? { count: 0, amount: 0 };
    bucket.count += 1;
    bucket.amount = Math.round((bucket.amount + row.amount) * 100) / 100;
    closedWonByYear.set(year, bucket);
  }
  const closedWonLine = [...closedWonByYear.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([year, bucket]) => `${year}: ${bucket.count} deals, ${bucket.amount}`)
    .join("; ");
  console.log(`[pq closed-won] ${closedWonLine}`);
}

export const pipelineChoices = [
  { id: "all", label: "All Pipelines" },
  { id: "default", label: "Pipeline Report" },
  { id: "758093326", label: "Parts" },
  { id: "758300570", label: "Onsite Visits" },
  { id: "758300571", label: "Retrofits" },
] as const;

export type PipelineChoice = (typeof pipelineChoices)[number]["id"];

type StageMeta = { pipeline: string; id: string; label: string; order: number; probability: number };

const stageCatalog: StageMeta[] = [
  { pipeline: "default", id: "appointmentscheduled", label: "Long Term Prospects", order: 0, probability: 0.15 },
  { pipeline: "default", id: "qualifiedtobuy", label: "Needs Analysis", order: 1, probability: 0.15 },
  { pipeline: "default", id: "1250711101", label: "Less Urgent- Quote Generation", order: 2, probability: 0.15 },
  { pipeline: "default", id: "presentationscheduled", label: "Oven Type 1-3 Quote Generation", order: 3, probability: 0.15 },
  { pipeline: "default", id: "decisionmakerboughtin", label: "Oven Type 4-5 Quote Generation", order: 4, probability: 0.15 },
  { pipeline: "default", id: "contractsent", label: "Quote Review", order: 5, probability: 0.19 },
  { pipeline: "default", id: "1096543781", label: "Oven Type 1-3 Revision", order: 6, probability: 0.24 },
  { pipeline: "default", id: "1250711102", label: "Oven Type 4-5 Revision", order: 7, probability: 0.2 },
  { pipeline: "default", id: "1096543782", label: "Decision", order: 8, probability: 0.25 },
  { pipeline: "default", id: "1096543783", label: "Hot List", order: 9, probability: 0.5 },
  { pipeline: "default", id: "1096543784", label: "Promised", order: 10, probability: 0.76 },
  { pipeline: "default", id: "closedwon", label: "Closed Won", order: 11, probability: 1 },
  { pipeline: "default", id: "closedlost", label: "Closed Lost", order: 12, probability: 0 },
  { pipeline: "758093326", id: "1103284093", label: "Inquiry", order: 0, probability: 0.01 },
  { pipeline: "758093326", id: "1103284094", label: "Needs Analysis", order: 1, probability: 0.25 },
  { pipeline: "758093326", id: "1103284095", label: "Quote Generation", order: 2, probability: 0.5 },
  { pipeline: "758093326", id: "1103284096", label: "Need Quote Review", order: 3, probability: 0.6 },
  { pipeline: "758093326", id: "1103284097", label: "Decision", order: 4, probability: 0.75 },
  { pipeline: "758093326", id: "1103294512", label: "Spare Part Quotes (Waiting on Eng)", order: 5, probability: 0.95 },
  { pipeline: "758093326", id: "1103284098", label: "Closed Won", order: 6, probability: 1 },
  { pipeline: "758093326", id: "1103284099", label: "Closed Lost", order: 7, probability: 0 },
  { pipeline: "758300570", id: "1103542847", label: "Inquiry", order: 0, probability: 0.01 },
  { pipeline: "758300570", id: "1103542848", label: "Needs Analysis", order: 1, probability: 0.01 },
  { pipeline: "758300570", id: "1103542849", label: "Quote Generation", order: 2, probability: 0.01 },
  { pipeline: "758300570", id: "1103542850", label: "Reoccurring OEM - Quote Generation", order: 3, probability: 0.9 },
  { pipeline: "758300570", id: "1103542851", label: "Need Quote Review", order: 4, probability: 0.9 },
  { pipeline: "758300570", id: "1103542854", label: "Decision- Other", order: 5, probability: 0.5 },
  { pipeline: "758300570", id: "1103542855", label: "Decision-OEM", order: 6, probability: 0.9 },
  { pipeline: "758300570", id: "1103542856", label: "Decision-(Sold Ovens) Start-ups/Installs", order: 7, probability: 0.9 },
  { pipeline: "758300570", id: "1103542857", label: "Decision-(Pre-Sale) Start-ups/Installs", order: 8, probability: 0.9 },
  { pipeline: "758300570", id: "1103542852", label: "Closed Won", order: 9, probability: 1 },
  { pipeline: "758300570", id: "1103542853", label: "Closed Lost", order: 10, probability: 0 },
  { pipeline: "758300571", id: "1103542858", label: "Inquiry", order: 0, probability: 0.1 },
  { pipeline: "758300571", id: "1103542859", label: "Long Term Projects", order: 1, probability: 0.5 },
  { pipeline: "758300571", id: "1103542860", label: "Past Closed Needs Review", order: 2, probability: 0.9 },
  { pipeline: "758300571", id: "1103542861", label: "Needs Analysis", order: 3, probability: 0.1 },
  { pipeline: "758300571", id: "1103542862", label: "Complex- Quote Generation", order: 4, probability: 0.1 },
  { pipeline: "758300571", id: "1250313369", label: "Typical - Quote Generation", order: 5, probability: 0.2 },
  { pipeline: "758300571", id: "1103540888", label: "Need Quote Review", order: 6, probability: 0.9 },
  { pipeline: "758300571", id: "1103540889", label: "Decision", order: 7, probability: 0.5 },
  { pipeline: "758300571", id: "1103540890", label: "Promised", order: 8, probability: 0.9 },
  { pipeline: "758300571", id: "1103542863", label: "Closed Won", order: 9, probability: 1 },
  { pipeline: "758300571", id: "1103542864", label: "Closed Lost", order: 10, probability: 0 },
];

const stageByKey = new Map(stageCatalog.map((stage) => [`${stage.pipeline}:${stage.id}`, stage]));

export function pipelineLabel(id: string) {
  return pipelineChoices.find((item) => item.id === id)?.label ?? id;
}

export function stageLabel(pipeline: string, stage: string) {
  return stageByKey.get(`${pipeline}:${stage}`)?.label ?? "Stage Not In The Pipeline File";
}

export function stageOrder(pipeline: string, stage: string) {
  const pipelineOrder = pipelineChoices.findIndex((item) => item.id === pipeline);
  return (pipelineOrder < 0 ? 99 : pipelineOrder) * 100 + (stageByKey.get(`${pipeline}:${stage}`)?.order ?? 99);
}

function probability(pipeline: string, stage: string) {
  return stageByKey.get(`${pipeline}:${stage}`)?.probability ?? 0;
}

export type Period = "all" | number;
export type PipelineCompare = "month" | "quarter" | "half" | "year" | "same" | "custom";

export const pipelineCompareLabel: Record<PipelineCompare, string> = {
  month: "Last Month",
  quarter: "Last 3 Months",
  half: "Last 6 Months",
  year: "Last Year",
  same: "Same Period Last Year",
  custom: "Custom Dates",
};

const sourceLabels: Record<string, string> = {
  OFFLINE: "Offline",
  PAID_SEARCH: "Paid Search",
  DIRECT_TRAFFIC: "Direct",
  ORGANIC_SEARCH: "Organic Search",
  AI_REFERRALS: "AI Referrals",
  REFERRALS: "Referrals",
  "": "No Source",
};

export function sourceLabel(source: string) {
  return sourceLabels[source] ?? source;
}

const intakeLabels: Record<string, string> = {
  "Incoming email": "Incoming Email",
  "PQ website form": "PQ Website Form",
  "Incoming phone call": "Incoming Phone Call",
  "Service Visit": "Service Visit",
  Rep: "Rep",
  "Infratrol website form": "Infratrol Website Form",
};

export function intakeLabel(lead: string) {
  const first = lead.split(",")[0]?.trim() ?? "";
  if (!first) return "No Intake Source";
  return intakeLabels[first] ?? first;
}

export function businessLabel(value: string) {
  if (value === "Existing business") return "Existing";
  if (value === "New business") return "New";
  if (value === "Unsure") return "Unsure";
  return "Not Set";
}

export function complexityLabel(value: string) {
  return value || "Not Set";
}

export function pipelineMoney(value: number) {
  const cents = Math.round(value * 100);
  const digits = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
}

export function pipelineCount(value: number) {
  return value.toLocaleString("en-US");
}

export type Tally = {
  count: number;
  amount: number;
  open: number;
  openAmount: number;
  weighted: number;
  won: number;
  wonAmount: number;
  lost: number;
  lostAmount: number;
};

export function tally(rows: PipelineDeal[]): Tally {
  const totals = { count: rows.length, amount: 0, open: 0, openAmount: 0, weighted: 0, won: 0, wonAmount: 0, lost: 0, lostAmount: 0 };
  rows.forEach((row) => {
    totals.amount += row.amount;
    if (row.status === "open") {
      totals.open += 1;
      totals.openAmount += row.amount;
      totals.weighted += row.amount * probability(row.pipeline, row.stage);
    } else if (row.status === "won") {
      totals.won += 1;
      totals.wonAmount += row.amount;
    } else {
      totals.lost += 1;
      totals.lostAmount += row.amount;
    }
  });
  totals.amount = roundCents(totals.amount);
  totals.openAmount = roundCents(totals.openAmount);
  totals.weighted = roundCents(totals.weighted);
  totals.wonAmount = roundCents(totals.wonAmount);
  totals.lostAmount = roundCents(totals.lostAmount);
  return totals;
}

function roundCents(value: number) {
  return Math.round(value * 100) / 100;
}

type YearMonth = { year: number; month: number };

function monthIndex(key: YearMonth) {
  return key.year * 12 + (key.month - 1);
}

function shiftMonth(key: YearMonth, delta: number): YearMonth {
  const index = monthIndex(key) + delta;
  const year = Math.floor(index / 12);
  return { year, month: index - year * 12 + 1 };
}

function dealMonth(date: string): YearMonth | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) };
}

function inPipeline(row: PipelineDeal, pipeline: PipelineChoice) {
  return pipeline === "all" || row.pipeline === pipeline;
}

function matchesPeriod(date: string, year: Period, month: Period) {
  const key = dealMonth(date);
  if (!key) return false;
  if (year !== "all" && key.year !== year) return false;
  if (month !== "all" && key.month !== month) return false;
  return true;
}

export function pipelineYears() {
  return [...new Set(pipelineDeals.map((row) => dealMonth(row.created)?.year).filter((year): year is number => Boolean(year)))].sort();
}

export function pipelineMonths(year: Period) {
  const months = new Set<number>();
  pipelineDeals.forEach((row) => {
    const key = dealMonth(row.created);
    if (!key) return;
    if (year !== "all" && key.year !== year) return;
    months.add(key.month);
  });
  return [...months].sort((a, b) => a - b);
}

function periodKeys(year: Period, month: Period): YearMonth[] {
  const years = year === "all" ? pipelineYears() : [year];
  const months = month === "all" ? pipelineMonths(year) : [month];
  const keys: YearMonth[] = [];
  years.forEach((itemYear) => {
    months.forEach((itemMonth) => {
      if (pipelineDeals.some((row) => matchesPeriod(row.created, itemYear, itemMonth))) keys.push({ year: itemYear, month: itemMonth });
    });
  });
  return keys.sort((a, b) => monthIndex(a) - monthIndex(b));
}

function requestedMonths(current: YearMonth[], compare: PipelineCompare, from?: string, to?: string): YearMonth[] {
  if (!current.length) return [];
  const start = current[0];
  const end = current[current.length - 1];
  if (compare === "month") return [shiftMonth(start, -1)];
  if (compare === "quarter") return Array.from({ length: 3 }, (_, index) => shiftMonth(start, index - 3));
  if (compare === "half") return Array.from({ length: 6 }, (_, index) => shiftMonth(start, index - 6));
  if (compare === "year") return Array.from({ length: 12 }, (_, index) => ({ year: end.year - 1, month: index + 1 }));
  if (compare === "same") return current.map((key) => ({ year: key.year - 1, month: key.month }));
  const first = dealMonth(from || fileBounds.min);
  const last = dealMonth(to || fileBounds.max);
  if (!first || !last) return [];
  const keys: YearMonth[] = [];
  let cursor = monthIndex(first) <= monthIndex(last) ? first : last;
  const stop = monthIndex(first) <= monthIndex(last) ? last : first;
  while (monthIndex(cursor) <= monthIndex(stop) && keys.length < 36) {
    keys.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return keys;
}

function spanLabel(months: YearMonth[]) {
  if (!months.length) return "";
  const sorted = [...months].sort((a, b) => monthIndex(a) - monthIndex(b));
  if (sorted.length === 1) return `${monthName(sorted[0].month)} ${sorted[0].year}`;
  const contiguous = sorted.every((key, index) => index === 0 || monthIndex(key) === monthIndex(sorted[index - 1]) + 1);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (contiguous && first.year === last.year) return `${monthName(first.month).slice(0, 3)}–${monthName(last.month).slice(0, 3)} ${first.year}`;
  if (contiguous) return `${monthName(first.month).slice(0, 3)} ${first.year}–${monthName(last.month).slice(0, 3)} ${last.year}`;
  return sorted.map((key) => `${monthName(key.month).slice(0, 3)} ${key.year}`).join(", ");
}

function hasMonth(date: string, months: YearMonth[]) {
  const key = dealMonth(date);
  if (!key) return false;
  return months.some((item) => item.year === key.year && item.month === key.month);
}

function inCustom(date: string, from: string, to: string) {
  if (!date) return false;
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  return date >= start && date <= end;
}

export function scopeLabel(year: Period, month: Period) {
  if (year === "all" && month === "all") return "June 2025 Through November 2026";
  if (month === "all") return String(year);
  if (year === "all") return monthName(month);
  return `${monthName(month)} ${year}`;
}

export function pipelineView(year: Period, month: Period, pipeline: PipelineChoice, compare: PipelineCompare, from = fileBounds.min, to = fileBounds.max) {
  const currentKeys = periodKeys(year, month);
  const created = pipelineDeals.filter((row) => inPipeline(row, pipeline) && matchesPeriod(row.created, year, month));
  const closed = pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.status !== "open" && matchesPeriod(row.closed, year, month));
  const requested = compare === "custom" ? [] : requestedMonths(currentKeys, compare, from, to);
  const previousCreated = compare === "custom"
    ? pipelineDeals.filter((row) => inPipeline(row, pipeline) && inCustom(row.created, from, to))
    : pipelineDeals.filter((row) => inPipeline(row, pipeline) && hasMonth(row.created, requested));
  const previousClosed = compare === "custom"
    ? pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.status !== "open" && inCustom(row.closed, from, to))
    : pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.status !== "open" && hasMonth(row.closed, requested));
  const present = requested.filter((key) => pipelineDeals.some((row) => matchesPeriod(row.created, key.year, key.month) || (row.status !== "open" && matchesPeriod(row.closed, key.year, key.month))));
  const missing = requested.filter((key) => !present.some((item) => item.year === key.year && item.month === key.month));
  const compareLabel = compare === "custom" ? `${from} to ${to}` : spanLabel(requested);
  const compareNote = missing.length ? `${spanLabel(missing)} ${missing.length === 1 ? "is" : "are"} not in the file.` : "";
  return { created, closed, previousCreated, previousClosed, compareLabel, compareNote, currentKeys };
}

export type Slice = { label: string; value: number; amount: number; previous?: number };

export function countBy(rows: PipelineDeal[], previous: PipelineDeal[], labelOf: (row: PipelineDeal) => string): Slice[] {
  const bucket = new Map<string, Slice>();
  const take = (list: PipelineDeal[], field: "value" | "previous") => {
    list.forEach((row) => {
      const label = labelOf(row);
      const slice = bucket.get(label) ?? { label, value: 0, amount: 0, previous: 0 };
      slice[field] = (slice[field] ?? 0) + 1;
      if (field === "value") slice.amount += row.amount;
      bucket.set(label, slice);
    });
  };
  take(rows, "value");
  take(previous, "previous");
  return [...bucket.values()].map((slice) => ({ ...slice, amount: roundCents(slice.amount) })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export type StageSlice = {
  pipeline: string;
  stage: string;
  label: string;
  deals: number;
  amount: number;
  weighted: number;
  order: number;
};

export function stageSlices(rows: PipelineDeal[]): StageSlice[] {
  const bucket = new Map<string, StageSlice>();
  rows.forEach((row) => {
    const key = `${row.pipeline}:${row.stage}`;
    const slice = bucket.get(key) ?? {
      pipeline: row.pipeline,
      stage: row.stage,
      label: stageLabel(row.pipeline, row.stage),
      deals: 0,
      amount: 0,
      weighted: 0,
      order: stageOrder(row.pipeline, row.stage),
    };
    slice.deals += 1;
    slice.amount += row.amount;
    if (row.status === "open") slice.weighted += row.amount * probability(row.pipeline, row.stage);
    else if (row.status === "won") slice.weighted += row.amount;
    bucket.set(key, slice);
  });
  return [...bucket.values()]
    .map((slice) => ({ ...slice, amount: roundCents(slice.amount), weighted: roundCents(slice.weighted) }))
    .sort((a, b) => a.order - b.order);
}

export function createdMonths(year: Period, pipeline: PipelineChoice) {
  const keys = new Map<string, YearMonth>();
  pipelineDeals.forEach((row) => {
    if (!inPipeline(row, pipeline)) return;
    const key = dealMonth(row.created);
    if (!key || (year !== "all" && key.year !== year)) return;
    keys.set(`${key.year}-${key.month}`, key);
  });
  return [...keys.values()].sort((a, b) => monthIndex(a) - monthIndex(b));
}

export type MonthPoint = {
  year: number;
  month: number;
  label: string;
  created: number;
  createdAmount: number;
  won: number;
  wonAmount: number;
  lost: number;
  lostAmount: number;
};

export type HistoryMetric = "created" | "createdAmount" | "won" | "wonAmount" | "lost" | "lostAmount";

export function monthHistory(year: Period, pipeline: PipelineChoice): MonthPoint[] {
  const dated: YearMonth[] = [];
  pipelineDeals.forEach((row) => {
    const created = dealMonth(row.created);
    const closed = row.status === "open" ? null : dealMonth(row.closed);
    [created, closed].forEach((key) => {
      if (!key || (year !== "all" && key.year !== year)) return;
      dated.push(key);
    });
  });
  if (!dated.length) return [];
  const sorted = [...dated].sort((a, b) => monthIndex(a) - monthIndex(b));
  const keys: YearMonth[] = [];
  let cursor = sorted[0];
  const end = sorted[sorted.length - 1];
  while (monthIndex(cursor) <= monthIndex(end) && keys.length < 24) {
    keys.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return keys.map((key) => {
    const prefix = `${key.year}-${String(key.month).padStart(2, "0")}`;
    const createdRows = pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.created.startsWith(prefix));
    const wonRows = pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.status === "won" && row.closed.startsWith(prefix));
    const lostRows = pipelineDeals.filter((row) => inPipeline(row, pipeline) && row.status === "lost" && row.closed.startsWith(prefix));
    const sum = (rows: PipelineDeal[]) => roundCents(rows.reduce((total, row) => total + row.amount, 0));
    return {
      year: key.year,
      month: key.month,
      label: year === "all" ? `${monthName(key.month).slice(0, 3)} ${String(key.year).slice(2)}` : monthName(key.month).slice(0, 3),
      created: createdRows.length,
      createdAmount: sum(createdRows),
      won: wonRows.length,
      wonAmount: sum(wonRows),
      lost: lostRows.length,
      lostAmount: sum(lostRows),
    };
  });
}

export const contactStages = [
  { label: "Opportunity", contacts: 335, paid: 130, offline: 117, direct: 47, organic: 33, referrals: 4, ai: 4 },
  { label: "Sales Qualified Lead", contacts: 96, paid: 43, offline: 0, direct: 42, organic: 9, referrals: 2, ai: 0 },
  { label: "Customer", contacts: 10, paid: 0, offline: 9, direct: 1, organic: 0, referrals: 0, ai: 0 },
  { label: "Lead", contacts: 9, paid: 0, offline: 9, direct: 0, organic: 0, referrals: 0, ai: 0 },
];

export const companyStages = [
  { label: "Lead", companies: 1418 },
  { label: "Opportunity", companies: 803 },
  { label: "Customer", companies: 32 },
];

export type VisitRow = { source: string; visits: number; contacts: number; opportunities: number; qualified: number };

const octoberVisits: VisitRow[] = [
  { source: "Paid", visits: 1260, contacts: 48, opportunities: 37, qualified: 11 },
  { source: "Direct", visits: 506, contacts: 30, opportunities: 17, qualified: 13 },
  { source: "Organic", visits: 294, contacts: 16, opportunities: 11, qualified: 5 },
  { source: "Referrals", visits: 24, contacts: 3, opportunities: 3, qualified: 0 },
  { source: "AI Referrals", visits: 18, contacts: 1, opportunities: 1, qualified: 0 },
  { source: "Social", visits: 8, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Paid Social", visits: 1, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Other", visits: 1, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Offline", visits: 0, contacts: 2, opportunities: 2, qualified: 0 },
];

const novemberVisits: VisitRow[] = [
  { source: "Paid", visits: 1349, contacts: 44, opportunities: 30, qualified: 14 },
  { source: "Direct", visits: 482, contacts: 26, opportunities: 13, qualified: 13 },
  { source: "Organic", visits: 259, contacts: 10, opportunities: 7, qualified: 3 },
  { source: "AI Referrals", visits: 31, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Referrals", visits: 25, contacts: 1, opportunities: 0, qualified: 1 },
  { source: "Social", visits: 2, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Other", visits: 1, contacts: 0, opportunities: 0, qualified: 0 },
];

const decemberVisits: VisitRow[] = [
  { source: "Paid", visits: 173, contacts: 2, opportunities: 2, qualified: 0 },
  { source: "Direct", visits: 93, contacts: 14, opportunities: 3, qualified: 11 },
  { source: "Organic", visits: 62, contacts: 2, opportunities: 1, qualified: 1 },
  { source: "AI Referrals", visits: 9, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Referrals", visits: 2, contacts: 0, opportunities: 0, qualified: 0 },
  { source: "Social", visits: 1, contacts: 0, opportunities: 0, qualified: 0 },
];

function addVisits(rows: VisitRow[][]) {
  const bucket = new Map<string, VisitRow>();
  rows.flat().forEach((row) => {
    const current = bucket.get(row.source) ?? { source: row.source, visits: 0, contacts: 0, opportunities: 0, qualified: 0 };
    current.visits += row.visits;
    current.contacts += row.contacts;
    current.opportunities += row.opportunities;
    current.qualified += row.qualified;
    bucket.set(row.source, current);
  });
  return [...bucket.values()].sort((a, b) => b.visits - a.visits || b.contacts - a.contacts);
}

export function visitRows(year: Period, month: Period): { rows: VisitRow[]; note: string } | null {
  const wantsOctober = (year === "all" || year === 2026) && (month === "all" || month === 10);
  const wantsNovember = (year === "all" || year === 2026) && (month === "all" || month === 11);
  const wantsDecember = (year === "all" || year === 2026) && (month === "all" || month === 12);
  if (!wantsOctober && !wantsNovember && !wantsDecember) return null;
  const parts = [
    wantsOctober ? octoberVisits : [],
    wantsNovember ? novemberVisits : [],
    wantsDecember ? decemberVisits : [],
  ];
  const windows = [
    wantsOctober ? "October 3 through October 31" : "",
    wantsNovember ? "November 1 through November 30" : "",
    wantsDecember ? "December 1 through December 6" : "",
  ].filter(Boolean);
  const window = windows.length === 3 ? "October 3 through December 6, 2026" : `${windows.join(" and ")}, 2026`;
  return {
    rows: addVisits(parts),
    note: `HubSpot analytics visits for ${window}. These are visits, not Google Analytics 4 sessions. November contacts in this report add up to 81, and December contacts add up to 18. The report has no marketing-qualified-lead column and no customer column.`,
  };
}
