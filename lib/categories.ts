import { change, countChange, monthLabels, monthlyCost, slice, type WindowId } from "./history";
import { clients, money, warehouseId, type ClientId, type WarehouseId } from "./sample";

export type SectionId = "paid" | "search" | "website" | "social" | "pipeline";

export const summarySections: { id: SectionId; title: string; lede: string; href: string; link: string }[] = [
  {
    id: "paid",
    title: "Paid Media",
    lede: "Google Ads, Microsoft Advertising, and LinkedIn Ads.",
    href: "/paid",
    link: "Open paid media",
  },
  {
    id: "search",
    title: "Search And SEO",
    lede: "Google Search Console, Semrush estimates, and the Screaming Frog crawl. Semrush is not Google Analytics 4.",
    href: "/website",
    link: "Open website",
  },
  {
    id: "website",
    title: "Website",
    lede: "Google Analytics 4. Sessions here are not the paid click count.",
    href: "/website",
    link: "Open website",
  },
  {
    id: "social",
    title: "Social",
    lede: "LinkedIn Pages (organic). This is the company page, not LinkedIn Ads.",
    href: "/social",
    link: "Open social",
  },
  {
    id: "pipeline",
    title: "Pipeline",
    lede: "HubSpot. Number of Sessions is HubSpot’s web analytics, not Google Analytics 4.",
    href: "/pipeline",
    link: "Open pipeline",
  },
];

type Side = {
  clicks: number;
  impressions: number;
  conversions: number;
  share: string;
  leads: number;
};

type SearchExtra = { traffic: number; keywords: number; improved: number };
type SiteExtra = { keyEvents: number; hubspotSessions: number };
type SocialExtra = { likes: number; clicks: number };

const paid: Record<WarehouseId, Record<WindowId, { current: [Side, Side, Side]; previous: [Side, Side, Side] }>> = {
  pq: {
    week: {
      current: [side(85, 1523, 2, "", 0), side(0, 0, 0, "", 0), side(90, 2597, 2, "", 0)],
      previous: [side(198, 2929, 12, "", 0), side(0, 0, 0, "", 0), side(0, 0, 0, "", 0)],
    },
    month: {
      current: [side(490, 6967, 25, "", 0), side(0, 0, 0, "", 0), side(90, 2597, 2, "", 0)],
      previous: [side(663, 9090, 41, "", 0), side(0, 0, 0, "", 0), side(0, 0, 0, "", 0)],
    },
    half: {
      current: [side(490, 6967, 25, "", 0), side(0, 0, 0, "", 0), side(90, 2597, 2, "", 0)],
      previous: [side(346, 5637, 29, "", 0), side(0, 0, 0, "", 0), side(0, 0, 0, "", 0)],
    },
  },
  apex: {
    week: {
      current: [side(460, 15200, 2, "58%", 0), side(120, 18000, 1, "", 2), side(130, 5400, 0, "47%", 0)],
      previous: [side(430, 14100, 1, "57%", 0), side(110, 16400, 1, "", 1), side(120, 5000, 0, "46%", 0)],
    },
    month: {
      current: [side(1620, 54000, 7, "61%", 0), side(420, 62000, 3, "", 4), side(440, 18000, 1, "46%", 0)],
      previous: [side(1450, 48000, 6, "58%", 0), side(370, 54000, 2, "", 3), side(390, 16000, 1, "45%", 0)],
    },
    half: {
      current: [side(1620, 54000, 7, "61%", 0), side(420, 62000, 3, "", 4), side(440, 18000, 1, "46%", 0)],
      previous: [side(1100, 36000, 4, "52%", 0), side(280, 40000, 1, "", 2), side(300, 12000, 1, "40%", 0)],
    },
  },
  northline: {
    week: {
      current: [side(250, 8200, 1, "49%", 0), side(70, 11000, 0, "", 1), side(78, 3600, 0, "33%", 0)],
      previous: [side(270, 8800, 1, "50%", 0), side(74, 11600, 1, "", 1), side(76, 3500, 0, "34%", 0)],
    },
    month: {
      current: [side(860, 28000, 3, "51%", 0), side(230, 34000, 1, "", 2), side(250, 11000, 0, "35%", 0)],
      previous: [side(900, 30000, 3, "52%", 0), side(250, 36000, 1, "", 2), side(260, 11500, 1, "36%", 0)],
    },
    half: {
      current: [side(860, 28000, 3, "51%", 0), side(230, 34000, 1, "", 2), side(250, 11000, 0, "35%", 0)],
      previous: [side(620, 20000, 2, "44%", 0), side(160, 24000, 1, "", 1), side(180, 8000, 0, "30%", 0)],
    },
  },
};

