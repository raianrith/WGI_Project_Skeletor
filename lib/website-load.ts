import type { Channel, WebsiteData } from "./website";
import { martRows, warehouseClient } from "./warehouse";

const topPages = 40;
const largest = (values: string[]) => values.reduce((best, value) => (value > best ? value : best), values[0] ?? "");
const smallest = (values: string[]) => values.reduce((best, value) => (value < best ? value : best), values[0] ?? "");
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Traffic = { day: string; channel: Channel; sessions: number; engaged: number };
type Views = { day: string; site_views: number; spam_views: number };
type Events = { day: string; forms: number; phone: number; downloads: number };
type PageViews = { day: string; path: string; views: number };
type PageSearch = { day: string; path: string; clicks: number; impressions: number };
type CrawlPage = { path: string; kind: "html" | "image"; status_code: number; response_seconds: number | null; has_meta: boolean; title: string; h1: number; words: number; inlinks: number; kb: number };
type Crawl = { crawled_on: string | null; row_count: number | null; redirects: number; broken: number };

export async function loadWebsite(clientId: string): Promise<WebsiteData | null> {
  const [client, traffic, views, events, pageViews, search, crawlRows, crawls] = await Promise.all([
    warehouseClient(clientId),
    martRows<Traffic>(clientId, "wgi_360_web_traffic", "select=day,channel,sessions,engaged&order=day,channel"),
    martRows<Views>(clientId, "wgi_360_web_views", "select=day,site_views,spam_views&order=day"),
    martRows<Events>(clientId, "wgi_360_web_events", "select=day,forms,phone,downloads&order=day"),
    martRows<PageViews>(clientId, "wgi_360_web_page_views", "select=day,path,views&order=day,path"),
    martRows<PageSearch>(clientId, "wgi_360_web_page_search", "select=day,path,clicks,impressions&order=day,path"),
    martRows<CrawlPage>(clientId, "wgi_360_web_crawl_pages", "select=path,kind,status_code,response_seconds,has_meta,title,h1,words,inlinks,kb&order=path,id"),
    martRows<Crawl>(clientId, "wgi_360_web_crawls", "select=crawled_on,row_count,redirects,broken"),
  ]);
  if (!client || !traffic?.length || !views || !events || !pageViews || !search || !crawlRows) return null;

  const totals = new Map<string, number>();
  for (const row of pageViews) totals.set(row.path, (totals.get(row.path) ?? 0) + row.views);
  const top = [...totals.entries()].sort((left, right) => right[1] - left[1]).slice(0, topPages).map(([path]) => path);
  const topSet = new Set(top);
  const html = crawlRows.filter((row) => row.kind === "html");
  const crawled = new Set(html.map((row) => row.path));
  const extra = [...new Set(search.map((row) => row.path))].filter((path) => crawled.has(path) && !topSet.has(path)).sort();
  const paths = [...top, ...extra];
  const index = new Map(paths.map((path, at) => [path, at]));

  const website = client.settings.website ?? {};
  const suffixes = Array.isArray(website.title_suffixes) ? (website.title_suffixes as string[]) : [];
  const suffix = suffixes.length ? new RegExp(`\\s*[|\\u2013\\u2014-]\\s*(${suffixes.map((item) => `${escape(item)}.*`).join("|")})$`) : null;
  const titles: Record<string, string> = {};
  for (const row of html) {
    if (row.title) titles[row.path] = suffix ? row.title.trim().replace(suffix, "") : row.title.trim();
  }
  const days = traffic.map((row) => row.day);
  const googleDays = search.map((row) => row.day);
  const crawl = crawls?.[0] ?? null;
  const text = (value: unknown) => (typeof value === "string" ? value : null);

  return {
    site: client.site_hosts[0] ?? client.name,
    spamHost: client.spam_hosts[0] ?? null,
    webFrom: smallest(days),
    webTo: largest(days),
    googleFrom: smallest(googleDays),
    googleTo: largest(googleDays),
    crawledOn: crawl?.crawled_on ?? null,
    crawlRows: crawl?.row_count ?? 0,
    crawlRedirects: crawl?.redirects ?? 0,
    crawlBroken: crawl?.broken ?? 0,
    spamFrom: text(website.spam_from),
    domainMove: text(website.domain_move),
    webTraffic: traffic.map((row) => [row.day, row.channel, Number(row.sessions), Number(row.engaged)]),
    webViews: views.map((row) => [row.day, Number(row.site_views), Number(row.spam_views)]),
    webEvents: events.filter((row) => row.forms || row.phone || row.downloads).map((row) => [row.day, Number(row.forms), Number(row.phone), Number(row.downloads)]),
    webPaths: paths,
    webTitles: Object.fromEntries(paths.filter((path) => titles[path]).map((path) => [path, titles[path]])),
    webPageViews: pageViews.filter((row) => topSet.has(row.path)).map((row) => [row.day, index.get(row.path)!, Number(row.views)]),
    webPageSearch: search.filter((row) => index.has(row.path)).map((row) => [row.day, index.get(row.path)!, Number(row.clicks), Number(row.impressions)]),
    crawlPages: html.map((row) => [row.path, row.status_code, Math.round(Number(row.response_seconds ?? 0) * 1000) / 1000, row.has_meta, [...row.title].length, row.h1, row.words, row.inlinks]),
    crawlImages: crawlRows.filter((row) => row.kind === "image").sort((left, right) => right.kb - left.kb).map((row) => [row.path, row.kb]),
  };
}
