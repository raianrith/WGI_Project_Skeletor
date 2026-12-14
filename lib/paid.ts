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
  fact("pq", 2026, 12, "google", 1104.89, 125, 1902, 5, "December runs through December 7."),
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
  week("pq", 2026, 12, "Dec 1", "google", 1103.23),
  week("pq", 2026, 12, "Dec 7", "google", 1.66),
];

const decemberGoogle: Campaign[] = [
  { platform: "google", name: "WG-Oven Sales", spend: 439.39, clicks: 40, impressions: 696, ctr: "5.7%", cpc: 10.98, quotes: 1, costPerQuote: 439.39 },
  { platform: "google", name: "WG-Ovens By Type", spend: 226.18, clicks: 33, impressions: 618, ctr: "5.3%", cpc: 6.85, quotes: 2, costPerQuote: 113.09 },
  { platform: "google", name: "WG-Ovens By Industry", spend: 220.2, clicks: 22, impressions: 275, ctr: "8.0%", cpc: 10.01, quotes: 0, costPerQuote: 0 },
  { platform: "google", name: "WG-Oven Sales-DSA", spend: 143.73, clicks: 19, impressions: 282, ctr: "6.7%", cpc: 7.56, quotes: 1, costPerQuote: 143.73 },
  { platform: "google", name: "WG-Branding", spend: 75.39, clicks: 11, impressions: 31, ctr: "35.5%", cpc: 6.85, quotes: 1, costPerQuote: 75.39 },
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
          ? "December Google Ads is December 1 through December 7. Dec 1 is December 1–6. Dec 7 is December 7 only. Microsoft Advertising has no December rows. LinkedIn Ads has an account and no analytics rows."
          : "";
  return { labels, series, weekNote, coverage };
}

export function paidCampaignRows(client: ClientId, year: PaidPeriod, month: PaidPeriod, platform: PaidChoice) {
  return campaigns.filter(
    (row) => row.client === client && inYear(row.year, year) && inMonth(row.month, month) && (platform === "all" || row.platform === platform),
  );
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
