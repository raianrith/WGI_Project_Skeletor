import { pipelineDeals } from "./pipeline";
import { periodBuckets, shortDate } from "./period-buckets";
import type { Grain, Span as PeriodSpan } from "./spans";
import {
  bingDays,
  bingFrom,
  bingTo,
  ga4From,
  ga4To,
  newDomainFrom,
  pageDays,
  queryDays,
  searchDays,
  searchFrom,
  searchTo,
  sessionDays,
} from "./search-visibility-data";

export { bingFrom, bingTo, ga4From, ga4To, newDomainFrom, searchFrom, searchTo };

const brand = /precision\s*quincy|precisionquincy|pqovens|pq\s+ovens?|quincy\s+lab/i;

export function isBrandQuery(query: string) {
  return brand.test(query);
}

export type Span = { from: string; to: string };

export type QueryStat = { query: string; clicks: number; impressions: number; position: number };

export type PageStat = { path: string; clicks: number; impressions: number; previousClicks: number };

export type ReachPoint = {
  id: string;
  label: string;
  title: string;
  from: string;
  to: string;
  partial: boolean;
  oldImpressions: number;
  newImpressions: number;
  clicks: number;
  selected: boolean;
  move: boolean;
};

type Totals = {
  clicks: number;
  impressions: number;
  nonbrandClicks: number;
  nonbrandImpressions: number;
  namedImpressions: number;
  top3Impressions: number;
  positionWeight: number;
};

export type SearchView = {
  search: Span | null;
  previousSearch: Span | null;
  now: Totals & { position: number | null; top3Share: number | null };
  then: Totals & { position: number | null; top3Share: number | null };
  striking: QueryStat[];
  strikingCount: number;
  previousStrikingCount: number;
  queries: QueryStat[];
  clickedCount: number;
  previousClickedCount: number;
  pages: PageStat[];
  bing: { span: Span | null; clicks: number; impressions: number; previousClicks: number | null; previousImpressions: number | null };
  visits: { span: Span | null; organic: number; ai: number; previousOrganic: number; previousAi: number; engines: { name: string; sessions: number }[] };
  deals: { created: number; previousCreated: number; amount: number; previousAmount: number; unpriced: number; open: number; organicTotal: number; organicWon: number; organicSince: string };
};

export function clip(span: Span, start: string, end: string) {
  const from = span.from < start ? start : span.from;
  const to = span.to > end ? end : span.to;
  return from <= to ? { from, to } : null;
}

export function within(date: string, span: Span | null) {
  return Boolean(span) && date >= span!.from && date <= span!.to;
}

function totals(span: Span | null) {
  const sum: Totals = { clicks: 0, impressions: 0, nonbrandClicks: 0, nonbrandImpressions: 0, namedImpressions: 0, top3Impressions: 0, positionWeight: 0 };
  for (const [date, oldClicks, oldImpressions, newClicks, newImpressions, , nonbrandClicks, brandImpressions, nonbrandImpressions, top3, weight] of searchDays) {
    if (!within(date, span)) continue;
    sum.clicks += oldClicks + newClicks;
    sum.impressions += oldImpressions + newImpressions;
    sum.nonbrandClicks += nonbrandClicks;
    sum.nonbrandImpressions += nonbrandImpressions;
    sum.namedImpressions += brandImpressions + nonbrandImpressions;
    sum.top3Impressions += top3;
    sum.positionWeight += weight;
  }
  return {
    ...sum,
    position: sum.nonbrandImpressions ? sum.positionWeight / sum.nonbrandImpressions : null,
    top3Share: sum.namedImpressions ? sum.top3Impressions / sum.namedImpressions : null,
  };
}

function queryStats(span: Span | null) {
  const map = new Map<string, { clicks: number; impressions: number; weight: number }>();
  if (!span) return [];
  for (const [date, query, clicks, impressions, position] of queryDays) {
    if (!within(date, span) || isBrandQuery(query)) continue;
    const row = map.get(query) ?? { clicks: 0, impressions: 0, weight: 0 };
    row.clicks += clicks;
    row.impressions += impressions;
    row.weight += position * impressions;
    map.set(query, row);
  }
  return [...map.entries()].map(([query, row]) => ({
    query,
    clicks: row.clicks,
    impressions: row.impressions,
    position: row.impressions ? row.weight / row.impressions : 0,
  }));
}

function isStriking(row: QueryStat) {
  return row.impressions >= 10 && row.position >= 4 && row.position <= 15;
}

function pageStats(span: Span | null, previous: Span | null) {
  const map = new Map<string, PageStat>();
  for (const [date, path, clicks, impressions] of pageDays) {
    const current = within(date, span);
    const prior = within(date, previous);
    if (!current && !prior) continue;
    const row = map.get(path) ?? { path, clicks: 0, impressions: 0, previousClicks: 0 };
    if (current) {
      row.clicks += clicks;
      row.impressions += impressions;
    }
    if (prior) row.previousClicks += clicks;
    map.set(path, row);
  }
  return [...map.values()]
    .filter((row) => row.clicks > 0)
    .sort((left, right) => right.clicks - left.clicks || right.impressions - left.impressions || left.path.localeCompare(right.path))
    .slice(0, 10);
}

