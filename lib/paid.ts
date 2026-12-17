import { centsChange, change, countChange, divide, formatCents, formatPercent, percentChange } from "./history";
import { campaignsFor, money, type Campaign, type ClientId } from "./sample";

export type PaidPlatformId = "google" | "linkedin" | "microsoft";
export type PaidChoice = PaidPlatformId | "all";
export type PaidPeriod = number | "all";
export type CompareMode = "month" | "quarter" | "half" | "year" | "same" | "custom";

export type CompareQuery = {
  mode: CompareMode;
  from?: string;
  to?: string;
};

export const platformLabel: Record<PaidPlatformId, string> = {
  google: "Google Ads",
  linkedin: "LinkedIn Ads",
  microsoft: "Microsoft Advertising",
};

export const platformColor: Record<PaidPlatformId, string> = {
  google: "#4285F4",
  linkedin: "#0A66C2",
  microsoft: "#0e8f86",
};

const monthNames = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function paidMoney(value: number) {
  const cents = Math.round(Math.abs(value) * 100);
  const digits = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function monthName(month: number) {
  return monthNames[month] ?? String(month);
}

type Fact = {
  client: ClientId;
  year: number;
  month: number;
  platform: PaidPlatformId;
  cost: number;
  clicks: number;
  impressions: number;
  conversions: number;
  note?: string;
};

type WeekPoint = {
  client: ClientId;
  year: number;
  month: number;
  label: string;
  platform: PaidPlatformId;
  cost: number;
};

type DatedCampaign = Campaign & { client: ClientId; year: number; month: number; hold?: boolean };

const facts: Fact[] = [
  fact("pq", 2026, 8, "google", 4822, 346, 5637, 29, "August starts Aug 11."),
  fact("pq", 2026, 9, "google", 5141, 531, 6974, 25),
  fact("pq", 2026, 10, "google", 5368, 663, 9090, 41),
  fact("pq", 2026, 11, "google", 4861.63, 505, 7184, 27),
  fact("pq", 2026, 11, "microsoft", 2901.56, 1003, 29522, 50),
  fact("pq", 2026, 12, "google", 2379.64, 280, 4087, 8, "December runs through December 14."),
  fact("pq", 2026, 12, "microsoft", 672.44, 357, 10446, 8, "December runs through December 13."),
  fact("apex", 2026, 10, "google", 35400, 1450, 48000, 6),
  fact("apex", 2026, 10, "linkedin", 13200, 370, 54000, 2),
  fact("apex", 2026, 10, "microsoft", 5500, 390, 16000, 1),
  fact("apex", 2026, 11, "google", 41000, 1620, 54000, 7),
  fact("apex", 2026, 11, "linkedin", 15200, 420, 62000, 3),
  fact("apex", 2026, 11, "microsoft", 6200, 440, 18000, 1),
  fact("northline", 2026, 10, "google", 21800, 900, 30000, 3),
  fact("northline", 2026, 10, "linkedin", 7800, 250, 36000, 1),
  fact("northline", 2026, 10, "microsoft", 3800, 260, 11500, 1),
  fact("northline", 2026, 11, "google", 20400, 860, 28000, 3),
  fact("northline", 2026, 11, "linkedin", 7200, 230, 34000, 1),
  fact("northline", 2026, 11, "microsoft", 3600, 250, 11000, 0),
];

const weeks: WeekPoint[] = [
  week("pq", 2026, 10, "Oct 5", "google", 1482),
  week("pq", 2026, 10, "Oct 12", "google", 2174),
  week("pq", 2026, 10, "Oct 19", "google", 1133),
  week("pq", 2026, 10, "Oct 26", "google", 88),
  week("pq", 2026, 11, "Oct 26", "microsoft", 3.45),
  week("pq", 2026, 11, "Nov 2", "google", 517.53),
  week("pq", 2026, 11, "Nov 2", "microsoft", 588.17),
  week("pq", 2026, 11, "Nov 9", "google", 1097.9),
  week("pq", 2026, 11, "Nov 9", "microsoft", 888.49),
  week("pq", 2026, 11, "Nov 16", "google", 1986.38),
  week("pq", 2026, 11, "Nov 16", "microsoft", 1012.82),
  week("pq", 2026, 11, "Nov 23", "google", 1065.29),
  week("pq", 2026, 11, "Nov 23", "microsoft", 355.86),
  week("pq", 2026, 11, "Nov 30", "google", 194.53),
  week("pq", 2026, 11, "Nov 30", "microsoft", 52.77),
  week("pq", 2026, 12, "Dec 1", "google", 1080.16),
  week("pq", 2026, 12, "Dec 1", "microsoft", 137.01),
  week("pq", 2026, 12, "Dec 7", "google", 1202.38),
  week("pq", 2026, 12, "Dec 7", "microsoft", 535.43),
  week("pq", 2026, 12, "Dec 14", "google", 97.1),
];

const decemberGoogle: Campaign[] = [
  { platform: "google", name: "WG-Oven Sales", spend: 995.49, clicks: 95, impressions: 1544, ctr: "6.2%", cpc: 10.48, quotes: 3, costPerQuote: 331.83 },
  { platform: "google", name: "WG-Ovens By Type", spend: 463.49, clicks: 65, impressions: 1226, ctr: "5.3%", cpc: 7.13, quotes: 3, costPerQuote: 154.5 },
  { platform: "google", name: "WG-Ovens By Industry", spend: 456.16, clicks: 40, impressions: 547, ctr: "7.3%", cpc: 11.4, quotes: 0, costPerQuote: 0 },
  { platform: "google", name: "WG-Oven Sales-DSA", spend: 301.12, clicks: 55, impressions: 683, ctr: "8.1%", cpc: 5.47, quotes: 0, costPerQuote: 0 },
  { platform: "google", name: "WG-Branding", spend: 163.38, clicks: 25, impressions: 87, ctr: "28.7%", cpc: 6.54, quotes: 2, costPerQuote: 81.69 },
];

const campaigns: DatedCampaign[] = [
  ...campaignsFor("pq").map((row) => dated("pq", 2026, 11, row)),
  ...decemberGoogle.map((row) => dated("pq", 2026, 12, row)),
  ...campaignsFor("apex").map((row) => dated("apex", 2026, 11, row)),
  ...campaignsFor("northline").map((row) => dated("northline", 2026, 11, row)),
];

export type PaidTotals = {
  cost: number;
  clicks: number;
  impressions: number;
  conversions: number;
};

export type PaidPlatformRow = {
  id: PaidPlatformId;
  label: string;
  hold: boolean;
  cost: number;
  previous: number | null;
};

export function paidYears(client: ClientId) {
  return unique(facts.filter((item) => item.client === client).map((item) => item.year)).sort((a, b) => a - b);
}

export function paidMonths(client: ClientId, year: PaidPeriod, platform: PaidChoice) {
  return unique(
    facts
      .filter((item) => item.client === client && inYear(item.year, year) && (platform === "all" || item.platform === platform))
      .map((item) => item.month),
  ).sort((a, b) => a - b);
}

export function paidPlatforms(client: ClientId, year: PaidPeriod, month: PaidPeriod) {
  const order: PaidPlatformId[] = ["google", "linkedin", "microsoft"];
  const present = new Set(
    facts
      .filter((item) => item.client === client && inYear(item.year, year) && inMonth(item.month, month))
      .map((item) => item.platform),
  );
  return order.filter((id) => present.has(id));
}

export function paidBounds(client: ClientId) {
  const keys = uniqueMonths(facts.filter((item) => item.client === client));
  if (!keys.length) return { min: "", max: "" };
  return { min: isoDate(keys[0], 1), max: isoDate(keys[keys.length - 1], lastDay(keys[keys.length - 1])) };
}

export function paidCustomDefault(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice): { from: string; to: string } {
  const bounds = paidBounds(client);
  const current = uniqueMonths(matching(client, year, month, platform));
  if (!current.length) return { from: bounds.min, to: bounds.max };
  const previous = monthsBefore(current[0], 1)[0];
  const hasPrevious = facts.some((item) => item.client === client && item.year === previous.year && item.month === previous.month);
  if (!hasPrevious) return { from: bounds.min, to: bounds.max };
  return { from: isoDate(previous, 1), to: isoDate(previous, lastDay(previous)) };
}

export function paidView(
  client: ClientId,
  year: PaidPeriod,
  month: PaidPeriod,
  platform: PaidChoice,
  compare: CompareQuery = { mode: "month" },
) {
  const currentFacts = matching(client, year, month, platform);
  const comparison = resolveCompare(client, year, month, platform, compare);
  const previousFacts = comparison.facts;
  const current = sum(currentFacts);
  const previous = previousFacts.length ? sum(previousFacts) : null;
  const ids = platform === "all" ? paidPlatforms(client, year, month) : [platform];
  const platforms: PaidPlatformRow[] = ids.map((id) => {
    const nowRows = currentFacts.filter((item) => item.platform === id);
    const thenRows = previousFacts.filter((item) => item.platform === id);
    return {
      id,
      label: platformLabel[id],
      hold: nowRows.some((item) => item.note),
      cost: sum(nowRows).cost,
      previous: thenRows.length ? sum(thenRows).cost : null,
    };
  });
  const notes = unique(currentFacts.map((item) => item.note).filter((note): note is string => Boolean(note)));
  return { current, previous, platforms, notes, compareLabel: comparison.label, compareNote: comparison.note };
}

export function paidChart(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice) {
  const ids = platform === "all" ? paidPlatforms(client, year, month) : [platform];
  if (month === "all") {
    const months = paidMonths(client, year, platform);
    const years = unique(
      facts.filter((item) => item.client === client && inYear(item.year, year)).map((item) => item.year),
    );
    return {
      labels: months.map((item) => {
        const short = monthName(item).slice(0, 3);
        if (years.length < 2) return short;
        const itemYear = facts.find((row) => row.client === client && row.month === item && inYear(row.year, year))?.year;
        return `${short} ${itemYear ?? ""}`.trim();
      }),
      series: ids.map((id) => ({
        name: platformLabel[id],
        color: platformColor[id],
        values: months.map((item) => sum(matching(client, year, item, id)).cost),
      })),
      weekNote: "",
      coverage: "",
    };
  }
  const points = weeks.filter(
    (item) => item.client === client && inYear(item.year, year) && item.month === month && ids.includes(item.platform),
  );
  const labels = points.length
    ? unique(points.map((item) => item.label))
    : [monthName(month).slice(0, 3)];
  const series = ids.map((id) => ({
    name: platformLabel[id],
    color: platformColor[id],
    values: labels.map((label) => {
      if (!points.length) return sum(matching(client, year, month, id)).cost;
      return points.find((item) => item.label === label && item.platform === id)?.cost ?? 0;
    }),
  }));
  const weekNote = points.length ? `Weeks in the file: ${labels.join(", ")}.` : "";
  const coverage =
    client === "pq" && month === 10
      ? "October also includes days before Oct 5."
      : client === "pq" && month === 11
        ? "Google Ads has no rows on Nov 1. Nov 1 Microsoft spend is in the week of Oct 26. October has no Microsoft rows, so the total comparison adds Microsoft for the first time."
        : client === "pq" && month === 12
          ? "December Google Ads is December 1 through December 14. Dec 1 is December 1–6. Dec 7 is December 7–13. Dec 14 is December 14 only. Microsoft Advertising is December 1 through December 13. LinkedIn Ads has an account and no analytics rows."
          : "";
  return { labels, series, weekNote, coverage };
}

export function paidCampaignRows(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice) {
  return campaigns.filter(
    (row) => row.client === client && inYear(row.year, year) && inMonth(row.month, month) && (platform === "all" || row.platform === platform),
  );
}

export const paidPlatformOrder: PaidPlatformId[] = ["google", "linkedin", "microsoft"];

export type PaidSpanMetric = {
  cost: number;
  clicks: number | null;
  impressions: number | null;
  conversions: number | null;
};

export type PaidSpanReport = {
  current: PaidSpanMetric;
  previous: PaidSpanMetric | null;
  platforms: {
    id: PaidPlatformId;
    label: string;
    hold: boolean;
    cost: number;
    previous: number | null;
    current: PaidSpanMetric;
    previousMetric: PaidSpanMetric | null;
  }[];
  notes: string[];
  chart: { labels: string[]; series: { name: string; color: string; values: number[] }[]; weekNote: string; coverage: string };
  campaigns: ReturnType<typeof paidCampaignRows>;
};

export function paidSpanReport(
  client: ClientId,
  current: { from: string; to: string },
  previous: { from: string; to: string } | null,
  platforms: PaidPlatformId[],
  grain: "week" | "biweekly" | "month" | "quarter" | "year" | "custom",
): PaidSpanReport {
  const selected = paidPlatformOrder.filter((id) => platforms.includes(id));
  const now = metricFor(client, current, selected);
  const then = previous ? metricFor(client, previous, selected) : null;
  const months = monthsOverlapping(current);
  const weekPoints = rangedWeeks(client).filter((point) => selected.includes(point.platform) && point.from >= current.from && point.from <= current.to);
  const useWeeks = weekPoints.length > 0 && months.length <= 1 && grain !== "quarter" && grain !== "year";
  const labels = useWeeks
    ? unique(weekPoints.map((point) => point.label))
    : months.map((key) => (months.some((item) => item.year !== key.year) ? `${monthName(key.month).slice(0, 3)} '${String(key.year).slice(2)}` : monthName(key.month).slice(0, 3)));
  const series = selected
    .map((id) => ({
      name: platformLabel[id],
      color: platformColor[id],
      values: useWeeks
        ? labels.map((label) => weekPoints.find((point) => point.label === label && point.platform === id)?.cost ?? 0)
        : months.map((key) => costIn(client, clipRange(monthWindow(key), current), [id]).get(id) ?? 0),
    }))
    .filter((item) => item.values.some((value) => value > 0));
  const chartLabels = labels.length ? labels : ["—"];
  const chartSeries = series.length ? series : [{ name: "Cost", color: "#98A2B3", values: chartLabels.map(() => 0) }];
  const notes = unique(
    facts
      .filter((item) => item.client === client && selected.includes(item.platform) && rangesOverlap(monthWindow(item), current) && item.note)
      .map((item) => item.note as string),
  );
  const coverage =
    grain === "week" || grain === "biweekly"
      ? ""
      : [
          client === "pq" && months.some((key) => key.month === 10) ? "October also includes days before Oct 5." : "",
          client === "pq" && months.some((key) => key.month === 11)
            ? "Google Ads has no rows on Nov 1. Nov 1 Microsoft spend is in the week of Oct 26. October has no Microsoft rows, so the total comparison adds Microsoft for the first time."
            : "",
          client === "pq" && months.some((key) => key.month === 12)
            ? "December Google Ads is December 1 through December 14. Dec 1 is December 1–6. Dec 7 is December 7–13. Dec 14 is December 14 only. Microsoft Advertising is December 1 through December 13. LinkedIn Ads has an account and no analytics rows."
            : "",
        ]
          .filter(Boolean)
          .join(" ");
  return {
    current: now,
    previous: then && (then.cost > 0 || then.clicks != null) ? then : null,
    platforms: selected.map((id) => {
      const currentMetric = metricFor(client, current, [id]);
      const previousMetric = previous ? metricFor(client, previous, [id]) : null;
      const shownPrevious = previousMetric && (previousMetric.cost > 0 || previousMetric.clicks != null) ? previousMetric : null;
      return {
        id,
        label: platformLabel[id],
        hold: facts.some((item) => item.client === client && item.platform === id && item.note && rangesOverlap(monthWindow(item), current)),
        cost: currentMetric.cost,
        previous: shownPrevious ? shownPrevious.cost : null,
        current: currentMetric,
        previousMetric: shownPrevious,
      };
    }),
    notes,
    chart: {
      labels: chartLabels,
      series: chartSeries,
      weekNote: useWeeks ? `Weeks in the file: ${chartLabels.join(", ")}.` : "",
      coverage,
    },
    campaigns: campaigns.filter(
      (row) => row.client === client && selected.includes(row.platform) && rangesOverlap(monthWindow(row), current),
    ),
  };
}

export type PaidTrendWeek = {
  from: string;
  to: string;
  label: string;
  costs: Partial<Record<PaidPlatformId, number>>;
  note: string;
};

export function paidTrendWeeks(client: ClientId, platforms: PaidPlatformId[]): PaidTrendWeek[] {
  const selected = new Set(platforms);
  const byStart = new Map<string, PaidTrendWeek>();
  for (const point of rangedWeeks(client)) {
    if (!selected.has(point.platform)) continue;
    const current = byStart.get(point.from) ?? { from: point.from, to: point.to, label: point.label, costs: {}, note: "" };
    if (point.to > current.to) current.to = point.to;
    current.costs[point.platform] = Math.round(((current.costs[point.platform] ?? 0) + point.cost) * 100) / 100;
    byStart.set(point.from, current);
  }
  return [...byStart.values()]
    .sort((left, right) => left.from.localeCompare(right.from))
    .slice(-13)
    .map((week) => ({ ...week, note: spillNote(week) }));
}

function spillNote(week: { from: string; to: string; label: string }) {
  if (week.from.slice(0, 7) === week.to.slice(0, 7)) return "";
  const end = parseDate(week.to);
  const spill = parseDate(`${week.to.slice(0, 7)}-01`);
  if (!end || !spill) return "";
  const short = monthName(end.month).slice(0, 3);
  const range = week.to.slice(8) === "01" ? `${short} ${end.day}` : `${short} ${spill.day}–${end.day}`;
  return `Week of ${week.label}: includes ${range}`;
}

export type PaidMetricRow = {
  name: string;
  source: string;
  current: string;
  previous: string;
  delta: string;
  hold?: boolean;
};

export function paidMetricRows(
  client: ClientId,
  year: PaidPeriod,
  month: PaidPeriod,
  platform: PaidChoice,
  compare: CompareQuery = { mode: "month" },
): PaidMetricRow[] {
  const view = paidView(client, year, month, platform, compare);
  const ids = view.platforms.map((item) => item.id);
  const hold = ids.length === 1 && view.platforms[0]?.hold === true;
  const source = (metric: string) => {
    const names = ids.map((id) => platformLabel[id]);
    if (names.length <= 1) return `${names[0]} · ${metric}`;
    return `${names[0]} · ${metric}, plus ${names.slice(1).join(" and ")}`;
  };
  const row = (name: string, metric: string, current: string, previous: string, delta: string) => ({
    name,
    source: source(metric),
    current,
    previous: view.previous ? previous : "—",
    delta: view.previous ? delta : "—",
    hold,
  });
  const now = view.current;
  const then = view.previous;
  const ctr = divide(now.clicks, now.impressions);
  const cpc = divide(now.cost, now.clicks);
  const conversionRate = divide(now.conversions, now.clicks);
  const costPerConversion = divide(now.cost, now.conversions);
  const ctrPrev = then ? divide(then.clicks, then.impressions) : null;
  const cpcPrev = then ? divide(then.cost, then.clicks) : null;
  const conversionRatePrev = then ? divide(then.conversions, then.clicks) : null;
  const costPerConversionPrev = then ? divide(then.cost, then.conversions) : null;
  return [
    row("Cost", "Cost", paidMoney(now.cost), then ? paidMoney(then.cost) : "—", then ? change(now.cost, then.cost) : "—"),
    row("Clicks", "Clicks", count(now.clicks), then ? count(then.clicks) : "—", then ? countChange(now.clicks, then.clicks) : "—"),
    row("Impressions", "Impressions", count(now.impressions), then ? count(then.impressions) : "—", then ? countChange(now.impressions, then.impressions) : "—"),
    row("Conversions", "Conversions", count(now.conversions), then ? count(then.conversions) : "—", then ? countChange(now.conversions, then.conversions) : "—"),
    row("CTR", "CTR", formatPercent(ctr), formatPercent(ctrPrev), percentChange(ctr, ctrPrev)),
    row("Average CPC", "Average CPC", formatCents(cpc), formatCents(cpcPrev), centsChange(cpc, cpcPrev)),
    row("Conversion rate", "Conversion rate", formatPercent(conversionRate), formatPercent(conversionRatePrev), percentChange(conversionRate, conversionRatePrev)),
    row("Cost / conversion", "Cost per conversion", formatCents(costPerConversion), formatCents(costPerConversionPrev), centsChange(costPerConversion, costPerConversionPrev)),
  ];
}

type YearMonth = { year: number; month: number };

function resolveCompare(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice, compare: CompareQuery) {
  const current = uniqueMonths(matching(client, year, month, platform));
  if (!current.length) return { facts: [] as Fact[], label: "", note: "" };
  const requested = requestedMonths(client, current, compare);
  const rows = facts.filter(
    (item) =>
      item.client === client &&
      (platform === "all" || item.platform === platform) &&
      requested.some((key) => key.year === item.year && key.month === item.month),
  );
  const found = uniqueMonths(rows);
  const partial = compare.mode === "custom" && customUsesPartialMonth(compare.from, compare.to);
  const anchorYear = current[current.length - 1].year;
  const note = [coverageNote(requested, found), partial ? "Custom dates use each full month on file inside the range." : ""]
    .filter(Boolean)
    .join(" ");
  return { facts: rows, label: spanLabel(found, anchorYear), note };
}

function requestedMonths(client: ClientId, current: YearMonth[], compare: CompareQuery): YearMonth[] {
  const start = current[0];
  const end = current[current.length - 1];
  if (compare.mode === "month") return monthsBefore(start, 1);
  if (compare.mode === "quarter") return monthsBefore(start, 3);
  if (compare.mode === "half") return monthsBefore(start, 6);
  if (compare.mode === "year") return Array.from({ length: 12 }, (_, index) => ({ year: end.year - 1, month: index + 1 }));
  if (compare.mode === "same") return current.map((key) => ({ year: key.year - 1, month: key.month }));
  const from = parseDate(compare.from) ?? parseDate(paidBounds(client).min);
  const to = parseDate(compare.to) ?? parseDate(paidBounds(client).max);
  if (!from || !to) return [];
  const first = from.time <= to.time ? from : to;
  const last = from.time <= to.time ? to : from;
  const months: YearMonth[] = [];
  let cursor = { year: first.year, month: first.month };
  const lastIndex = monthIndex({ year: last.year, month: last.month });
  while (monthIndex(cursor) <= lastIndex && months.length < 36) {
    months.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return months;
}

function monthsBefore(start: YearMonth, count: number): YearMonth[] {
  const months: YearMonth[] = [];
  for (let index = count; index >= 1; index -= 1) months.push(shiftMonth(start, -index));
  return months;
}

function shiftMonth(key: YearMonth, delta: number): YearMonth {
  const index = monthIndex(key) + delta;
  const year = Math.floor(index / 12);
  return { year, month: index - year * 12 + 1 };
}

function monthIndex(key: YearMonth) {
  return key.year * 12 + (key.month - 1);
}

function uniqueMonths(rows: { year: number; month: number }[]) {
  const seen = new Set<string>();
  const months: YearMonth[] = [];
  rows.forEach((row) => {
    const key = `${row.year}-${row.month}`;
    if (seen.has(key)) return;
    seen.add(key);
    months.push({ year: row.year, month: row.month });
  });
  return months.sort((a, b) => monthIndex(a) - monthIndex(b));
}

function spanLabel(months: YearMonth[], anchorYear?: number) {
  if (!months.length) return "";
  const sorted = [...months].sort((a, b) => monthIndex(a) - monthIndex(b));
  const showYear = anchorYear === undefined || sorted.some((key) => key.year !== anchorYear);
  if (sorted.length === 1) return showYear ? `${monthName(sorted[0].month)} ${sorted[0].year}` : monthName(sorted[0].month);
  const contiguous = sorted.every((key, index) => index === 0 || monthIndex(key) === monthIndex(sorted[index - 1]) + 1);
  const sameYear = sorted.every((key) => key.year === sorted[0].year);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (contiguous && sameYear) {
    const range = `${monthName(first.month).slice(0, 3)}–${monthName(last.month).slice(0, 3)}`;
    return showYear ? `${range} ${first.year}` : range;
  }
  if (contiguous) return `${monthName(first.month).slice(0, 3)} ${first.year}–${monthName(last.month).slice(0, 3)} ${last.year}`;
  return sorted.map((key) => `${monthName(key.month).slice(0, 3)} ${showYear ? key.year : ""}`.trim()).join(", ");
}

function coverageNote(requested: YearMonth[], found: YearMonth[]) {
  const present = new Set(found.map((key) => monthIndex(key)));
  const missing = requested.filter((key) => !present.has(monthIndex(key)));
  if (!missing.length) return "";
  const label = spanLabel(missing);
  return `${label} ${missing.length === 1 ? "is" : "are"} not in the file.`;
}

function customUsesPartialMonth(from?: string, to?: string) {
  const start = parseDate(from);
  const end = parseDate(to);
  if (!start || !end) return false;
  const first = start.time <= end.time ? start : end;
  const last = start.time <= end.time ? end : start;
  return first.day !== 1 || last.day !== lastDay({ year: last.year, month: last.month });
}

function parseDate(value?: string) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > lastDay({ year, month })) return null;
  return { year, month, day, time: Date.UTC(year, month - 1, day) };
}

