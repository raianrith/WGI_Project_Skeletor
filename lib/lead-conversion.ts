import { leadContacts, leadDeals, leadsFrom, leadsTo, type LeadForm, type LeadSource } from "./lead-conversion-data";
import { periodBuckets, type Bucket } from "./period-buckets";
import type { Grain, Span as PeriodSpan } from "./spans";

export { leadsFrom, leadsTo };
export type { LeadForm, LeadSource };

export const dealsTo = "2026-12-14";

export type Span = { from: string; to: string };

export const formOrder: LeadForm[] = ["quote", "contact", "service", "guide", "assessment", "sales", "none"];
export const formName: Record<LeadForm, string> = {
  quote: "Quote request",
  contact: "Contact form",
  service: "Service and repair form",
  guide: "Purchasing guide download",
  assessment: "Retrofit assessment",
  sales: "Added by sales",
  none: "No form on record",
};

export const sourceName: Record<LeadSource, string> = {
  paid: "Paid search",
  organic: "Organic search",
  direct: "Direct",
  referral: "Referral sites",
  ai: "AI assistants",
  sales: "Added by sales",
  other: "Other campaigns",
  social: "Social media",
};

export type Tally = { contacts: number; opportunities: number; quotes: number };
export type FormStat = { form: LeadForm; contacts: number; opportunities: number; days: number | null };
export type SourceStat = { source: LeadSource; contacts: number; quotes: number; opportunities: number };
export type WaitBand = { label: string; contacts: number; quotes: number };
export type LeadDeal = { name: string; created: string; amount: number; status: "open" | "won" | "lost"; form: LeadForm };
export type LeadPoint = Omit<Bucket, "span"> & { forms: Record<LeadForm, number>; total: number; opportunities: number };

type Row = (typeof leadContacts)[number];

const created = (row: Row) => row[0];
const form = (row: Row) => row[2];
const sqlHours = (row: Row) => row[3];
const opportunityOn = (row: Row) => row[4];
const ownerHours = (row: Row) => row[6];
const cameBack = (row: Row) => row[7];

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

const isQuote = (row: Row) => form(row) === "quote";
const isForm = (row: Row) => form(row) !== "sales" && form(row) !== "none";

function cohort(span: Span | null) {
  return span ? leadContacts.filter((row) => within(created(row), span)) : [];
}

function capture(rows: Row[]) {
  const count = (pick: (row: Row) => boolean) => rows.filter(pick).length;
  return {
    contacts: rows.length,
    forms: count(isForm),
    quotes: count(isQuote),
    asks: count((row) => form(row) === "contact" || form(row) === "service"),
    early: count((row) => form(row) === "guide" || form(row) === "assessment"),
  };
}

function handoff(rows: Row[]) {
  const owned = rows.filter((row) => ownerHours(row) != null);
  const qualified = rows.filter((row) => sqlHours(row) != null);
  const reached = rows.filter((row) => opportunityOn(row));
  return {
    contacts: rows.length,
    owned: owned.length,
    ownedFast: owned.filter((row) => ownerHours(row)! < 1).length,
    ownerMinutes: median(owned.map((row) => ownerHours(row)! * 60)),
    qualified: qualified.length,
    qualifiedFast: qualified.filter((row) => sqlHours(row)! < 1).length,
    opportunities: reached.length,
    daysToOpportunity: median(reached.map((row) => Math.max(0, days(created(row), opportunityOn(row)!)))),
  };
}

function formStats(rows: Row[]): FormStat[] {
  return formOrder
    .map((id) => {
      const mine = rows.filter((row) => form(row) === id);
      const reached = mine.filter((row) => opportunityOn(row));
      return {
        form: id,
        contacts: mine.length,
        opportunities: reached.length,
        days: median(reached.map((row) => Math.max(0, days(created(row), opportunityOn(row)!)))),
      };
    })
    .filter((row) => row.contacts > 0);
}

function sourceStats(rows: Row[]): SourceStat[] {
  const map = new Map<LeadSource, SourceStat>();
  for (const row of rows) {
    const stat = map.get(row[1]) ?? { source: row[1], contacts: 0, quotes: 0, opportunities: 0 };
    stat.contacts += 1;
    if (isQuote(row)) stat.quotes += 1;
    if (opportunityOn(row)) stat.opportunities += 1;
    map.set(row[1], stat);
  }
  return [...map.values()].sort((left, right) => right.contacts - left.contacts);
}

const dealsByContact = new Map<number, number>();
leadDeals.forEach(([, , , contact]) => dealsByContact.set(contact, (dealsByContact.get(contact) ?? 0) + 1));