const searchExtra: Record<WarehouseId, Record<WindowId, { current: SearchExtra; previous: SearchExtra }>> = {
  pq: {
    week: { current: extra(980, 420, 18), previous: extra(910, 414, 11) },
    month: { current: extra(4100, 420, 64), previous: extra(3680, 390, 41) },
    half: { current: extra(4100, 420, 64), previous: extra(2400, 310, 22) },
  },
  apex: {
    week: { current: extra(740, 260, 9), previous: extra(700, 255, 6) },
    month: { current: extra(2860, 260, 28), previous: extra(2510, 240, 19) },
    half: { current: extra(2860, 260, 28), previous: extra(1640, 190, 8) },
  },
  northline: {
    week: { current: extra(310, 140, 4), previous: extra(340, 142, 5) },
    month: { current: extra(1180, 140, 12), previous: extra(1320, 148, 16) },
    half: { current: extra(1180, 140, 12), previous: extra(760, 110, 6) },
  },
};

const siteExtra: Record<WarehouseId, Record<WindowId, { current: SiteExtra; previous: SiteExtra }>> = {
  pq: {
    week: { current: site(10, 640), previous: site(8, 580) },
    month: { current: site(38, 2480), previous: site(31, 2100) },
    half: { current: site(38, 2480), previous: site(16, 1400) },
  },
  apex: {
    week: { current: site(6, 420), previous: site(4, 390) },
    month: { current: site(18, 1560), previous: site(14, 1320) },
    half: { current: site(18, 1560), previous: site(8, 880) },
  },
  northline: {
    week: { current: site(2, 180), previous: site(3, 210) },
    month: { current: site(7, 690), previous: site(9, 740) },
    half: { current: site(7, 690), previous: site(4, 410) },
  },
};

const socialExtra: Record<WarehouseId, Record<WindowId, { current: SocialExtra; previous: SocialExtra }>> = {
  pq: {
    week: { current: social(22, 48), previous: social(41, 70) },
    month: { current: social(140, 310), previous: social(160, 340) },
    half: { current: social(140, 310), previous: social(90, 180) },
  },
  apex: {
    week: { current: social(14, 30), previous: social(11, 26) },
    month: { current: social(52, 110), previous: social(44, 96) },
    half: { current: social(52, 110), previous: social(28, 60) },
  },
  northline: {
    week: { current: social(6, 12), previous: social(8, 16) },
    month: { current: social(22, 48), previous: social(26, 55) },
    half: { current: social(22, 48), previous: social(14, 30) },
  },
};

const crawlMissing: Record<WarehouseId, { current: number; previous: number }> = {
  pq: { current: 12, previous: 15 },
  apex: { current: 4, previous: 6 },
  northline: { current: 9, previous: 9 },
};

const pqMonthCost = {
  "Google Ads · Cost micros": [0, 0, 4822, 5141, 5368, 4862],
  "LinkedIn Ads · Cost in local currency": [0, 0, 0, 0, 0, 0],
  "Microsoft Advertising · Spend": [0, 0, 0, 0, 0, 2902],
};

export type DetailRow = {
  name: string;
  field: string;
  current: string;
  previous: string;
  delta: string;
  hold?: boolean;
};