function lastDay(key: YearMonth) {
  return new Date(Date.UTC(key.year, key.month, 0)).getUTCDate();
}

function isoDate(key: YearMonth, day: number) {
  return `${key.year}-${String(key.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function metricFor(client: ClientId, span: { from: string; to: string }, platforms: PaidPlatformId[]): PaidSpanMetric {
  const costs = costIn(client, span, platforms);
  let cost = 0;
  for (const value of costs.values()) cost += value;
  const volume = volumeIn(client, span, platforms);
  return {
    cost: Math.round(cost * 100) / 100,
    clicks: volume?.clicks ?? null,
    impressions: volume?.impressions ?? null,
    conversions: volume?.conversions ?? null,
  };
}

function costIn(client: ClientId, span: { from: string; to: string }, platforms: PaidPlatformId[]) {
  const totals = new Map<PaidPlatformId, number>();
  const knownWeeks = rangedWeeks(client).filter((point) => platforms.includes(point.platform));
  if (!knownWeeks.length) {
    for (const item of facts) {
      if (item.client !== client || !platforms.includes(item.platform) || !rangesOverlap(monthWindow(item), span)) continue;
      totals.set(item.platform, (totals.get(item.platform) ?? 0) + item.cost);
    }
    return totals;
  }
  for (const key of monthsOverlapping(span)) {
    if (coversMonth(span, key)) {
      for (const item of facts) {
        if (item.client !== client || !platforms.includes(item.platform) || item.year !== key.year || item.month !== key.month) continue;
        totals.set(item.platform, (totals.get(item.platform) ?? 0) + item.cost);
      }
      continue;
    }
    const window = clipRange(monthWindow(key), span);
    for (const point of knownWeeks) {
      if (point.from < window.from || point.from > window.to) continue;
      totals.set(point.platform, (totals.get(point.platform) ?? 0) + point.cost);
    }
  }
  return totals;
}

function volumeIn(client: ClientId, span: { from: string; to: string }, platforms: PaidPlatformId[]) {
  const months = monthsOverlapping(span).filter((key) =>
    facts.some((item) => item.client === client && platforms.includes(item.platform) && item.year === key.year && item.month === key.month),
  );
  if (!months.length) return null;
  for (const key of months) {
    if (coversMonth(span, key)) continue;
    const window = monthWindow(key);
    const monthWeeks = rangedWeeks(client).filter((point) => platforms.includes(point.platform) && point.from >= window.from && point.from <= window.to);
    if (monthWeeks.some((point) => point.from < span.from || point.from > span.to)) return null;
  }
  let clicks = 0;
  let impressions = 0;
  let conversions = 0;
  for (const item of facts) {
    if (item.client !== client || !platforms.includes(item.platform)) continue;
    if (!months.some((key) => key.year === item.year && key.month === item.month)) continue;
    clicks += item.clicks;
    impressions += item.impressions;
    conversions += item.conversions;
  }
  return { clicks, impressions, conversions };
}

function coversMonth(span: { from: string; to: string }, key: YearMonth) {
  const window = monthWindow(key);
  return span.from <= window.from && span.to >= window.to;
}

function rangedWeeks(client: ClientId) {
  const mine = weeks
    .filter((point) => point.client === client)
    .map((point) => ({ ...point, from: labelDate(point.label, point.year) }))
    .filter((point): point is WeekPoint & { from: string } => Boolean(point.from));
  const grouped = new Map<PaidPlatformId, typeof mine>();
  for (const point of mine) {
    const list = grouped.get(point.platform) ?? [];
    list.push(point);
    grouped.set(point.platform, list);
  }
  const ranged: (WeekPoint & { from: string; to: string })[] = [];
  for (const list of grouped.values()) {
    list.sort((left, right) => left.from.localeCompare(right.from));
    list.forEach((point, index) => {
      const cap = addIsoDays(point.from, 6);
      const next = list[index + 1]?.from;
      const to = next && next <= cap ? addIsoDays(next, -1) : cap;
      ranged.push({ ...point, to });
    });
  }
  return ranged;
}

function labelDate(label: string, year: number) {
  const match = /^([A-Za-z]{3}) (\d{1,2})$/.exec(label);
  if (!match) return "";
  const month = monthNames.findIndex((name) => name.slice(0, 3) === match[1]);
  const day = Number(match[2]);
  if (month < 1 || day < 1) return "";
  return isoDate({ year, month }, day);
}

function addIsoDays(iso: string, days: number) {
  const parsed = parseDate(iso);
  if (!parsed) return iso;
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }, date.getUTCDate());
}

function monthWindow(key: { year: number; month: number }) {
  return { from: isoDate(key, 1), to: isoDate(key, lastDay(key)) };
}

function monthsOverlapping(span: { from: string; to: string }) {
  const start = parseDate(span.from);
  const end = parseDate(span.to);
  if (!start || !end) return [];
  const months: YearMonth[] = [];
  let cursor = { year: start.year, month: start.month };
  const last = monthIndex({ year: end.year, month: end.month });
  while (monthIndex(cursor) <= last && months.length < 36) {
    months.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return months;
}

function clipRange(range: { from: string; to: string }, span: { from: string; to: string }) {
  return { from: range.from > span.from ? range.from : span.from, to: range.to < span.to ? range.to : span.to };
}

function rangesOverlap(left: { from: string; to: string }, right: { from: string; to: string }) {
  return left.from <= right.to && left.to >= right.from;
}

function matching(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice) {
  return facts.filter(
    (item) =>
      item.client === client &&
      inYear(item.year, year) &&
      inMonth(item.month, month) &&
      (platform === "all" || item.platform === platform),
  );
}

function inYear(value: number, year: PaidPeriod) {
  return year === "all" || value === year;
}

function inMonth(value: number, month: PaidPeriod) {
  return month === "all" || value === month;
}

function sum(rows: Fact[]): PaidTotals {
  return rows.reduce(
    (total, row) => ({
      cost: total.cost + row.cost,
      clicks: total.clicks + row.clicks,
      impressions: total.impressions + row.impressions,
      conversions: total.conversions + row.conversions,
    }),
    { cost: 0, clicks: 0, impressions: 0, conversions: 0 },
  );
}

function fact(
  client: ClientId,
  year: number,
  month: number,
  platform: PaidPlatformId,
  cost: number,
  clicks: number,
  impressions: number,
  conversions: number,
  note?: string,
): Fact {
  return { client, year, month, platform, cost, clicks, impressions, conversions, note };
}

function week(
  client: ClientId,
  year: number,
  month: number,
  label: string,
  platform: PaidPlatformId,
  cost: number,
): WeekPoint {
  return { client, year, month, label, platform, cost };
}

function dated(client: ClientId, year: number, month: number, row: Campaign, hold = false): DatedCampaign {
  return { ...row, client, year, month, hold };
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function count(value: number) {
  return value.toLocaleString("en-US");
}