export function reachSeries(grain: Grain, current: PeriodSpan): { grain: Exclude<Grain, "custom">; points: ReachPoint[] } {
  const series = periodBuckets(grain, current, searchFrom, searchTo, "Search Console");
  return { grain: series.grain, points: series.buckets.map(({ span, ...bucket }) => {
    const { from, to } = bucket;
    const point: ReachPoint = {
      ...bucket,
      oldImpressions: 0,
      newImpressions: 0,
      clicks: 0,
      move: span.from <= newDomainFrom && span.to >= newDomainFrom,
    };
    for (const [date, oldClicks, oldImpressions, newClicks, newImpressions] of searchDays) {
      if (date < from || date > to) continue;
      point.oldImpressions += oldImpressions;
      point.newImpressions += newImpressions;
      point.clicks += oldClicks + newClicks;
    }
    return point;
  }) };
}

export function weeklyAroundMove() {
  let before = 0;
  let beforeDays = 0;
  let after = 0;
  let afterDays = 0;
  for (const [date, , oldImpressions, , newImpressions] of searchDays) {
    if (date < newDomainFrom) {
      before += oldImpressions + newImpressions;
      beforeDays += 1;
    } else {
      after += oldImpressions + newImpressions;
      afterDays += 1;
    }
  }
  return {
    before: beforeDays ? Math.round((before / beforeDays) * 7) : null,
    after: afterDays ? Math.round((after / afterDays) * 7) : null,
  };
}

function bing(span: Span, previous: Span) {
  const now = clip(span, bingFrom, bingTo);
  const then = clip(previous, bingFrom, bingTo);
  let clicks = 0;
  let impressions = 0;
  let previousClicks = 0;
  let previousImpressions = 0;
  for (const [date, dayClicks, dayImpressions] of bingDays) {
    if (within(date, now)) {
      clicks += dayClicks;
      impressions += dayImpressions;
    }
    if (within(date, then)) {
      previousClicks += dayClicks;
      previousImpressions += dayImpressions;
    }
  }
  return { span: now, clicks, impressions, previousClicks: then ? previousClicks : null, previousImpressions: then ? previousImpressions : null };
}

function visits(span: Span, previous: Span) {
  const now = clip(span, ga4From, ga4To);
  const then = clip(previous, ga4From, ga4To);
  const sum = { organic: 0, ai: 0, previousOrganic: 0, previousAi: 0, chatgpt: 0, gemini: 0, perplexity: 0, claude: 0 };
  for (const [date, organic, ai, chatgpt, gemini, perplexity, claude] of sessionDays) {
    if (within(date, now)) {
      sum.organic += organic;
      sum.ai += ai;
      sum.chatgpt += chatgpt;
      sum.gemini += gemini;
      sum.perplexity += perplexity;
      sum.claude += claude;
    }
    if (within(date, then)) {
      sum.previousOrganic += organic;
      sum.previousAi += ai;
    }
  }
  return {
    span: now,
    organic: sum.organic,
    ai: sum.ai,
    previousOrganic: sum.previousOrganic,
    previousAi: sum.previousAi,
    engines: [
      { name: "ChatGPT", sessions: sum.chatgpt },
      { name: "Gemini", sessions: sum.gemini },
      { name: "Perplexity", sessions: sum.perplexity },
      { name: "Claude", sessions: sum.claude },
    ].filter((row) => row.sessions > 0),
  };
}

const organicDeals = pipelineDeals.filter((deal) => deal.source === "ORGANIC_SEARCH");
const organicSince = organicDeals.reduce((first, deal) => (deal.created && deal.created < first ? deal.created : first), "9999-12-31");

function deals(span: Span, previous: Span) {
  const created = organicDeals.filter((deal) => deal.created >= span.from && deal.created <= span.to);
  const before = organicDeals.filter((deal) => deal.created >= previous.from && deal.created <= previous.to);
  const add = (rows: typeof organicDeals) => Math.round(rows.reduce((sum, deal) => sum + deal.amount, 0) * 100) / 100;
  return {
    created: created.length,
    previousCreated: before.length,
    amount: add(created),
    previousAmount: add(before),
    unpriced: created.filter((deal) => !deal.amount).length,
    open: created.filter((deal) => deal.status === "open").length,
    organicTotal: organicDeals.length,
    organicWon: organicDeals.filter((deal) => deal.status === "won").length,
    organicSince,
  };
}

export function searchView(current: Span, previous: Span): SearchView {
  const search = clip(current, searchFrom, searchTo);
  const previousSearch = clip(previous, searchFrom, searchTo);
  const rows = queryStats(search);
  const previousRows = queryStats(previousSearch);
  const striking = rows.filter(isStriking).sort((left, right) => right.impressions - left.impressions || left.position - right.position);
  return {
    search,
    previousSearch,
    now: totals(search),
    then: totals(previousSearch),
    striking: striking.slice(0, 12),
    strikingCount: striking.length,
    previousStrikingCount: previousRows.filter(isStriking).length,
    queries: rows.filter((row) => row.clicks > 0).sort((left, right) => right.clicks - left.clicks || right.impressions - left.impressions).slice(0, 8),
    clickedCount: rows.filter((row) => row.clicks > 0).length,
    previousClickedCount: previousRows.filter((row) => row.clicks > 0).length,
    pages: pageStats(search, previousSearch),
    bing: bing(current, previous),
    visits: visits(current, previous),
    deals: deals(current, previous),
  };
}

export function percentChange(current: number | null, previous: number | null) {
  if (current == null || previous == null || !previous) return null;
  return ((current - previous) / previous) * 100;
}

export function formatShare(value: number) {
  const points = value * 100;
  const digits = points >= 10 || Math.round(points * 10) % 10 === 0 ? 0 : 1;
  return `${points.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

export function formatPosition(value: number) {
  return value.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export { periodBuckets, shortDate };
export type { Bucket } from "./period-buckets";