export function detailRows(client: ClientId, window: WindowId, section: SectionId): DetailRow[] {
  const now = slice(client, window, "current");
  const then = slice(client, window, "previous");
  const paidNow = paid[warehouseId(client)][window].current;
  const paidThen = paid[warehouseId(client)][window].previous;
  const costs = [now.google, now.linkedin, now.microsoft];
  const prevCosts = [then.google, then.linkedin, then.microsoft];
  const holdPaid = client === "pq";
  const holdPipe = client === "northline";

  if (section === "paid") {
    return [
      metric("Cost", "Google Ads · Cost Micros", money(costs[0]), money(prevCosts[0]), change(costs[0], prevCosts[0])),
      metric("Clicks", "Google Ads · Clicks", num(paidNow[0].clicks), num(paidThen[0].clicks), countChange(paidNow[0].clicks, paidThen[0].clicks)),
      metric("Conversions", "Google Ads · Conversions", String(paidNow[0].conversions), String(paidThen[0].conversions), countChange(paidNow[0].conversions, paidThen[0].conversions)),
      metric("Search Impression Share", "Google Ads · Search Impression Share", paidNow[0].share, paidThen[0].share, pointChange(paidNow[0].share, paidThen[0].share)),
      metric("Spend", "Microsoft Advertising · Spend", money(costs[2]), money(prevCosts[2]), change(costs[2], prevCosts[2]), holdPaid),
      metric("Clicks", "Microsoft Advertising · Clicks", num(paidNow[2].clicks), num(paidThen[2].clicks), countChange(paidNow[2].clicks, paidThen[2].clicks), holdPaid),
      metric("Conversions", "Microsoft Advertising · Conversions", String(paidNow[2].conversions), String(paidThen[2].conversions), countChange(paidNow[2].conversions, paidThen[2].conversions), holdPaid),
      metric("Impression Share Percent", "Microsoft Advertising · Impression Share Percent", paidNow[2].share, paidThen[2].share, pointChange(paidNow[2].share, paidThen[2].share), holdPaid),
      metric("Cost In Local Currency", "LinkedIn Ads · Cost In Local Currency", money(costs[1]), money(prevCosts[1]), change(costs[1], prevCosts[1])),
      metric("Clicks", "LinkedIn Ads · Clicks", num(paidNow[1].clicks), num(paidThen[1].clicks), countChange(paidNow[1].clicks, paidThen[1].clicks)),
      metric("External Website Conversions", "LinkedIn Ads · External Website Conversions", String(paidNow[1].conversions), String(paidThen[1].conversions), countChange(paidNow[1].conversions, paidThen[1].conversions)),
      metric("One Click Leads", "LinkedIn Ads · One Click Leads", String(paidNow[1].leads), String(paidThen[1].leads), countChange(paidNow[1].leads, paidThen[1].leads)),
    ];
  }

  if (section === "search") {
    const semNow = searchExtra[warehouseId(client)][window].current;
    const semThen = searchExtra[warehouseId(client)][window].previous;
    const crawl = crawlMissing[warehouseId(client)];
    return [
      metric("Clicks", "Google Search Console · Clicks", num(now.gscClicks), num(then.gscClicks), countChange(now.gscClicks, then.gscClicks)),
      metric("Impressions", "Google Search Console · Impressions", num(now.gscImpressions), num(then.gscImpressions), countChange(now.gscImpressions, then.gscImpressions)),
      metric("CTR", "Google Search Console · CTR", rate(now.gscClicks, now.gscImpressions), rate(then.gscClicks, then.gscImpressions), "—"),
      metric("Average Position", "Google Search Console · Average Position", now.gscPosition, then.gscPosition, pointChange(now.gscPosition, then.gscPosition)),
      metric("Organic Traffic", "Semrush · Organic Traffic", num(semNow.traffic), num(semThen.traffic), countChange(semNow.traffic, semThen.traffic)),
      metric("Organic Keywords", "Semrush · Organic Keywords", num(semNow.keywords), num(semThen.keywords), countChange(semNow.keywords, semThen.keywords)),
      metric("Organic Positions Improved", "Semrush · Organic Positions Improved", num(semNow.improved), num(semThen.improved), countChange(semNow.improved, semThen.improved)),
      metric("Meta Description 1", "Screaming Frog SEO Spider · Pages Missing It", String(crawl.current), String(crawl.previous), countChange(crawl.current, crawl.previous), client === "pq"),
    ];
  }

  if (section === "website") {
    const siteNow = siteExtra[warehouseId(client)][window].current;
    const siteThen = siteExtra[warehouseId(client)][window].previous;
    return [
      metric("Sessions", "Google Analytics 4 · Sessions", num(now.sessions), num(then.sessions), countChange(now.sessions, then.sessions)),
      metric("Active Users", "Google Analytics 4 · Active Users", num(now.activeUsers), num(then.activeUsers), countChange(now.activeUsers, then.activeUsers)),
      metric("Bounce Rate", "Google Analytics 4 · Bounce Rate", now.bounce, then.bounce, pointChange(now.bounce, then.bounce)),
      metric("Average Session Duration", "Google Analytics 4 · Average Session Duration", now.duration, then.duration, "—"),
      metric("Key Events", "Google Analytics 4 · Key Events", String(siteNow.keyEvents), String(siteThen.keyEvents), countChange(siteNow.keyEvents, siteThen.keyEvents)),
    ];
  }

  if (section === "social") {
    const socNow = socialExtra[warehouseId(client)][window].current;
    const socThen = socialExtra[warehouseId(client)][window].previous;
    return [
      metric("Organic Follower Count", "LinkedIn Pages (organic) · Organic Follower Count", num(now.followers), num(then.followers), countChange(now.followers, then.followers)),
      metric("Organic Follower Gain", "LinkedIn Pages (organic) · Organic Follower Gain", String(now.followerGain), String(then.followerGain), countChange(now.followerGain, then.followerGain)),
      metric("Impression Count", "LinkedIn Pages (organic) · Impression Count", num(now.impressionCount), num(then.impressionCount), countChange(now.impressionCount, then.impressionCount)),
      metric("Engagement", "LinkedIn Pages (organic) · Engagement", now.engagement, then.engagement, "—"),
      metric("Like Count", "LinkedIn Pages (organic) · Like Count", num(socNow.likes), num(socThen.likes), countChange(socNow.likes, socThen.likes)),
      metric("Click Count", "LinkedIn Pages (organic) · Click Count", num(socNow.clicks), num(socThen.clicks), countChange(socNow.clicks, socThen.clicks)),
    ];
  }

  const siteNow = siteExtra[warehouseId(client)][window].current;
  const siteThen = siteExtra[warehouseId(client)][window].previous;
  return [
    metric("Number Of Open Deals", "HubSpot · Number Of Open Deals", String(now.openDeals), String(then.openDeals), countChange(now.openDeals, then.openDeals), holdPipe),
    metric("Total Open Deal Value", "HubSpot · Total Open Deal Value", money(now.openDealValue), money(then.openDealValue), change(now.openDealValue, then.openDealValue), holdPipe),
    metric("New Contacts First Touch", "HubSpot · New Contacts First Touch", String(now.newContacts), String(then.newContacts), countChange(now.newContacts, then.newContacts), holdPipe),
    metric("Number Of Sessions", "HubSpot · Number Of Sessions", num(siteNow.hubspotSessions), num(siteThen.hubspotSessions), countChange(siteNow.hubspotSessions, siteThen.hubspotSessions), holdPipe),
  ];
}

