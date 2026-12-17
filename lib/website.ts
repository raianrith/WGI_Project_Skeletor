import { leadContacts, leadDeals, leadsTo } from "./lead-conversion-data";
import { dealsTo } from "./lead-conversion";
import { periodBuckets, type Bucket } from "./period-buckets";
import { longDate, type Grain, type Span as PeriodSpan } from "./spans";

export { leadsTo as contactsTo, dealsTo };

export type Channel = "organic" | "paid" | "ai" | "referral" | "direct";

export type WebsiteData = {
  site: string;
  spamHost: string | null;
  webFrom: string;
  webTo: string;
  googleFrom: string;
  googleTo: string;
  crawledOn: string | null;
  crawlRows: number;
  crawlRedirects: number;
  crawlBroken: number;
  spamFrom: string | null;
  domainMove: string | null;
  // [date, channel, sessions, engaged sessions]
  webTraffic: [string, Channel, number, number][];
  // [date, site page views, spam page views]
  webViews: [string, number, number][];
  // [date, HubSpot form submissions, phone number clicks, file downloads]
  webEvents: [string, number, number, number][];
  webPaths: string[];
  webTitles: Record<string, string>;
  // [date, path index, page views]
  webPageViews: [string, number, number][];
  // [date, path index, Google clicks, Google impressions]
  webPageSearch: [string, number, number, number][];
  // [path, status code, response seconds, has meta description, title length, H1 count, words, unique inlinks]
  crawlPages: [string, number, number, boolean, number, number, number, number][];
  // [image path, size in KB]
  crawlImages: [string, number][];
};

export type Span = { from: string; to: string };

export const channelOrder: Channel[] = ["organic", "paid", "ai", "referral", "direct"];
export const channelName: Record<Channel, string> = {
  organic: "Organic search",
  paid: "Paid search",
  ai: "AI assistants",
  referral: "Referral and other",
  direct: "Direct",
};

export type ChannelStat = { id: Channel; sessions: number; engaged: number; before: number | null };
export type PageStat = { path: string; name: string; views: number; before: number | null; clicks: number; impressions: number };
export type GroupStat = { id: string; name: string; views: number; pages: number };
export type SourceStat = { id: Channel; contacts: number; deals: number; amount: number; won: number };
export type WebPoint = Omit<Bucket, "span"> & { engaged: Record<Channel, number>; total: number; forms: number };
export type Fix = { id: string; issue: string; pages: number; why: string; example: string | null };

function clip(span: Span, start: string, end: string) {
  const from = span.from < start ? start : span.from;
  const to = span.to > end ? end : span.to;
  return from <= to ? { from, to } : null;
}

function within(date: string | null, span: Span | null) {
  return Boolean(date && span) && date! >= span!.from && date! <= span!.to;
}

const formContact = (row: (typeof leadContacts)[number]) => row[2] !== "sales" && row[2] !== "none";

function hubspotForms(span: Span | null) {
  const rows = span ? leadContacts.filter((row) => within(row[0], span) && formContact(row)) : [];
  return { contacts: rows.length, quotes: rows.filter((row) => row[2] === "quote").length };
}

const groups: { id: string; name: string; test: (path: string) => boolean }[] = [
  { id: "home", name: "Home page", test: (path) => path === "/" },
  { id: "ask", name: "Quote and contact pages", test: (path) => /^\/(contact|request-a-quote|thank-you)/.test(path) },
  { id: "ads", name: "Ad landing pages", test: (path) => path.endsWith("-ads") },
  { id: "ovens", name: "Oven and industry pages", test: (path) => /^\/(industrial-|industries|retrofit|services)/.test(path) },
  { id: "proof", name: "Projects and resources", test: (path) => /^\/(past-projects-library|resources|case-studies)/.test(path) },
  { id: "company", name: "Company and careers", test: () => true },
];

const online = new Set<string>(channelOrder);

function pipeline(span: Span | null) {
  const contacts = span ? leadContacts.filter((row) => within(row[0], span) && online.has(row[1])) : [];
  const deals = span ? leadDeals.filter(([made, , , contact]) => within(made, span) && online.has(leadContacts[contact][1])) : [];
  const all = span ? leadDeals.filter(([made]) => within(made, span)) : [];
  const money = (rows: typeof leadDeals) => Math.round(rows.reduce((sum, row) => sum + row[1], 0));
  const won = deals.filter((row) => row[2] === "won");
  const bySource = channelOrder.map((id): SourceStat => {
    const mine = deals.filter(([, , , contact]) => leadContacts[contact][1] === id);
    return {
      id,
      contacts: contacts.filter((row) => row[1] === id).length,
      deals: mine.length,
      amount: money(mine),
      won: mine.filter((row) => row[2] === "won").length,
    };
  });
  return {
    contacts: contacts.length,
    deals: deals.length,
    allDeals: all.length,
    amount: money(deals),
    unpriced: deals.filter((row) => !row[1]).length,
    won: won.length,
    wonAmount: money(won),
    open: deals.filter((row) => row[2] === "open").length,
    bySource: bySource.filter((row) => row.contacts || row.deals),
  };
}