function waiting(span: Span | null) {
  const rows = leadContacts
    .map((row, index) => ({ row, index }))
    .filter(({ row, index }) => within(created(row), span) && !opportunityOn(row) && !dealsByContact.has(index) && form(row) !== "sales");
  const bands: { label: string; low: number; high: number }[] = [
    { label: "Under 30 days", low: 0, high: 29 },
    { label: "30 to 89 days", low: 30, high: 89 },
    { label: "90 to 179 days", low: 90, high: 179 },
    { label: "180 days or more", low: 180, high: Infinity },
  ];
  const age = (row: Row) => days(created(row), leadsTo);
  return {
    count: rows.length,
    quotes: rows.filter(({ row }) => isQuote(row)).length,
    bands: bands.map((band): WaitBand => {
      const mine = rows.filter(({ row }) => age(row) >= band.low && age(row) <= band.high);
      return { label: band.label, contacts: mine.length, quotes: mine.filter(({ row }) => isQuote(row)).length };
    }),
  };
}

function warm(span: Span | null) {
  const returned = span ? leadContacts.filter((row) => within(cameBack(row), span)) : [];
  const late = span ? leadContacts.filter((row) => within(opportunityOn(row), span) && days(created(row), opportunityOn(row)!) >= 30) : [];
  const reached = span ? leadContacts.filter((row) => within(opportunityOn(row), span)) : [];
  return {
    returned: returned.length,
    late: late.length,
    reached: reached.length,
  };
}

const dealMoney = (rows: (typeof leadDeals)[number][]) => Math.round(rows.reduce((sum, row) => sum + row[1], 0) * 100) / 100;

function revenue(span: Span | null) {
  const rows = span ? leadDeals.filter(([made]) => within(made, span)) : [];
  const open = rows.filter((row) => row[2] === "open");
  const won = rows.filter((row) => row[2] === "won");
  return {
    created: rows.length,
    amount: dealMoney(rows),
    unpriced: rows.filter((row) => !row[1]).length,
    open: open.length,
    openAmount: dealMoney(open),
    lost: rows.filter((row) => row[2] === "lost").length,
    won: won.length,
    wonAmount: dealMoney(won),
    list: [...rows]
      .sort((left, right) => right[1] - left[1] || right[0].localeCompare(left[0]))
      .slice(0, 10)
      .map(([made, amount, status, contact, , name]): LeadDeal => ({ name, created: made, amount, status, form: form(leadContacts[contact]) })),
  };
}

const allTimeDeals = {
  total: leadDeals.length,
  won: leadDeals.filter((row) => row[2] === "won").length,
  closed: leadDeals.filter((row) => row[2] !== "open").length,
};

export function leadView(current: Span, previous: Span) {
  const span = clip(current, leadsFrom, leadsTo);
  const comparable = previous.from >= leadsFrom;
  const previousSpan = comparable ? clip(previous, leadsFrom, leadsTo) : null;
  const rows = cohort(span);
  const before = cohort(previousSpan);
  const dealSpan = clip(current, leadsFrom, dealsTo);
  const previousDealSpan = comparable ? clip(previous, leadsFrom, dealsTo) : null;
  return {
    span,
    previousSpan,
    capture: { now: capture(rows), then: previousSpan ? capture(before) : null },
    forms: formStats(rows),
    sources: sourceStats(rows),
    handoff: { now: handoff(rows), then: previousSpan ? handoff(before) : null },
    waiting: waiting(span),
    allWaiting: waiting({ from: leadsFrom, to: leadsTo }),
    warm: { now: warm(span), then: previousSpan ? warm(previousSpan) : null },
    revenue: { span: dealSpan, now: revenue(dealSpan), then: previousDealSpan ? revenue(previousDealSpan) : null, allTime: allTimeDeals },
  };
}

export type LeadView = ReturnType<typeof leadView>;

const windowSize = 18;

export function leadSeries(grain: Grain, current: PeriodSpan): { grain: Exclude<Grain, "custom">; points: LeadPoint[]; trimmed: boolean } {
  const series = periodBuckets(grain, current, leadsFrom, leadsTo, "HubSpot");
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
      const forms = Object.fromEntries(formOrder.map((id) => [id, 0])) as Record<LeadForm, number>;
      let opportunities = 0;
      let total = 0;
      for (const row of leadContacts) {
        if (created(row) < bucket.from || created(row) > bucket.to) continue;
        forms[form(row)] += 1;
        total += 1;
        if (opportunityOn(row)) opportunities += 1;
      }
      return { ...bucket, forms, total, opportunities };
    }),
  };
}
