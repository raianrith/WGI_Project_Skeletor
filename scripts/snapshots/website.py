import json, os, subprocess, re

def q(sql):
    out = subprocess.run(["python3", os.path.join(os.path.dirname(__file__), "sbq.py")], input=sql, capture_output=True, text=True)
    return json.loads(out.stdout)

def iso(d):
    d = str(d)
    return d if "-" in d else f"{d[:4]}-{d[4:6]}-{d[6:]}"

traffic = q("""
with t as (select date, case
 when "sessionSource" ilike '%chatgpt%' or "sessionSource" ilike '%perplexity%' or "sessionSource" ilike '%gemini%' or "sessionSource" ilike '%copilot%' or "sessionSource" ilike '%claude%' then 'ai'
 when "sessionMedium" in ('cpc','ppc','paid') then 'paid'
 when "sessionMedium"='organic' then 'organic'
 when "sessionSource"='(direct)' then 'direct'
 else 'referral' end ch, sessions::int se, "engagedSessions"::int en
from raw_pq_ga4.traffic_acquisition_session_source_medium_report)
select date, ch, sum(se) se, sum(en) en from t group by 1,2 order by 1,2;""")

views = q("""
select date, sum("screenPageViews"::int) filter (where "hostName" like '%precisionquincy.com' or "hostName" like '%pqovens.com') pq,
 sum("screenPageViews"::int) filter (where "hostName" like '%infratrol%') spam
from raw_pq_ga4.pages group by 1 order by 1;""")

events = q("""
select date,
 sum("eventCount"::int) filter (where "eventName"='hubspot_form_submission') forms,
 sum("eventCount"::int) filter (where "eventName"='phone_number_click') phone,
 sum("eventCount"::int) filter (where "eventName"='file_download') downloads
from raw_pq_ga4.events_report group by 1 order by 1;""")

norm = "coalesce(nullif(lower(rtrim(split_part(split_part({c},'#',1),'?',1),'/')),''),'/')"
pages = q(f"""
with p as (select date, {norm.format(c='"pagePathPlusQueryString"')} path, "screenPageViews"::int v
 from raw_pq_ga4.pages where "hostName" like '%precisionquincy.com' or "hostName" like '%pqovens.com'),
top as (select path from p group by 1 order by sum(v) desc limit 40)
select date, path, sum(v) v from p where path in (select path from top) group by 1,2 order by 1,2;""")

top = sorted({r["path"] for r in pages}, key=lambda p: -sum(r["v"] for r in pages if r["path"] == p))
gsc = q(f"""
with g as (select date, {norm.format(c="regexp_replace(page,'^https?://[^/]+','')")} path, clicks::int c, impressions::int i
 from raw_pq_gsc.search_analytics_by_page where search_type='web')
select date, path, sum(c) c, sum(i) i from g group by 1,2 having sum(c)>0 or sum(i)>0 order by 1,2;""")

crawl = q(f"""
select {norm.format(c="regexp_replace(address,'^https?://[^/]+','')")} path, status_code::int code, response_time_seconds::float rt,
 coalesce(raw_data->>'Meta Description 1','') meta, coalesce(raw_data->>'Title 1','') title,
 (case when coalesce(raw_data->>'H1-1','')<>'' then 1 else 0 end + case when coalesce(raw_data->>'H1-2','')<>'' then 1 else 0 end) h1,
 coalesce((raw_data->>'Word Count')::int,0) words, coalesce((raw_data->>'Unique Inlinks')::int,0) inlinks
from raw_pq_screaming_frog.pages where content_type like 'text/html%' order by 1;""")
images = q(f"""
select {norm.format(c="regexp_replace(address,'^https?://[^/]+','')")} path, round((raw_data->>'Size (bytes)')::bigint/1024.0) kb
from raw_pq_screaming_frog.pages where content_type like 'image/%' and (raw_data->>'Size (bytes)')::bigint>300000 order by 2 desc;""")
redirects = q("select count(*) n from raw_pq_screaming_frog.pages where status_code::int between 300 and 399;")[0]["n"]
broken = q("select count(*) n from raw_pq_screaming_frog.pages where status_code::int>=400 or status_code::int=0;")[0]["n"]
run = q("select min(crawl_timestamp_min)::date d, max(row_count) n from raw_pq_screaming_frog.crawl_runs;")[0]