export type BookRow = {
  id: ClientId;
  values: string[];
  hold?: string;
};

export function bookRows(window: WindowId, section: SectionId): { columns: string[]; rows: BookRow[] } {
  const ids: ClientId[] = ["pq", "apex", "northline"];
  if (section === "paid") {
    return {
      columns: ["Client", "Cost", "Conversions", "Change"],
      rows: ids.map((id) => {
        const now = slice(id, window, "current");
        const then = slice(id, window, "previous");
        return {
          id,
          values: [money(now.cost), String(now.conversions), change(now.cost, then.cost)],
          hold: id === "pq" ? "Microsoft Advertising, 7 days" : undefined,
        };
      }),
    };
  }
  if (section === "search") {
    return {
      columns: ["Client", "Search Clicks", "Average Position", "Organic Traffic"],
      rows: ids.map((id) => {
        const now = slice(id, window, "current");
        const sem = searchExtra[warehouseId(id)][window].current;
        return {
          id,
          values: [num(now.gscClicks), now.gscPosition, num(sem.traffic)],
          hold: id === "pq" ? "Crawl is 13 days old" : undefined,
        };
      }),
    };
  }
  if (section === "website") {
    return {
      columns: ["Client", "Sessions", "Active users", "Bounce rate"],
      rows: ids.map((id) => {
        const now = slice(id, window, "current");
        return { id, values: [num(now.sessions), num(now.activeUsers), now.bounce] };
      }),
    };
  }
  if (section === "social") {
    return {
      columns: ["Client", "Followers", "Impression count", "Engagement"],
      rows: ids.map((id) => {
        const now = slice(id, window, "current");
        return { id, values: [num(now.followers), num(now.impressionCount), now.engagement] };
      }),
    };
  }
  return {
    columns: ["Client", "Open Deals", "Deal Value", "New Contacts"],
    rows: ids.map((id) => {
      const now = slice(id, window, "current");
      return {
        id,
        values: [String(now.openDeals), money(now.openDealValue), String(now.newContacts)],
        hold: id === "northline" ? "HubSpot missed Nov 17" : undefined,
      };
    }),
  };
}

