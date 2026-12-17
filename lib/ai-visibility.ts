import { aiContacts, aiContactsTo, aiDays, organicDays, type AiTool } from "./ai-visibility-data";
import { pipelineDeals } from "./pipeline";
import { clip, ga4From, ga4To, periodBuckets, within, type Bucket, type Span } from "./search-visibility";
import type { Grain, Span as PeriodSpan } from "./spans";

export { aiContactsTo, type AiTool };

export const aiTools: AiTool[] = ["ChatGPT", "Gemini", "Perplexity", "Claude"];

export type Engagement = { sessions: number; engaged: number; seconds: number };

export type ToolStat = { name: AiTool; now: Engagement; previousSessions: number };

export type AiDeal = { id: string; name: string; created: string; amount: number; status: string };

export type AiPoint = Omit<Bucket, "span"> & { tools: Record<AiTool, number>; sessions: number; engaged: number };

export type AiView = {
  span: Span | null;
  previousSpan: Span | null;
  now: Engagement;
  then: Engagement;
  organic: Engagement;
  previousOrganic: Engagement;
  tools: ToolStat[];
  contacts: { span: Span | null; count: number; previous: number; tools: { name: AiTool; count: number }[]; total: number; opportunities: number; since: string };
  deals: { created: number; previousCreated: number; amount: number; previousAmount: number; unpriced: number; open: number; total: number; won: number; quoted: number; since: string; list: AiDeal[] };
};

const blank = (): Engagement => ({ sessions: 0, engaged: 0, seconds: 0 });

function add(into: Engagement, sessions: number, engaged: number, seconds: number) {
  into.sessions += sessions;
  into.engaged += engaged;
  into.seconds += seconds;
}

function aiTotals(span: Span | null) {
  const all = blank();
  const byTool = Object.fromEntries(aiTools.map((tool) => [tool, blank()])) as Record<AiTool, Engagement>;
  for (const [date, tool, sessions, engaged, seconds] of aiDays) {
    if (!within(date, span)) continue;
    add(all, sessions, engaged, seconds);
    add(byTool[tool], sessions, engaged, seconds);
  }
  return { all, byTool };
}

function organicTotals(span: Span | null) {
  const sum = blank();
  for (const [date, sessions, engaged, seconds] of organicDays) if (within(date, span)) add(sum, sessions, engaged, seconds);
  return sum;
}

const contactsFrom = aiContacts.reduce((first, [created]) => (created < first ? created : first), aiContactsTo);

function contacts(current: Span, previous: Span) {
  const now = clip(current, contactsFrom, aiContactsTo);
  const counts = new Map<AiTool, number>();
  let count = 0;
  let before = 0;
  for (const [created, tool] of aiContacts) {
    if (within(created, now)) {
      count += 1;
      counts.set(tool, (counts.get(tool) ?? 0) + 1);
    }
    if (created >= previous.from && created <= previous.to) before += 1;
  }
  return {
    span: now,
    count,
    previous: before,
    tools: aiTools.map((name) => ({ name, count: counts.get(name) ?? 0 })).filter((row) => row.count > 0),
    total: aiContacts.length,
    opportunities: aiContacts.filter(([, , stage]) => stage === "opportunity" || stage === "customer").length,
    since: contactsFrom,
  };
}

const aiDeals = pipelineDeals.filter((deal) => deal.source === "AI_REFERRALS");
const dealsSince = aiDeals.reduce((first, deal) => (deal.created && deal.created < first ? deal.created : first), "9999-12-31");
const money = (rows: typeof aiDeals) => Math.round(rows.reduce((sum, deal) => sum + deal.amount, 0) * 100) / 100;

function deals(current: Span, previous: Span) {
  const created = aiDeals.filter((deal) => deal.created >= current.from && deal.created <= current.to);
  const before = aiDeals.filter((deal) => deal.created >= previous.from && deal.created <= previous.to);
  return {
    created: created.length,
    previousCreated: before.length,
    amount: money(created),
    previousAmount: money(before),
    unpriced: created.filter((deal) => !deal.amount).length,
    open: created.filter((deal) => deal.status === "open").length,
    total: aiDeals.length,
    won: aiDeals.filter((deal) => deal.status === "won").length,
    quoted: money(aiDeals),
    since: dealsSince,
    list: [...aiDeals]
      .sort((left, right) => right.created.localeCompare(left.created))
      .map((deal) => ({ id: deal.id, name: deal.name.replace(/^[A-Z]\d{4,}\s+/, ""), created: deal.created, amount: deal.amount, status: deal.status })),
  };
}

export function aiView(current: Span, previous: Span): AiView {
  const span = clip(current, ga4From, ga4To);
  const previousSpan = clip(previous, ga4From, ga4To);
  const now = aiTotals(span);
  const then = aiTotals(previousSpan);
  return {
    span,
    previousSpan,
    now: now.all,
    then: then.all,
    organic: organicTotals(span),
    previousOrganic: organicTotals(previousSpan),
    tools: aiTools
      .map((name) => ({ name, now: now.byTool[name], previousSessions: then.byTool[name].sessions }))
      .filter((row) => row.now.sessions > 0 || row.previousSessions > 0)
      .sort((left, right) => right.now.sessions - left.now.sessions || right.previousSessions - left.previousSessions),
    contacts: contacts(current, previous),
    deals: deals(current, previous),
  };
}

export function aiSeries(grain: Grain, current: PeriodSpan): { grain: Exclude<Grain, "custom">; points: AiPoint[] } {
  const series = periodBuckets(grain, current, ga4From, ga4To, "Google Analytics");
  return {
    grain: series.grain,
    points: series.buckets.map(({ span: _span, ...bucket }) => {
      const point: AiPoint = { ...bucket, tools: { ChatGPT: 0, Gemini: 0, Perplexity: 0, Claude: 0 }, sessions: 0, engaged: 0 };
      for (const [date, tool, sessions, engaged] of aiDays) {
        if (date < bucket.from || date > bucket.to) continue;
        point.tools[tool] += sessions;
        point.sessions += sessions;
        point.engaged += engaged;
      }
      return point;
    }),
  };
}

export function toolShare() {
  const totals = new Map<AiTool, number>();
  let all = 0;
  for (const [, tool, sessions] of aiDays) {
    totals.set(tool, (totals.get(tool) ?? 0) + sessions);
    all += sessions;
  }
  const [leader, count] = [...totals.entries()].sort((left, right) => right[1] - left[1])[0] ?? ["ChatGPT", 0];
  return { leader, share: all ? count / all : 0, all };
}
