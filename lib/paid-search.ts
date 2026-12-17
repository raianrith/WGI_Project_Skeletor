import { organicDays } from "./ai-visibility-data";
import {
  adDays,
  adsFrom,
  campaignNames,
  campaignRebuild,
  googleTo,
  microsoftFrom,
  microsoftTo,
  paidContacts,
  paidContactsTo,
  paidVisitDays,
  paidVisitsFrom,
  paidVisitsTo,
} from "./paid-search-data";
import type { PaidPlatformId } from "./paid";
import { periodBuckets, type Bucket } from "./period-buckets";
import { pipelineDeals } from "./pipeline";
import type { Grain, Span as PeriodSpan } from "./spans";

export { adsFrom, campaignRebuild, googleTo, microsoftFrom, microsoftTo, paidContactsTo, paidVisitsFrom, paidVisitsTo };

export type AdPlatform = "google" | "microsoft";
export type Span = { from: string; to: string };
export type AdTotals = { cost: number; impressions: number; clicks: number; conversions: number };
export type Engagement = { sessions: number; engaged: number; seconds: number };

export const adPlatforms: AdPlatform[] = ["google", "microsoft"];
export const adPlatformName: Record<AdPlatform, string> = { google: "Google Ads", microsoft: "Microsoft Advertising" };

const platformTo: Record<AdPlatform, string> = { google: googleTo, microsoft: microsoftTo };
const platformFrom: Record<AdPlatform, string> = { google: adsFrom, microsoft: microsoftFrom };

export type PlatformStat = { id: AdPlatform; now: AdTotals; then: AdTotals | null };
export type CampaignStat = { name: string; now: AdTotals; split: Record<AdPlatform, number>; previousCost: number | null; contacts: number };
export type KeywordStat = { keyword: string; campaign: string; contacts: number; opportunities: number };
export type PaidDeal = { id: string; name: string; created: string; amount: number; status: string };

export type PaidView = {
  platforms: AdPlatform[];
  span: Span | null;
  previousSpan: Span | null;
  now: AdTotals;
  then: AdTotals | null;
  byPlatform: PlatformStat[];
  campaigns: CampaignStat[];
  keywords: KeywordStat[];
  keywordContacts: number;
  visits: { span: Span | null; now: Engagement; then: Engagement | null; organic: Engagement };
  contacts: { span: Span | null; count: number; previous: number | null; opportunities: number };
  deals: { created: number; previousCreated: number; amount: number; previousAmount: number; open: number; unpriced: number; total: number; won: number; since: string; list: PaidDeal[] };
};

export type PaidPoint = Omit<Bucket, "span"> & { cost: Record<AdPlatform, number>; total: number; clicks: number; conversions: number; rebuild: boolean };

const blankAds = (): AdTotals => ({ cost: 0, impressions: 0, clicks: 0, conversions: 0 });
const blankVisits = (): Engagement => ({ sessions: 0, engaged: 0, seconds: 0 });

function clip(span: Span, start: string, end: string) {
  const from = span.from < start ? start : span.from;
  const to = span.to > end ? end : span.to;
  return from <= to ? { from, to } : null;
}

function within(date: string, span: Span | null) {
  return Boolean(span) && date >= span!.from && date <= span!.to;
}

function round(totals: AdTotals) {
  return { ...totals, cost: Math.round(totals.cost * 100) / 100, conversions: Math.round(totals.conversions * 100) / 100 };
}

export function selectedPlatforms(platforms: PaidPlatformId[]) {
  return adPlatforms.filter((id) => platforms.includes(id));
}

function adTotals(span: Span | null, platforms: AdPlatform[]) {
  const all = blankAds();
  const byPlatform = { google: blankAds(), microsoft: blankAds() };
  const byCampaign = new Map<number, { totals: AdTotals; split: Record<AdPlatform, number> }>();
  if (!span) return { all, byPlatform, byCampaign };
  for (const [date, platform, campaign, cost, impressions, clicks, conversions] of adDays) {
    if (!within(date, span) || !platforms.includes(platform)) continue;
    for (const into of [all, byPlatform[platform]]) {
      into.cost += cost;
      into.impressions += impressions;
      into.clicks += clicks;
      into.conversions += conversions;
    }
    const row = byCampaign.get(campaign) ?? { totals: blankAds(), split: { google: 0, microsoft: 0 } };
    row.totals.cost += cost;
    row.totals.impressions += impressions;
    row.totals.clicks += clicks;
    row.totals.conversions += conversions;
    row.split[platform] += cost;
    byCampaign.set(campaign, row);
  }
  return { all: round(all), byPlatform: { google: round(byPlatform.google), microsoft: round(byPlatform.microsoft) }, byCampaign };
}