export type PlatformSplit = {
  label: string;
  hold: boolean;
  cost: number;
  costPrev: number;
  clicks: number;
  clicksPrev: number;
  impressions: number;
  impressionsPrev: number;
  conversions: number;
  conversionsPrev: number;
};

export function paidSplit(client: ClientId, window: WindowId): PlatformSplit[] {
  const now = slice(client, window, "current");
  const then = slice(client, window, "previous");
  const current = paid[warehouseId(client)][window].current;
  const previous = paid[warehouseId(client)][window].previous;
  const impressions = share(now.impressions, current.map((item) => item.impressions));
  const impressionsPrev = share(then.impressions, previous.map((item) => item.impressions));
  const labels = ["Google Ads", "LinkedIn Ads", "Microsoft Advertising"] as const;
  const costs: Array<[number, number]> = [
    [now.google, then.google],
    [now.linkedin, then.linkedin],
    [now.microsoft, then.microsoft],
  ];
  return labels.map((label, index) => ({
    label,
    hold: label === "Microsoft Advertising" && client === "pq",
    cost: costs[index][0],
    costPrev: costs[index][1],
    clicks: current[index].clicks,
    clicksPrev: previous[index].clicks,
    impressions: impressions[index],
    impressionsPrev: impressionsPrev[index],
    conversions: current[index].conversions,
    conversionsPrev: previous[index].conversions,
  }));
}

function share(total: number, weights: number[]) {
  const sum = weights.reduce((acc, value) => acc + value, 0);
  if (!sum) return weights.map(() => 0);
  const parts = weights.map((weight) => Math.round((total * weight) / sum));
  parts[parts.length - 1] += total - parts.reduce((acc, value) => acc + value, 0);
  return parts;
}

export function paidMonthRows(client: ClientId): { source: string; values: number[] }[] {
  if (client === "pq") {
    return Object.entries(pqMonthCost).map(([source, values]) => ({ source, values }));
  }
  const now = slice(client, "week", "current");
  const total = now.google + now.linkedin + now.microsoft;
  const names = [
    ["Google Ads · Cost micros", now.google],
    ["LinkedIn Ads · Cost in local currency", now.linkedin],
    ["Microsoft Advertising · Spend", now.microsoft],
  ] as const;
  return names.map(([source, part], index) => ({
    source,
    values: monthlyCost[warehouseId(client)].map((month) => {
      if (index === names.length - 1) {
        const prior = names.slice(0, -1).reduce((sum, [, share]) => sum + Math.round((month * share) / total), 0);
        return month - prior;
      }
      return Math.round((month * part) / total);
    }),
  }));
}

export type BarPoint = {
  label: string;
  note?: string;
  current: number;
  previous: number;
  hold?: boolean;
  money: boolean;
};

const bookIds: ClientId[] = ["pq", "apex", "northline"];

export function clientBars(window: WindowId, section: SectionId): BarPoint[] {
  return bookIds.map((id) => {
    const now = slice(id, window, "current");
    const then = slice(id, window, "previous");
    const label = `${clients[id].name}${clients[id].standIn ? " · stand-in" : ""}`;
    if (section === "paid") {
      return bar(label, now.cost, then.cost, true, id === "pq" ? "Microsoft Advertising, 7 days" : undefined, id === "pq");
    }
    if (section === "search") {
      return bar(
        label,
        now.gscClicks,
        then.gscClicks,
        false,
        `Average position ${now.gscPosition}, was ${then.gscPosition}`,
        id === "pq",
      );
    }
    if (section === "website") {
      return bar(label, now.sessions, then.sessions, false, `Bounce rate ${now.bounce}, was ${then.bounce}`);
    }
    if (section === "social") {
      return bar(label, now.impressionCount, then.impressionCount, false, `${num(now.followers)} followers`);
    }
    return bar(label, now.openDealValue, then.openDealValue, true, id === "northline" ? "HubSpot missed Nov 17" : `${now.openDeals} open deals`, id === "northline");
  });
}

