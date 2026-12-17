import { money, warehouseId, type ClientId, type WarehouseId } from "./sample";

export type WindowId = "week" | "month" | "half";

export const windows: { id: WindowId; label: string; current: string; previous: string }[] = [
  { id: "week", label: "This Week Vs Last Week", current: "Week Of Nov 24", previous: "Week Of Nov 17" },
  { id: "month", label: "This Month Vs Last Month", current: "November", previous: "October" },
  { id: "half", label: "Last 6 Months", current: "November", previous: "June" },
];

export type Slice = {
  cost: number;
  clicks: number;
  impressions: number;
  conversions: number;
  sessions: number;
  activeUsers: number;
  bounce: string;
  duration: string;
  gscClicks: number;
  gscImpressions: number;
  gscPosition: string;
  followers: number;
  followerGain: number;
  impressionCount: number;
  engagement: string;
  openDeals: number;
  openDealValue: number;
  newContacts: number;
  google: number;
  linkedin: number;
  microsoft: number;
};

const book: Record<WarehouseId, Record<WindowId, { current: Slice; previous: Slice }>> = {
  pq: {
    week: {
      current: row(1321, 175, 4120, 4, 3180, 2350, "48%", "1m 42s", 491, 5080, "4.8", 4820, 18, 640, "1.4%", 4, 186000, 8, 1065, 0, 256),
      previous: row(1986, 198, 2929, 12, 2940, 2180, "51%", "1m 36s", 440, 4720, "5.1", 4802, 22, 2140, "1.8%", 4, 172000, 5, 1986, 0, 0),
    },
    month: {
      current: row(4923, 580, 9564, 27, 12440, 9210, "49%", "1m 38s", 1860, 19840, "5.1", 4820, 210, 8420, "1.6%", 11, 186000, 28, 4667, 0, 256),
      previous: row(5368, 663, 9090, 41, 10980, 8120, "52%", "1m 31s", 1640, 17620, "5.6", 4610, 180, 9100, "1.7%", 9, 154000, 22, 5368, 0, 0),
    },
    half: {
      current: row(4923, 580, 9564, 27, 12440, 9210, "49%", "1m 38s", 1860, 19840, "5.1", 4820, 210, 8420, "1.6%", 11, 186000, 28, 4667, 0, 256),
      previous: row(4822, 346, 5637, 29, 8120, 6010, "55%", "1m 22s", 1210, 14200, "6.4", 3980, 90, 6200, "1.5%", 7, 98000, 14, 4822, 0, 0),
    },
  },
  apex: {
    week: {
      current: row(18400, 710, 24600, 3, 4120, 3010, "46%", "1m 28s", 380, 4100, "5.4", 2104, 12, 980, "1.2%", 6, 94000, 4, 12000, 4600, 1800),
      previous: row(17100, 660, 22800, 2, 3880, 2840, "47%", "1m 24s", 350, 3900, "5.6", 2092, 9, 1100, "1.3%", 6, 91000, 3, 11200, 4200, 1700),
    },
    month: {
      current: row(62400, 2480, 86000, 11, 15100, 11020, "47%", "1m 26s", 1420, 15400, "5.5", 2104, 48, 4100, "1.2%", 6, 94000, 16, 41000, 15200, 6200),
      previous: row(54100, 2210, 76000, 9, 13800, 10040, "49%", "1m 20s", 1280, 14100, "5.9", 2056, 40, 3900, "1.1%", 5, 81000, 12, 35400, 13200, 5500),
    },
    half: {
      current: row(62400, 2480, 86000, 11, 15100, 11020, "47%", "1m 26s", 1420, 15400, "5.5", 2104, 48, 4100, "1.2%", 6, 94000, 16, 41000, 15200, 6200),
      previous: row(40200, 1680, 58000, 6, 10200, 7400, "53%", "1m 12s", 980, 11200, "6.8", 1860, 22, 2800, "1.0%", 4, 62000, 8, 26400, 9800, 4000),
    },
  },
  northline: {
    week: {
      current: row(9250, 398, 14200, 1, 1860, 1340, "54%", "1m 08s", 210, 2600, "7.2", 980, 4, 420, "0.9%", 3, 41000, 1, 6100, 2100, 1050),
      previous: row(9800, 420, 15100, 2, 2010, 1460, "52%", "1m 11s", 240, 2800, "6.9", 976, 6, 610, "1.1%", 3, 41000, 2, 6400, 2300, 1100),
    },
    month: {
      current: row(31200, 1340, 48000, 4, 7200, 5100, "54%", "1m 09s", 820, 9800, "7.1", 980, 18, 2100, "0.9%", 3, 41000, 6, 20400, 7200, 3600),
      previous: row(33400, 1410, 51000, 5, 7600, 5400, "51%", "1m 14s", 900, 10400, "6.6", 962, 20, 2400, "1.0%", 4, 47000, 8, 21800, 7800, 3800),
    },
    half: {
      current: row(31200, 1340, 48000, 4, 7200, 5100, "54%", "1m 09s", 820, 9800, "7.1", 980, 18, 2100, "0.9%", 3, 41000, 6, 20400, 7200, 3600),
      previous: row(22100, 960, 35000, 3, 5100, 3600, "57%", "1m 02s", 540, 7200, "8.4", 840, 10, 1400, "0.8%", 2, 26000, 3, 14500, 5100, 2500),
    },
  },
};