const contactsFrom = adsFrom;

function opportunity(stage: string) {
  return stage === "opportunity" || stage === "customer";
}

function keywordStats(span: Span | null) {
  const map = new Map<string, KeywordStat>();
  let counted = 0;
  for (const [created, campaign, keyword, stage] of paidContacts) {
    if (!within(created, span) || !keyword) continue;
    counted += 1;
    const key = keyword.toLowerCase();
    const row = map.get(key) ?? { keyword, campaign, contacts: 0, opportunities: 0 };
    row.contacts += 1;
    if (opportunity(stage)) row.opportunities += 1;
    map.set(key, row);
  }
  return {
    rows: [...map.values()].sort((left, right) => right.contacts - left.contacts || right.opportunities - left.opportunities || left.keyword.localeCompare(right.keyword)).slice(0, 12),
    counted,
  };
}

function visitTotals(span: Span | null, platforms: AdPlatform[]) {
  const sum = blankVisits();
  for (const [date, platform, sessions, engaged, seconds] of paidVisitDays) {
    if (!within(date, span) || !platforms.includes(platform)) continue;
    sum.sessions += sessions;
    sum.engaged += engaged;
    sum.seconds += seconds;
  }
  return sum;
}

function organicTotals(span: Span | null) {
  const sum = blankVisits();
  for (const [date, sessions, engaged, seconds] of organicDays) {
    if (!within(date, span)) continue;
    sum.sessions += sessions;
    sum.engaged += engaged;
    sum.seconds += seconds;
  }
  return sum;
}

const paidDeals = pipelineDeals.filter((deal) => deal.source === "PAID_SEARCH");
const dealsSince = paidDeals.reduce((first, deal) => (deal.created && deal.created < first ? deal.created : first), "9999-12-31");
const dealMoney = (rows: typeof paidDeals) => Math.round(rows.reduce((sum, deal) => sum + deal.amount, 0) * 100) / 100;

function deals(current: Span, previous: Span) {
  const created = paidDeals.filter((deal) => deal.created >= current.from && deal.created <= current.to);
  const before = paidDeals.filter((deal) => deal.created >= previous.from && deal.created <= previous.to);
  return {
    created: created.length,
    previousCreated: before.length,
    amount: dealMoney(created),
    previousAmount: dealMoney(before),
    open: created.filter((deal) => deal.status === "open").length,
    unpriced: created.filter((deal) => !deal.amount).length,
    total: paidDeals.length,
    won: paidDeals.filter((deal) => deal.status === "won").length,
    since: dealsSince,
    list: [...created]
      .sort((left, right) => right.amount - left.amount || right.created.localeCompare(left.created))
      .slice(0, 10)
      .map((deal) => ({ id: deal.id, name: deal.name.replace(/^[A-Z]\d{4,}\s+/, ""), created: deal.created, amount: deal.amount, status: deal.status })),
  };
}

