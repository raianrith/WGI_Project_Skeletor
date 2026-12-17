export type ClientId = "pq" | "apex" | "northline" | "viking";
export type WarehouseId = Exclude<ClientId, "viking">;

export function warehouseId(id: ClientId): WarehouseId {
  return id === "viking" ? "northline" : id;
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
  { id: ClientId; name: string; standIn: boolean; place: string }
> = {
  pq: {
    id: "pq",
    name: "Precision Quincy",
    standIn: false,
    place: "South Beloit, Illinois",
  },
  apex: {
    id: "apex",
    name: "Apex Heat Systems",
    standIn: true,
    place: "Stand-in account",
  },
  northline: {
    id: "northline",
    name: "Northline Composites",
    standIn: true,
    place: "Stand-in account",
  },
  viking: {
    id: "viking",
    name: "Viking Masek",
    standIn: true,
    place: "Stand-in account",
  },
};

const decisions: Record<WarehouseId, Record<string, Decision>> = {
  pq: {
    "/home": {
      heading: "Two Sources Are Held",
      figure: "2",
      detail: "Microsoft Advertising is 7 days late. Northline’s HubSpot pull missed Nov 17. Northline is a stand-in.",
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
  apex: {
    "/home": {
      heading: "Nothing Is Held",
      figure: "Clear",
      detail: "Apex Heat Systems is a stand-in. Every sample source in the book line is current.",
      action: "Open sources",
      href: "/sources",
    },
    "/": {
      heading: "Brief The Week",
      figure: "On time",
      detail: "Nothing is held. Apex Heat Systems is a stand-in, not a Weidert account.",
      action: "Review sources",
      href: "/sources",
    },
    "/paid": {
      heading: "Brief Paid Media",
      figure: "$18,400",
      detail: "Sample spend across the stand-in. No source is late.",
      action: "Review sources",
      href: "/sources",
    },
    "/website": {
      heading: "Brief The Oven Line Page",
      figure: "/ovens",
      detail: "Sample sessions are current through Nov 30.",
      action: "Open paid media",
      href: "/paid",
    },
    "/pipeline": {
      heading: "Pipeline Is Current",
      figure: "Nov 30",
      detail: "HubSpot in this stand-in arrived with the rest of the week.",
      action: "Open programs",
      href: "/programs",
    },
    "/social": {
      heading: "The Page Posted This Week",
      figure: "Nov 28",
      detail: "Sample only. Do not treat it as a live account.",
      action: "Open programs",
      href: "/programs",
    },
    "/programs": {
      heading: "Program Is On The Goal",
      figure: "11 quotes",
      detail: "The stand-in sample shows 11 quote requests against a goal of 10.",
      action: "Open sources",
      href: "/sources",
    },
    "/sources": {
      heading: "Every Source Arrived",
      figure: "Nov 30",
      detail: "Google Analytics 4 is the oldest file in this stand-in, and it is inside the week.",
      action: "Open paid media",
      href: "/paid",
    },
  },
  northline: {
    "/home": {
      heading: "HubSpot Missed The Pull",
      figure: "Nov 17",
      detail: "Northline Composites is a stand-in. Leave its pipeline out of the book until the next load.",
      action: "Open sources",
      href: "/sources",
    },
    "/": {
      heading: "HubSpot Missed The Pull",
      figure: "Nov 17",
      detail: "Do not brief pipeline. Northline Composites is a stand-in, not a Weidert account.",
      action: "Open sources",
      href: "/sources",
    },
    "/paid": {
      heading: "Paid Media Can Be Briefed",
      figure: "$9,250",
      detail: "The missed file is HubSpot, not the ad accounts.",
      action: "Open sources",
      href: "/sources",
    },
    "/website": {
      heading: "Site Traffic Is Current",
      figure: "Nov 30",
      detail: "Do not pair it with pipeline until HubSpot is replaced.",
      action: "Open sources",
      href: "/sources",
    },
    "/pipeline": {
      heading: "Do Not Brief These Deals",
      figure: "Nov 17",
      detail: "The last HubSpot row in this stand-in is Nov 17.",
      action: "Open sources",
      href: "/sources",
    },
    "/social": {
      heading: "Social Can Wait",
      figure: "Hold",
      detail: "Fix the missed HubSpot pull before adding a social story.",
      action: "Open sources",
      href: "/sources",
    },
    "/programs": {
      heading: "Program Story Is Incomplete",
      figure: "4 quotes",
      detail: "Quote requests are in the sample. Pipeline dates are not fresh enough to join them.",
      action: "Open sources",
      href: "/sources",
    },
    "/sources": {
      heading: "HubSpot Missed The Weekly Pull",
      figure: "Nov 17",
      detail: "Leave pipeline out of the client story until the next load.",
      action: "Back To Project Management",
      href: "/projects",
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

export function weekSpend(client: ClientId) {
  if (client === "pq") {
    return [
      { channel: "Google Ads", spend: 9200, arrived: "Dec 1, 06:10" },
      { channel: "LinkedIn Ads", spend: 2300, arrived: "Dec 1, 06:22" },
      { channel: "Microsoft Advertising", spend: 640, arrived: "Hold · CSV from Nov 24", hold: true },
    ];
  }
  if (client === "apex") {
    return [
      { channel: "Google Ads", spend: 12000, arrived: "Nov 30" },
      { channel: "LinkedIn Ads", spend: 4600, arrived: "Nov 30" },
      { channel: "Microsoft Advertising", spend: 1800, arrived: "Nov 30" },
    ];
  }
  return [
    { channel: "Google Ads", spend: 6100, arrived: "Nov 30" },
    { channel: "LinkedIn Ads", spend: 2100, arrived: "Nov 30" },
    { channel: "Microsoft Advertising", spend: 1050, arrived: "Nov 30" },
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

export function campaignsFor(client: ClientId): Campaign[] {
  if (client === "pq") return pqCampaigns;
  if (client === "apex") {
    return [
      { platform: "google", name: "Search · Sample ovens", spend: 12000, clicks: 480, ctr: "3.0%", cpc: 25, quotes: 7, costPerQuote: 1714 },
      { platform: "linkedin", name: "Sponsored · Sample engineers", spend: 4600, clicks: 90, ctr: "0.5%", cpc: 51, quotes: 3, costPerQuote: 1533 },
      { platform: "microsoft", name: "Search · Sample heat", spend: 1800, clicks: 140, ctr: "2.0%", cpc: 13, quotes: 1, costPerQuote: 1800 },
    ];
  }
  return [
    { platform: "google", name: "Search · Sample composites", spend: 6100, clicks: 260, ctr: "2.6%", cpc: 23, quotes: 2, costPerQuote: 3050 },
    { platform: "linkedin", name: "Sponsored · Sample buyers", spend: 2100, clicks: 48, ctr: "0.4%", cpc: 44, quotes: 1, costPerQuote: 2100 },
    { platform: "microsoft", name: "Search · Sample brand", spend: 1050, clicks: 90, ctr: "1.8%", cpc: 12, quotes: 1, costPerQuote: 1050 },
  ];
}

export function sourcesFor(client: ClientId): SourceRow[] {
  if (client === "apex") {
    return [
      { source: "Google Ads", loaded: "Nov 30, 06:12", window: "Weekly", state: "Current", note: "Stand-in file." },
      { source: "LinkedIn Ads", loaded: "Nov 30, 06:18", window: "Weekly", state: "Current", note: "Stand-in file." },
      { source: "Microsoft Advertising", loaded: "Nov 30, 06:20", window: "Weekly", state: "Current", note: "Stand-in file." },
      { source: "Google Analytics 4", loaded: "Nov 30, 06:40", window: "Weekly", state: "Current", note: "Oldest file in this stand-in, still inside the week." },
      { source: "HubSpot", loaded: "Nov 30, 05:50", window: "Weekly", state: "Current", note: "Stand-in file." },
    ];
  }
  if (client === "northline") {
    return [
      { source: "Google Ads", loaded: "Nov 30, 06:10", window: "Weekly", state: "Current", note: "Stand-in file. Safe to brief." },
      { source: "LinkedIn Ads", loaded: "Nov 30, 06:22", window: "Weekly", state: "Current", note: "Stand-in file." },
      { source: "Google Analytics 4", loaded: "Nov 30, 06:40", window: "Weekly", state: "Current", note: "Stand-in file." },
      { source: "HubSpot", loaded: "Nov 17, 04:12", window: "Weekly", state: "Missed", hold: true, note: "Weekly pull did not arrive. Leave pipeline out." },
      { source: "LinkedIn Pages (organic)", loaded: "Nov 30", window: "Weekly", state: "Current", note: "Stand-in file." },
    ];
  }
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