export function sourceBars(client: ClientId, window: WindowId, section: SectionId): BarPoint[] {
  const now = slice(client, window, "current");
  const then = slice(client, window, "previous");
  const holdPaid = client === "pq";
  const holdPipe = client === "northline";
  if (section === "paid") {
    return [
      bar("Google Ads · Cost Micros", now.google, then.google, true),
      bar("LinkedIn Ads · Cost In Local Currency", now.linkedin, then.linkedin, true),
      bar("Microsoft Advertising · Spend", now.microsoft, then.microsoft, true, holdPaid ? "7 days late" : undefined, holdPaid),
    ];
  }
  if (section === "search") {
    const semNow = searchExtra[warehouseId(client)][window].current;
    const semThen = searchExtra[warehouseId(client)][window].previous;
    const crawl = crawlMissing[warehouseId(client)];
    return [
      bar("Google Search Console · Clicks", now.gscClicks, then.gscClicks, false, `Average position ${now.gscPosition}, was ${then.gscPosition}`),
      bar("Semrush · Organic Traffic", semNow.traffic, semThen.traffic, false, "Estimate, not Google Analytics 4"),
      bar("Screaming Frog · Pages Missing Meta Description 1", crawl.current, crawl.previous, false, "Crawl, not this window", client === "pq"),
    ];
  }
  if (section === "website") {
    const siteNow = siteExtra[warehouseId(client)][window].current;
    const siteThen = siteExtra[warehouseId(client)][window].previous;
    return [
      bar("Google Analytics 4 · Sessions", now.sessions, then.sessions, false, `Bounce rate ${now.bounce}, was ${then.bounce}`),
      bar("Google Analytics 4 · Active Users", now.activeUsers, then.activeUsers, false, `Average session duration ${now.duration}`),
      bar("Google Analytics 4 · Key Events", siteNow.keyEvents, siteThen.keyEvents, false),
    ];
  }
  if (section === "social") {
    const socNow = socialExtra[warehouseId(client)][window].current;
    const socThen = socialExtra[warehouseId(client)][window].previous;
    return [
      bar("LinkedIn Pages · Impression Count", now.impressionCount, then.impressionCount, false, `Engagement ${now.engagement}`),
      bar("LinkedIn Pages · Organic Follower Count", now.followers, then.followers, false, `Gain ${now.followerGain}, was ${then.followerGain}`),
      bar("LinkedIn Pages · Like Count", socNow.likes, socThen.likes, false),
    ];
  }
  const siteNow = siteExtra[warehouseId(client)][window].current;
  const siteThen = siteExtra[warehouseId(client)][window].previous;
  return [
    bar("HubSpot · Total Open Deal Value", now.openDealValue, then.openDealValue, true, undefined, holdPipe),
    bar("HubSpot · Number Of Open Deals", now.openDeals, then.openDeals, false, undefined, holdPipe),
    bar("HubSpot · New Contacts First Touch", now.newContacts, then.newContacts, false, undefined, holdPipe),
    bar("HubSpot · Number Of Sessions", siteNow.hubspotSessions, siteThen.hubspotSessions, false, "HubSpot web analytics, not Google Analytics 4", holdPipe),
  ];
}

export function searchWindow(client: ClientId, window: WindowId) {
  return searchExtra[warehouseId(client)][window];
}

export function siteWindow(client: ClientId, window: WindowId) {
  return siteExtra[warehouseId(client)][window];
}

export function crawlWindow(client: ClientId) {
  return crawlMissing[warehouseId(client)];
}

export { monthLabels };

function bar(label: string, current: number, previous: number, moneyValue: boolean, note?: string, hold?: boolean): BarPoint {
  return { label, note, current, previous, hold, money: moneyValue };
}

function side(clicks: number, impressions: number, conversions: number, share: string, leads: number): Side {
  return { clicks, impressions, conversions, share, leads };
}
function extra(traffic: number, keywords: number, improved: number): SearchExtra {
  return { traffic, keywords, improved };
}
function site(keyEvents: number, hubspotSessions: number): SiteExtra {
  return { keyEvents, hubspotSessions };
}
function social(likes: number, clicks: number): SocialExtra {
  return { likes, clicks };
}
function num(value: number) {
  return value.toLocaleString("en-US");
}
function rate(clicks: number, impressions: number) {
  if (!impressions) return "—";
  return `${((clicks / impressions) * 100).toFixed(1)}%`;
}
function pointChange(current: string, previous: string) {
  const diff = Number.parseFloat(current) - Number.parseFloat(previous);
  if (Number.isNaN(diff)) return "—";
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toFixed(1)}`;
}
function metric(name: string, field: string, current: string, previous: string, delta: string, hold?: boolean): DetailRow {
  return { name, field, current, previous, delta, hold };
}