export function paidView(current: Span, previous: Span, picked: PaidPlatformId[]): PaidView {
  const platforms = selectedPlatforms(picked);
  const last = platforms.some((id) => id === "google") ? googleTo : microsoftTo;
  const first = platforms.includes("google") ? adsFrom : microsoftFrom;
  const span = platforms.length ? clip(current, first, last) : null;
  const previousSpan = platforms.length ? clip(previous, first, last) : null;
  const comparable = previous.from >= first && Boolean(previousSpan);
  const now = adTotals(span, platforms);
  const then = adTotals(comparable ? previousSpan : null, platforms);

  const contactSpan = clip(current, contactsFrom, paidContactsTo);
  const contactCount = paidContacts.filter(([created]) => within(created, contactSpan)).length;
  const previousContacts = previous.from >= contactsFrom ? paidContacts.filter(([created]) => created >= previous.from && created <= previous.to).length : null;
  const campaignContacts = new Map<string, number>();
  for (const [created, campaign] of paidContacts) {
    if (!within(created, contactSpan) || !campaign) continue;
    campaignContacts.set(campaign, (campaignContacts.get(campaign) ?? 0) + 1);
  }
  const keywords = keywordStats(contactSpan);

  const visitSpan = clip(current, paidVisitsFrom, paidVisitsTo);
  const previousVisitSpan = previous.from >= paidVisitsFrom ? clip(previous, paidVisitsFrom, paidVisitsTo) : null;

  return {
    platforms,
    span,
    previousSpan: comparable ? previousSpan : null,
    now: now.all,
    then: comparable ? then.all : null,
    byPlatform: platforms
      .map((id) => ({
        id,
        now: now.byPlatform[id],
        then: comparable && previous.from >= platformFrom[id] && previous.to <= platformTo[id] ? then.byPlatform[id] : null,
      }))
      .filter((row) => row.now.cost > 0 || (row.then?.cost ?? 0) > 0),
    campaigns: [...now.byCampaign.entries()]
      .map(([index, row]) => {
        const name = campaignNames[index];
        return {
          name,
          now: round(row.totals),
          split: row.split,
          previousCost: comparable ? Math.round((then.byCampaign.get(index)?.totals.cost ?? 0) * 100) / 100 : null,
          contacts: campaignContacts.get(name) ?? 0,
        };
      })
      .filter((row) => row.now.cost > 0 || row.contacts > 0)
      .sort((left, right) => right.now.cost - left.now.cost || right.contacts - left.contacts),
    keywords: keywords.rows,
    keywordContacts: keywords.counted,
    visits: {
      span: visitSpan,
      now: visitTotals(visitSpan, platforms),
      then: previousVisitSpan ? visitTotals(previousVisitSpan, platforms) : null,
      organic: organicTotals(visitSpan),
    },
    contacts: {
      span: contactSpan,
      count: contactCount,
      previous: previousContacts,
      opportunities: paidContacts.filter(([created, , , stage]) => within(created, contactSpan) && opportunity(stage)).length,
    },
    deals: deals(current, previous),
  };
}

const windowSize = 18;

export function paidSeries(grain: Grain, current: PeriodSpan, picked: PaidPlatformId[]): { grain: Exclude<Grain, "custom">; points: PaidPoint[]; trimmed: boolean } {
  const platforms = selectedPlatforms(picked);
  const series = periodBuckets(grain, current, adsFrom, googleTo, "ad platform");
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
    points: buckets.map(({ span, ...bucket }) => {
      const point: PaidPoint = { ...bucket, cost: { google: 0, microsoft: 0 }, total: 0, clicks: 0, conversions: 0, rebuild: span.from <= campaignRebuild && span.to >= campaignRebuild };
      for (const [date, platform, , cost, , clicks, conversions] of adDays) {
        if (date < bucket.from || date > bucket.to || !platforms.includes(platform)) continue;
        point.cost[platform] += cost;
        point.total += cost;
        point.clicks += clicks;
        point.conversions += conversions;
      }
      point.cost.google = Math.round(point.cost.google * 100) / 100;
      point.cost.microsoft = Math.round(point.cost.microsoft * 100) / 100;
      point.total = Math.round(point.total * 100) / 100;
      point.conversions = Math.round(point.conversions * 100) / 100;
      return point;
    }),
  };
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function aroundRebuild(picked: PaidPlatformId[]) {
  const platforms = selectedPlatforms(picked);
  const after = { from: campaignRebuild, to: googleTo };
  const length = Math.round((Date.parse(`${googleTo}T00:00:00Z`) - Date.parse(`${campaignRebuild}T00:00:00Z`)) / 86400000) + 1;
  const before = { from: addDays(campaignRebuild, -length), to: addDays(campaignRebuild, -1) };
  const sides = [before, after].map((span) => adTotals(span, platforms).all);
  const perConversion = (totals: AdTotals) => (totals.conversions ? totals.cost / totals.conversions : null);
  return { days: length, before: perConversion(sides[0]), after: perConversion(sides[1]), beforeFrom: before.from };
}

export function costPer(cost: number, count: number) {
  return count ? cost / count : null;
}