const median = (values: number[]) => {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};


const windowSize = 18;

export function websiteModel(data: WebsiteData) {
  const { webTraffic, webViews, webEvents, webPaths, webTitles, webPageViews, webPageSearch, crawlPages, crawlImages, crawlRedirects, crawlBroken, googleFrom, googleTo, webFrom, webTo } = data;

  function pageName(path: string) {
    if (path === "/") return "Home page";
    if (webTitles[path]) return webTitles[path];
    const ad = path.match(/^\/([a-z-]+)-ads$/);
    if (ad) return `Ad landing page: ${ad[1].replace(/-/g, " ")}`;
    return path;
  }

  function traffic(span: Span | null) {
    const rows = new Map<Channel, { sessions: number; engaged: number }>(channelOrder.map((id) => [id, { sessions: 0, engaged: 0 }]));
    for (const [date, channel, sessions, engaged] of webTraffic) {
      if (!within(date, span)) continue;
      const row = rows.get(channel)!;
      row.sessions += sessions;
      row.engaged += engaged;
    }
    let views = 0;
    let spam = 0;
    for (const [date, pq, junk] of webViews) {
      if (!within(date, span)) continue;
      views += pq;
      spam += junk;
    }
    const engaged = [...rows.values()].reduce((sum, row) => sum + row.engaged, 0);
    const sessions = [...rows.values()].reduce((sum, row) => sum + row.sessions, 0);
    return { rows, engaged, sessions, views, spam };
  }

  function actions(span: Span | null) {
    let forms = 0;
    let phone = 0;
    let downloads = 0;
    for (const [date, form, call, file] of webEvents) {
      if (!within(date, span)) continue;
      forms += form;
      phone += call;
      downloads += file;
    }
    return { forms, phone, downloads };
  }

  function pageViews(span: Span | null) {
    const views = new Map<number, number>();
    for (const [date, index, count] of webPageViews) {
      if (within(date, span)) views.set(index, (views.get(index) ?? 0) + count);
    }
    return views;
  }

  function pageSearch(span: Span | null) {
    const found = new Map<number, { clicks: number; impressions: number }>();
    for (const [date, index, clicks, impressions] of webPageSearch) {
      if (!within(date, span)) continue;
      const row = found.get(index) ?? { clicks: 0, impressions: 0 };
      row.clicks += clicks;
      row.impressions += impressions;
      found.set(index, row);
    }
    return found;
  }

  function pages(span: Span | null, previousSpan: Span | null) {
    const now = pageViews(span);
    const then = previousSpan ? pageViews(previousSpan) : null;
    const googleSpan = span ? clip(span, googleFrom, googleTo) : null;
    const search = pageSearch(googleSpan);
    const tracked = [...now.values()].reduce((sum, value) => sum + value, 0);
    const list: PageStat[] = [...now.entries()]
      .map(([index, views]) => ({
        path: webPaths[index],
        name: pageName(webPaths[index]),
        views,
        before: then ? then.get(index) ?? 0 : null,
        clicks: search.get(index)?.clicks ?? 0,
        impressions: search.get(index)?.impressions ?? 0,
      }))
      .sort((left, right) => right.views - left.views);
    const grouped = groups.map((group): GroupStat => ({ id: group.id, name: group.name, views: 0, pages: 0 }));
    for (const row of list) {
      const at = groups.findIndex((group) => group.test(row.path));
      grouped[at].views += row.views;
      grouped[at].pages += 1;
    }
    return { list: list.slice(0, 12), groups: grouped.filter((group) => group.pages), tracked, googleSpan };
  }

  function crawl() {
    const html = crawlPages;
    const seen = new Map<number, number>();
    for (const [, index, , impressions] of webPageSearch) seen.set(index, (seen.get(index) ?? 0) + impressions);
    const unseen = html.filter(([path]) => {
      const index = webPaths.indexOf(path);
      return index < 0 || !seen.get(index);
    });
    const slow = html.filter((row) => row[2] > 1).sort((left, right) => right[2] - left[2]);
    const noMeta = html.filter((row) => !row[3]);
    const longTitle = html.filter((row) => row[4] > 60);
    const twoH1 = html.filter((row) => row[5] > 1);
    const noH1 = html.filter((row) => row[5] === 0);
    const thin = html.filter((row) => row[6] < 300);
    const example = (rows: typeof html) => (rows.length ? rows[0][0] : null);
    const fixes: Fix[] = [
      { id: "slow", issue: "Slow server response", pages: slow.length, why: "Pages that take over a second to start loading lose impatient visitors, especially on phones.", example: example(slow) },
      { id: "images", issue: "Oversized images", pages: crawlImages.length, why: `Images over 300 KB slow every page they appear on. The largest is ${crawlImages[0]?.[1].toLocaleString("en-US") ?? 0} KB.`, example: crawlImages[0]?.[0] ?? null },
      { id: "meta", issue: "Missing meta description", pages: noMeta.length, why: "Google writes its own snippet instead, which usually earns fewer clicks.", example: example(noMeta) },
      { id: "title", issue: "Title longer than 60 characters", pages: longTitle.length, why: "Google cuts long titles off in results, hiding the end of the message.", example: example(longTitle) },
      { id: "thin", issue: "Under 300 words", pages: thin.length, why: "Thin pages give Google and buyers little to go on.", example: example(thin) },
      { id: "h1", issue: "More than one main heading", pages: twoH1.length, why: "Two H1 headings blur what the page is about.", example: example(twoH1) },
      { id: "noh1", issue: "No main heading", pages: noH1.length, why: "Every page needs one H1 that says what it covers.", example: example(noH1) },
      { id: "unseen", issue: "No Google impressions", pages: unseen.length, why: `Crawled pages that never appeared in Google results between ${longDate(googleFrom)} and ${longDate(googleTo)}.`, example: example(unseen) },
    ].filter((fix) => fix.pages > 0);
    return {
      pages: html.length,
      answering: html.filter((row) => row[1] === 200).length,
      redirects: crawlRedirects,
      broken: crawlBroken,
      slow: slow.length,
      medianSeconds: median(html.map((row) => row[2])),
      inGoogle: html.length - unseen.length,
      fixes,
    };
  }

  const crawlSummary = crawl();


  function webView(current: Span, previous: Span) {
    const span = clip(current, webFrom, webTo);
    const comparable = previous.from >= webFrom;
    const previousSpan = comparable ? clip(previous, webFrom, webTo) : null;
    const leadSpan = clip(current, webFrom, leadsTo);
    const previousLeadSpan = comparable ? clip(previous, webFrom, leadsTo) : null;
    const dealSpan = clip(current, webFrom, dealsTo);
    const previousDealSpan = comparable ? clip(previous, webFrom, dealsTo) : null;
    const now = traffic(span);
    const then = previousSpan ? traffic(previousSpan) : null;
    const channels: ChannelStat[] = channelOrder.map((id) => ({
      id,
      sessions: now.rows.get(id)!.sessions,
      engaged: now.rows.get(id)!.engaged,
      before: then ? then.rows.get(id)!.engaged : null,
    }));
    return {
      span,
      previousSpan,
      crawl: crawlSummary,
      traffic: { now, then, channels },
      actions: { now: actions(span), then: previousSpan ? actions(previousSpan) : null },
      hubspot: { span: leadSpan, now: hubspotForms(leadSpan), then: previousLeadSpan ? hubspotForms(previousLeadSpan) : null },
      pages: pages(span, previousSpan),
      pipeline: { span: dealSpan, now: pipeline(dealSpan), then: previousDealSpan ? pipeline(previousDealSpan) : null },
    };
  }

  function webSeries(grain: Grain, current: PeriodSpan): { grain: Exclude<Grain, "custom">; points: WebPoint[]; trimmed: boolean } {
    const series = periodBuckets(grain, current, webFrom, webTo, "GA4");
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
      points: buckets.map(({ span: _span, ...bucket }) => {
        const engaged = Object.fromEntries(channelOrder.map((id) => [id, 0])) as Record<Channel, number>;
        let forms = 0;
        for (const [date, channel, , count] of webTraffic) {
          if (date >= bucket.from && date <= bucket.to) engaged[channel] += count;
        }
        for (const [date, count] of webEvents) {
          if (date >= bucket.from && date <= bucket.to) forms += count;
        }
        return { ...bucket, engaged, forms, total: channelOrder.reduce((sum, id) => sum + engaged[id], 0) };
      }),
    };
  }

  const all = webView({ from: webFrom, to: webTo }, { from: webFrom, to: webFrom });
  return { ...data, pageName, webView, webSeries, all };
}

export type WebsiteModel = ReturnType<typeof websiteModel>;
export type WebView = WebsiteModel["all"];