function row(
  cost: number,
  clicks: number,
  impressions: number,
  conversions: number,
  sessions: number,
  activeUsers: number,
  bounce: string,
  duration: string,
  gscClicks: number,
  gscImpressions: number,
  gscPosition: string,
  followers: number,
  followerGain: number,
  impressionCount: number,
  engagement: string,
  openDeals: number,
  openDealValue: number,
  newContacts: number,
  google: number,
  linkedin: number,
  microsoft: number,
): Slice {
  return {
    cost, clicks, impressions, conversions, sessions, activeUsers, bounce, duration,
    gscClicks, gscImpressions, gscPosition, followers, followerGain, impressionCount,
    engagement, openDeals, openDealValue, newContacts, google, linkedin, microsoft,
  };
}

export function slice(client: ClientId, window: WindowId, which: "current" | "previous"): Slice {
  return book[warehouseId(client)][window][which];
}

/** Precision Quincy contacts created in America/Chicago with original source ORGANIC_SEARCH.
 *  allCurrent / allPrevious count every original source in that same window.
 *  Week is Nov 23–29 against Nov 16–22, 2026. Month is November against October. Half follows the page label: November against August. */
export const organicNewContacts: Record<WindowId, { current: number; previous: number; allCurrent: number; allPrevious: number }> = {
  week: { current: 1, previous: 2, allCurrent: 10, allPrevious: 24 },
  month: { current: 10, previous: 16, allCurrent: 81, allPrevious: 106 },
  half: { current: 9, previous: 1, allCurrent: 75, allPrevious: 14 },
};

export function windowMeta(id: WindowId, client?: ClientId) {
  const base = windows.find((item) => item.id === id) ?? windows[0];
  if (client !== "pq") return base;
  const labels = {
    week: { current: "Week of Nov 23", previous: "Week of Nov 16" },
    month: { current: "November", previous: "October" },
    half: { current: "November", previous: "August" },
  }[id];
  return { ...base, ...labels };
}

export function paidWindow(id: WindowId): WindowId {
  return id === "week" ? "month" : id;
}

export function change(current: number, previous: number): string {
  const diff = current - previous;
  const pct = previous === 0 ? 0 : (diff / previous) * 100;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${money(diff)} · ${sign}${pct.toFixed(1)}%`;
}

export function countChange(current: number, previous: number): string {
  const diff = current - previous;
  const pct = previous === 0 ? 0 : (diff / previous) * 100;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toLocaleString("en-US")} · ${sign}${pct.toFixed(1)}%`;
}

export function divide(part: number, whole: number): number | null {
  if (!whole) return null;
  return part / whole;
}

export function formatPercent(value: number | null): string {
  if (value === null) return "—";
  return `${(value * 100).toFixed(2)}%`;
}

export function formatCents(value: number | null): string {
  if (value === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function percentChange(current: number | null, previous: number | null): string {
  if (current === null || previous === null) return "—";
  const points = (current - previous) * 100;
  const sign = points > 0 ? "+" : "";
  const amount = `${sign}${points.toFixed(2)} pt`;
  if (!previous) return amount;
  const pct = ((current - previous) / previous) * 100;
  const pctSign = pct > 0 ? "+" : "";
  return `${amount} · ${pctSign}${pct.toFixed(1)}%`;
}

export function centsChange(current: number | null, previous: number | null): string {
  if (current === null || previous === null) return "—";
  const diff = current - previous;
  const amount = diff > 0 ? `+${formatCents(diff)}` : formatCents(diff);
  if (!previous) return amount;
  const pct = (diff / previous) * 100;
  const pctSign = pct > 0 ? "+" : "";
  return `${amount} · ${pctSign}${pct.toFixed(1)}%`;
}

export const monthLabels = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

export const monthlyCost: Record<WarehouseId, number[]> = {
  pq: [0, 0, 4822, 5141, 5368, 4923],
  apex: [40200, 43800, 47100, 51000, 54100, 62400],
  northline: [22100, 24000, 26800, 30100, 33400, 31200],
};
