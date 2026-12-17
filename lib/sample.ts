export type ClientId = "pq";
export type WarehouseId = ClientId;

export function warehouseId(id: ClientId): WarehouseId {
  return id;
}

export const clientIds: ClientId[] = ["pq"];

export function isClientId(value: unknown): value is ClientId {
  return typeof value === "string" && (clientIds as string[]).includes(value);
}
export type Audience = "client" | "strategist";

export type Decision = {
  heading: string;
  figure: string;
  detail: string;
  action: string;
  href: string;
};

export type Campaign = {
  platform: "google" | "linkedin" | "microsoft";
  name: string;
  spend: number;
  clicks: number;
  impressions?: number;
  ctr: string;
  cpc: number;
  quotes: number;
  costPerQuote: number;
  contacts?: number;
};

export type SourceRow = {
  source: string;
  loaded: string;
  window: string;
  state: string;
  hold?: boolean;
  note: string;
};

const pqWeeks = ["Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23"];
const pqGoogle = [1482, 2174, 1133, 88, 518, 1098, 1986, 1065];
const pqLinkedin = [0, 0, 0, 0, 0, 0, 0, 0];
const pqMicrosoft = [0, 0, 0, 0, 0, 0, 0, 256];

export const clients: Record<
  ClientId,
  { id: ClientId; name: string; place: string }
> = {
  pq: {
    id: "pq",
    name: "Precision Quincy",
    place: "South Beloit, Illinois",
  },
};

const decisions: Record<WarehouseId, Record<string, Decision>> = {
  pq: {
    "/home": {
      heading: "One Source Is Held",
      figure: "1",
      detail: "Microsoft Advertising is 7 days late.",
      action: "Open sources",
      href: "/sources",
    },
    "/": {
      heading: "Hold Microsoft Advertising",
      figure: "7 days",
      detail: "Do not brief this number until the CSV is replaced.",
      action: "Open the late source",
      href: "/sources",
    },
    "/paid": {
      heading: "Paid Cost This Week",
      figure: "$12,140",
      detail: "Google Ads and LinkedIn Ads arrived Monday. Microsoft Advertising is the late file: $640 from Nov 24, inside this total.",
      action: "Open the late source",
      href: "/sources",
    },
    "/website": {
      heading: "Brief This Landing Page",
      figure: "/industrial-ovens",
      detail: "640 sessions and 4 quote starts in the sample week.",
      action: "Open paid media",
      href: "/paid",
    },
    "/pipeline": {
      heading: "November Created 131 Deals",
      figure: "$1,310,406",
      detail: "None of those 131 is closed won. One deal closed won in November, for $14,024.50, and its analytics source is Offline.",
      action: "Open website",
      href: "/website",
    },
    "/social": {
      heading: "The Company Page Went Quiet",
      figure: "11 days",
      detail: "Last post Nov 20. Follower count is not demand.",
      action: "Open programs",
      href: "/programs",
    },
    "/programs": {
      heading: "Retrofit Program Is Ahead",
      figure: "9 quotes",
      detail: "November goal was 24. Paid media shows 33 quote requests.",
      action: "Open sources",
      href: "/sources",
    },
    "/sources": {
      heading: "Microsoft Advertising Is Still On Hold",
      figure: "7 days",
      detail: "Last manual CSV Nov 24. The other paid sources arrived Monday.",
      action: "Open paid media",
      href: "/paid",
    },
  },
};

export function decisionFor(client: ClientId, path: string): Decision {
  const table = decisions[warehouseId(client)];
  return table[path] ?? table["/"];
}

