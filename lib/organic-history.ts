/** Weekly warehouse history for Precision Quincy organic KPIs.
 *  Contacts: HubSpot createdate, original source ORGANIC_SEARCH, America/Chicago. Empty weeks are zero.
 *  Sessions: GA4 session medium organic.
 *  Search: Google Search Console web results for sc-domain:precisionquincy.com.
 *  Open deals have no weekly history. */

export type OrganicMetric = "contacts" | "sessions" | "clicks" | "impressions" | "ctr" | "position";

export const organicMetrics: { id: OrganicMetric; label: string; note: string }[] = [
  {
    id: "contacts",
    label: "Organic New Contacts",
    note: "HubSpot contacts created that week whose original source is Organic Search. A week with none is zero. One contact from July 2025 sits before this line.",
  },
  {
    id: "sessions",
    label: "Organic Sessions",
    note: "Google Analytics 4 sessions whose medium is organic. The summary card adds the same weeks.",
  },
  {
    id: "clicks",
    label: "Search Clicks",
    note: "Google Search Console clicks on web results for precisionquincy.com. This property starts the week of Oct 19. The daily file runs Oct 22 through Dec 5. The week of Nov 30 includes November 30 through December 5.",
  },
  {
    id: "impressions",
    label: "Search Impressions",
    note: "Google Search Console impressions on web results for precisionquincy.com. The daily file runs Oct 22 through Dec 5. The week of Nov 30 includes November 30 through December 5.",
  },
  {
    id: "ctr",
    label: "CTR",
    note: "Search Console clicks divided by impressions for that week, web results, precisionquincy.com. The daily file runs Oct 22 through Dec 5.",
  },
  {
    id: "position",
    label: "Avg. Position",
    note: "Search Console average position, weighted by impressions, web results, precisionquincy.com. Lower is closer to the top of Google. The daily file runs Oct 22 through Dec 5.",
  },
];

const contactCounts: Record<string, number> = {
  "2026-03-30": 1,
  "2026-04-06": 2,
  "2026-05-11": 1,
  "2026-06-08": 3,
  "2026-07-20": 1,
  "2026-07-27": 1,
  "2026-08-03": 1,
  "2026-09-07": 1,
  "2026-09-14": 2,
  "2026-10-05": 4,
  "2026-10-12": 1,
  "2026-10-19": 4,
  "2026-10-26": 7,
  "2026-11-02": 3,
  "2026-11-09": 3,
  "2026-11-16": 2,
  "2026-11-23": 1,
  "2026-11-30": 3,
};

const sessionCounts: Record<string, number> = {
  "2026-07-27": 53,
  "2026-08-03": 109,
  "2026-08-10": 102,
  "2026-08-17": 91,
  "2026-08-24": 130,
  "2026-08-31": 116,
  "2026-09-07": 66,
  "2026-09-14": 87,
  "2026-09-21": 78,
  "2026-09-28": 84,
  "2026-10-05": 93,
  "2026-10-12": 90,
  "2026-10-19": 96,
  "2026-10-26": 130,
  "2026-11-02": 104,
  "2026-11-09": 81,
  "2026-11-16": 78,
  "2026-11-23": 66,
  "2026-11-30": 105,
  "2026-12-07": 2,
};

const searchWeeks: { week: string; clicks: number; impressions: number; position: number }[] = [
  { week: "2026-10-19", clicks: 0, impressions: 17, position: 43.59 },
  { week: "2026-10-26", clicks: 1, impressions: 1714, position: 43.76 },
  { week: "2026-11-02", clicks: 34, impressions: 2648, position: 26.57 },
  { week: "2026-11-09", clicks: 49, impressions: 3072, position: 21.03 },
  { week: "2026-11-16", clicks: 36, impressions: 6283, position: 27.56 },
  { week: "2026-11-23", clicks: 27, impressions: 5985, position: 23.35 },
  { week: "2026-11-30", clicks: 51, impressions: 5926, position: 21.21 },
];

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function weekLabel(week: string) {
  const [, month, day] = week.split("-").map(Number);
  return `${months[month - 1]} ${day}`;
}

function mondays(start: string, end: string) {
  const cursor = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  const weeks: string[] = [];
  while (cursor <= last) {
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    const day = String(cursor.getDate()).padStart(2, "0");
    weeks.push(`${cursor.getFullYear()}-${month}-${day}`);
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

export function organicSeries(metric: OrganicMetric): { week: string; value: number }[] {
  if (metric === "contacts") {
    return mondays("2026-03-30", "2026-11-30").map((week) => ({ week, value: contactCounts[week] ?? 0 }));
  }
  if (metric === "sessions") {
    return Object.entries(sessionCounts).map(([week, value]) => ({ week, value }));
  }
  return searchWeeks.map((row) => ({
    week: row.week,
    value: metric === "clicks"
      ? row.clicks
      : metric === "impressions"
        ? row.impressions
        : metric === "ctr"
          ? row.impressions ? (row.clicks / row.impressions) * 100 : 0
          : row.position,
  }));
}

export function seriesHeadline(metric: OrganicMetric, points: { week: string; value: number }[]) {
  if (!points.length) return "—";
  if (metric === "position") {
    const rows = searchWeeks.filter((row) => points.some((point) => point.week === row.week));
    const impressions = rows.reduce((sum, row) => sum + row.impressions, 0);
    const weighted = rows.reduce((sum, row) => sum + row.position * row.impressions, 0);
    return impressions ? (weighted / impressions).toFixed(1) : "—";
  }
  if (metric === "ctr") {
    const rows = searchWeeks.filter((row) => points.some((point) => point.week === row.week));
    const clicks = rows.reduce((sum, row) => sum + row.clicks, 0);
    const impressions = rows.reduce((sum, row) => sum + row.impressions, 0);
    return impressions ? `${((clicks / impressions) * 100).toFixed(2)}%` : "—";
  }
  return points.reduce((sum, point) => sum + point.value, 0).toLocaleString("en-US");
}

export function formatPoint(metric: OrganicMetric, value: number) {
  if (metric === "ctr") return `${value.toFixed(2)}%`;
  if (metric === "position") return value.toFixed(1);
  return value.toLocaleString("en-US");
}

export function weekInScope(week: string, year: "all" | number, month: "all" | number) {
  const start = new Date(`${week}T00:00:00`);
  if (year !== "all" && start.getFullYear() !== year) return false;
  if (month === "all") return true;
  return start.getMonth() + 1 === month;
}