gsc_paths = {r["path"] for r in gsc}
crawled = {r["path"] for r in crawl}
paths = top + sorted((gsc_paths & crawled) - set(top))
index = {p: i for i, p in enumerate(paths)}

def clean(title):
    title = re.sub(r"\s*[|\u2013\u2014-]\s*(Precision Quincy.*|PQ Ovens.*)$", "", title.strip())
    return title

titles = {r["path"]: clean(r["title"]) for r in crawl if r["title"]}

def j(v):
    return json.dumps(v, separators=(", ", ": "))

lines = [
    "// GA4 traffic, key events, and page views for precisionquincy.com and pqovens.com, Search Console page results for both domains, and the",
    f"// Screaming Frog crawl of {run['d']}, pulled December 17, 2026. Page views keep the two PQ hostnames only; the property also receives",
    "// spam hits sent under www.infratrol.com, kept apart as a daily count.",
    'export const webFrom = "2026-07-29";',
    f'export const webTo = "{iso(max(r["date"] for r in traffic))}";',
    f'export const googleFrom = "{iso(min(r["date"] for r in gsc))}";',
    f'export const googleTo = "{iso(max(r["date"] for r in gsc))}";',
    f'export const crawledOn = "{run["d"]}";',
    f"export const crawlRows = {run['n']};",
    f"export const crawlRedirects = {redirects};",
    f"export const crawlBroken = {broken};",
    'export const spamFrom = "2026-10-29";',
    'export const domainMove = "2026-10-29";',
    "",
    'export type Channel = "organic" | "paid" | "ai" | "referral" | "direct";',
    "",
    "// [date, channel, sessions, engaged sessions]",
    "export const webTraffic: [string, Channel, number, number][] = [",
    *[f"  {j([iso(r['date']), r['ch'], r['se'], r['en']])}," for r in traffic],
    "];",
    "",
    "// [date, PQ page views, spam page views]",
    "export const webViews: [string, number, number][] = [",
    *[f"  {j([iso(r['date']), r['pq'] or 0, r['spam'] or 0])}," for r in views],
    "];",
    "",
    "// [date, HubSpot form submissions, phone number clicks, file downloads]",
    "export const webEvents: [string, number, number, number][] = [",
    *[f"  {j([iso(r['date']), r['forms'] or 0, r['phone'] or 0, r['downloads'] or 0])}," for r in events if (r['forms'] or r['phone'] or r['downloads'])],
    "];",
    "",
    "export const webPaths: string[] = " + j(paths) + ";",
    "",
    "export const webTitles: Record<string, string> = " + j({p: titles[p] for p in paths if p in titles}) + ";",
    "",
    "// [date, path index, page views]",
    "export const webPageViews: [string, number, number][] = [",
    *[f"  {j([iso(r['date']), index[r['path']], r['v']])}," for r in pages],
    "];",
    "",
    "// [date, path index, Google clicks, Google impressions]",
    "export const webPageSearch: [string, number, number, number][] = [",
    *[f"  {j([iso(r['date']), index[r['path']], r['c'], r['i']])}," for r in gsc if r["path"] in index],
    "];",
    "",
    "// [path, status code, response seconds, has meta description, title length, H1 count, words, unique inlinks]",
    "export const crawlPages: [string, number, number, boolean, number, number, number, number][] = [",
    *[f"  {j([r['path'], r['code'], round(r['rt'] or 0, 3), bool(r['meta'].strip()), len(r['title']), r['h1'], r['words'], r['inlinks']])}," for r in crawl],
    "];",
    "",
    "// [image path, size in KB]",
    "export const crawlImages: [string, number][] = [",
    *[f"  {j([r['path'], int(r['kb'])])}," for r in images],
    "];",
    "",
]
open(os.path.join(os.path.dirname(__file__), "..", "..", "lib", "website-data.ts"), "w").write("\n".join(lines))
print(len(traffic), len(views), len(events), len(paths), len(pages), len(gsc), len(crawl), len(images), redirects, broken, run)