export function money(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function weeks() {
  return pqWeeks;
}

export function spendSeries(client: ClientId) {
  if (client !== "pq") return null;
  return [
    { name: "Google Ads", color: "#e7eef3", values: pqGoogle },
    { name: "LinkedIn Ads", color: "#6d8a8c", values: pqLinkedin },
    { name: "Microsoft Advertising", color: "#7ec8c3", values: pqMicrosoft },
  ];
}

const pqMonths = ["Aug", "Sep", "Oct", "Nov"];
const pqGoogleMonth = [4822, 5141, 5368, 4667];
const pqLinkedinMonth = [0, 0, 0, 0];
const pqMicrosoftMonth = [0, 0, 0, 256];

export function paidMonths() {
  return pqMonths;
}

export function monthSeries(client: ClientId) {
  if (client !== "pq") return null;
  return [
    { name: "Google Ads", color: "#4285F4", values: pqGoogleMonth },
    { name: "LinkedIn Ads", color: "#0A66C2", values: pqLinkedinMonth },
    { name: "Microsoft Advertising", color: "#0e8f86", values: pqMicrosoftMonth },
  ];
}

export function weekSpend(_client: ClientId) {
  return [
    { channel: "Google Ads", spend: 9200, arrived: "Dec 1, 06:10" },
    { channel: "LinkedIn Ads", spend: 2300, arrived: "Dec 1, 06:22" },
    { channel: "Microsoft Advertising", spend: 640, arrived: "Hold · CSV from Nov 24", hold: true },
  ];
}

export function weekTotal(client: ClientId) {
  return weekSpend(client).reduce((sum, row) => sum + row.spend, 0);
}

export const pqCampaigns: Campaign[] = [
  { platform: "google", name: "WG-Oven Sales", spend: 2314.36, clicks: 181, impressions: 2639, ctr: "6.9%", cpc: 12.79, quotes: 14, costPerQuote: 165.31, contacts: 158 },
  { platform: "google", name: "WG-Ovens By Type", spend: 1142.35, clicks: 156, impressions: 2392, ctr: "6.5%", cpc: 7.32, quotes: 0, costPerQuote: 0, contacts: 126 },
  { platform: "google", name: "WG-Ovens By Industry", spend: 619.47, clicks: 50, impressions: 798, ctr: "6.3%", cpc: 12.39, quotes: 7, costPerQuote: 88.5, contacts: 37 },
  { platform: "google", name: "WG-Oven Sales-DSA", spend: 508.02, clicks: 73, impressions: 1195, ctr: "6.1%", cpc: 6.96, quotes: 2, costPerQuote: 254.01, contacts: 64 },
  { platform: "google", name: "WG-Branding", spend: 277.43, clicks: 45, impressions: 160, ctr: "28.1%", cpc: 6.17, quotes: 4, costPerQuote: 69.36, contacts: 35 },
  { platform: "google", name: "search | brand", spend: 0, clicks: 0, impressions: 0, ctr: "—", cpc: 0, quotes: 0, costPerQuote: 0, contacts: 7 },
  { platform: "microsoft", name: "WG-Oven Sales", spend: 1384.43, clicks: 475, impressions: 13078, ctr: "3.6%", cpc: 2.91, quotes: 12, costPerQuote: 115.37, contacts: 375 },
  { platform: "microsoft", name: "WG-Ovens By Industry", spend: 552.72, clicks: 166, impressions: 4526, ctr: "3.7%", cpc: 3.33, quotes: 14, costPerQuote: 39.48, contacts: 141 },
  { platform: "microsoft", name: "WG-Branding", spend: 433.37, clicks: 164, impressions: 4757, ctr: "3.4%", cpc: 2.64, quotes: 16, costPerQuote: 27.09, contacts: 145 },
  { platform: "microsoft", name: "WG-Ovens By Type", spend: 279.36, clicks: 135, impressions: 5000, ctr: "2.7%", cpc: 2.07, quotes: 8, costPerQuote: 34.92, contacts: 111 },
  { platform: "microsoft", name: "WG-Oven Sales-DSA", spend: 251.68, clicks: 63, impressions: 2161, ctr: "2.9%", cpc: 3.99, quotes: 0, costPerQuote: 0, contacts: 57 },
  { platform: "microsoft", name: "search | sales", spend: 0, clicks: 0, impressions: 0, ctr: "—", cpc: 0, quotes: 0, costPerQuote: 0, contacts: 2 },
];

export function campaignsFor(_client: ClientId): Campaign[] {
  return pqCampaigns;
}

export function sourcesFor(_client: ClientId): SourceRow[] {
  return [
    { source: "Google Ads", loaded: "Nov 2–30", window: "Daily", state: "Current", note: "November has no rows on Nov 1." },
    { source: "LinkedIn Ads", loaded: "Account only", window: "None", state: "No analytics rows", hold: true, note: "The Precision Quincy account is active. The analytics table is empty." },
    { source: "Microsoft Advertising", loaded: "Nov 1–30", window: "API", state: "Current", note: "Full November from the Microsoft Advertising API." },
    { source: "Google Analytics 4", loaded: "Dec 1, 06:40", window: "Weekly", state: "Current", note: "Arrived Monday." },
    { source: "Google Search Console", loaded: "Dec 1, 06:44", window: "Weekly", state: "Current", note: "Arrived Monday." },
    { source: "HubSpot", loaded: "Dec 1, 05:55", window: "Weekly", state: "Current", note: "Arrived Monday." },
    { source: "LinkedIn Pages (organic)", loaded: "Nov 30", window: "Weekly", state: "Current", note: "Inside the week." },
    { source: "Semrush", loaded: "Nov 24", window: "Weekly", state: "Current", note: "Estimates, not Google Analytics 4." },
    { source: "Screaming Frog SEO Spider", loaded: "Nov 18", window: "Crawl", state: "13 days old", note: "Older than the weekly sources. Use it as a crawl note, not as this week’s traffic." },
    { source: "Bing Webmaster", loaded: "Nov 24", window: "Weekly", state: "Thin sample", note: "The sample file is too small to brief." },
    { source: "Google Tag Manager", loaded: "Container on file", window: "Version", state: "Current", note: "No performance figure." },
  ];
}

export const landingPages = [
  { path: "/industrial-ovens", sessions: 640, starts: 4 },
  { path: "/", sessions: 520, starts: 1 },
  { path: "/retrofits", sessions: 410, starts: 3 },
  { path: "/heat-treating", sessions: 280, starts: 2 },
];

export const queries = [
  { query: "batch oven", impressions: 1240, clicks: 86, position: "6.2" },
  { query: "precision quincy", impressions: 2100, clicks: 310, position: "1.4" },
  { query: "conveyor oven", impressions: 980, clicks: 54, position: "8.1" },
  { query: "industrial oven manufacturer", impressions: 760, clicks: 41, position: "5.4" },
];

export const channels = [
  { name: "Organic search", sessions: 1420 },
  { name: "Paid", sessions: 980 },
  { name: "Direct", sessions: 480 },
  { name: "Referral", sessions: 300 },
];

export const deals = [
  { company: "Sample Foundry Co", deal: "Retrofit Quote", owner: "A. Nguyen", touch: "Nov 17", stage: "Proposal" },
  { company: "Harbor Heat Treating", deal: "Conveyor Line", owner: "M. Ellis", touch: "Nov 12", stage: "Qualification" },
  { company: "Red Oak Composites", deal: "Batch Oven", owner: "A. Nguyen", touch: "Nov 10", stage: "Discovery" },
  { company: "Kiln and Co", deal: "Aftermarket Parts", owner: "S. Patel", touch: "Nov 3", stage: "Proposal" },
];

export const posts = [
  { date: "Nov 20", title: "Heat Treating A 40-Foot Batch Oven", impressions: 2140, reactions: 36 },
  { date: "Nov 13", title: "Retrofit Before Replacement", impressions: 1880, reactions: 29 },
  { date: "Nov 6", title: "South Beloit Shop Floor", impressions: 1540, reactions: 22 },
];
