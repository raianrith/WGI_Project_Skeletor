"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { formatShare, percentChange } from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import {
  channelName,
  channelOrder,
  contactsTo,
  dealsTo,
  websiteModel,
  type ChannelStat,
  type Fix,
  type GroupStat,
  type PageStat,
  type SourceStat,
  type WebPoint,
  type WebsiteData,
  type WebsiteModel,
  type WebView,
} from "@/lib/website";
import { bucketName, compact, countedLine, Metric, niceStep, number, PageSection } from "./search-parts";
import { DeltaPill } from "./ui/delta-pill";

const meaning = {
  answering: "Pages the crawler reached that loaded normally, out of every HTML page it found. Broken pages send buyers and Google to a dead end.",
  slow: "Pages whose server took more than one second to start sending the page. Slow starts make every other speed fix matter less.",
  inGoogle: "Crawled pages that showed up in Google results at least once, using Search Console results for both domains.",
  fixes: "Kinds of problems the crawl found on at least one page. The table below lists each one with how many pages it affects.",
  engaged: "Visits where someone stayed 10 seconds or more, viewed two or more pages, or took an action. Spam hits almost never engage, so this is the cleanest count of real buyers.",
  organic: "Engaged visits that arrived from unpaid Google, Bing, and other search results.",
  paid: "Engaged visits that arrived from Google Ads and Microsoft Advertising.",
  ai: "Engaged visits that arrived from ChatGPT, Gemini, Perplexity, Claude, and Copilot.",
  forms: "HubSpot form submissions GA4 recorded on the site, including quote requests, contact and service forms, and downloads gated by a form.",
  quotes: "New HubSpot contacts whose first form was a quote request.",
  phone: "Clicks on the phone number. Most come from phones, where a tap starts a call.",
  downloads: "PDF and other file downloads, usually spec sheets and guides.",
  contacts: "New HubSpot contacts whose first visit came from search, ads, AI assistants, other sites, or typing the address. Contacts sales added by hand are left out.",
  deals: "Deals opened in this period whose contact first found PQ online.",
  pipeline: "The dollar value of those deals. Many deals have no amount yet, so this undercounts.",
  won: "Deals from online contacts marked won in this period. HubSpot rarely marks oven deals won, so this undercounts.",
};

const channelClass: Record<(typeof channelOrder)[number], string> = {
  organic: "web-organic",
  paid: "web-paid",
  ai: "web-ai",
  referral: "web-referral",
  direct: "web-direct",
};

const share = (part: number, whole: number) => (whole ? formatShare(part / whole) : "—");
const dollars = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;
const fileName = (path: string) => decodeURIComponent(path.split("/").at(-1) ?? path);

const WebsiteContext = createContext<WebsiteModel | null>(null);

function useWebsite() {
  const model = useContext(WebsiteContext);
  if (!model) throw new Error("useWebsite must be used inside WebsiteView");
  return model;
}

export function WebsiteView({ data }: { data: WebsiteData }) {
  const model = useMemo(() => websiteModel(data), [data]);
  return (
    <WebsiteContext.Provider value={model}>
      <WebsitePage />
    </WebsiteContext.Provider>
  );
}

function WebsitePage() {
  const { client } = useAudience();
  const { grain, current, previous } = useDashboardPeriod();
  const { webView, webSeries, webFrom, webTo, googleTo, crawledOn } = useWebsite();
  const view = useMemo(() => webView(current, previous), [webView, current, previous]);
  const series = useMemo(() => webSeries(grain, current), [webSeries, grain, current]);
  const late = !view.span && current.from > webTo;
  const counted = late ? `GA4 runs through ${longDate(webTo)}` : countedLine(view.span, "GA4", webFrom);
  const hubspotCounted = !view.hubspot.span && current.from > contactsTo ? `HubSpot contacts run through ${longDate(contactsTo)}` : countedLine(view.hubspot.span, "GA4", webFrom);
  const dealCounted = !view.pipeline.span && current.from > dealsTo ? `HubSpot deals run through ${longDate(dealsTo)}` : countedLine(view.pipeline.span, "GA4", webFrom);
  const crawled = crawledOn ? `Crawled ${longDate(crawledOn)}.` : "No crawl yet.";
  const { crawl, traffic, actions, hubspot, pipeline } = view;
  const engaged = (id: ChannelStat["id"]) => traffic.channels.find((row) => row.id === id)!;
  const channelChange = (id: ChannelStat["id"]) => {
    const row = engaged(id);
    return row.before == null ? null : percentChange(row.engaged, row.before);
  };

  return (
    <div className="sales-page web-page">
      <PageSection
        id="web-health"
        marker={1}
        title="Can Buyers Reach And Use The Site?"
        summary={`Whether ${client.name}’s pages load, load quickly, and show up in Google, from the latest site crawl.`}
      >
        <div className="score">
          <Metric
            name="Pages Loading"
            about={meaning.answering}
            source="Screaming Frog"
            value={`${number(crawl.answering)} of ${number(crawl.pages)}`}
            change={null}
            notes={[crawl.broken ? `${number(crawl.broken)} broken links.` : `No broken links; ${number(crawl.redirects)} redirects.`, crawled]}
          />
          <Metric
            name="Slow To Respond"
            about={meaning.slow}
            source="Screaming Frog"
            value={number(crawl.slow)}
            change={null}
            notes={[`${share(crawl.slow, crawl.pages)} of pages; typical page ${crawl.medianSeconds.toFixed(2)}s.`, crawled]}
          />
          <Metric
            name="Pages Showing In Google"
            about={meaning.inGoogle}
            source="Search Console"
            value={`${number(crawl.inGoogle)} of ${number(crawl.pages)}`}
            change={null}
            notes={[`Through ${longDate(googleTo)}.`]}
          />
          <Metric
            name="Fixes To Make"
            about={meaning.fixes}
            source="Screaming Frog"
            value={number(crawl.fixes.length)}
            change={null}
            notes={["Kinds of issues, listed below.", crawled]}
          />
        </div>
        <FixTable rows={crawl.fixes} />
      </PageSection>

      <PageSection
        id="web-traffic"
        marker={2}
        title="Are Real Buyers Coming, And From Where?"
        summary="Engaged visits by where they came from. Engaged visits filter out the spam hits now flooding GA4."
      >
        <div className="score">
          <Metric
            name="Engaged Visits"
            about={meaning.engaged}
            source="GA4"
            value={view.span ? number(traffic.now.engaged) : null}
            change={<DeltaPill value={traffic.then ? percentChange(traffic.now.engaged, traffic.then.engaged) : null} label="Change in engaged visits" />}
            notes={[`${number(traffic.now.views)} PQ page views.`, counted]}
          />
          <Metric
            name="From Organic Search"
            about={meaning.organic}
            source="GA4"
            value={view.span ? number(engaged("organic").engaged) : null}
            change={<DeltaPill value={channelChange("organic")} label="Change in engaged visits from organic search" />}
            notes={[`${share(engaged("organic").engaged, traffic.now.engaged)} of engaged visits.`, counted]}
          />
          <Metric
            name="From Paid Search"
            about={meaning.paid}
            source="GA4"
            value={view.span ? number(engaged("paid").engaged) : null}
            change={<DeltaPill value={channelChange("paid")} label="Change in engaged visits from paid search" />}
            notes={[`${share(engaged("paid").engaged, traffic.now.engaged)} of engaged visits.`, counted]}
          />
          <Metric
            name="From AI Assistants"
            about={meaning.ai}
            source="GA4"
            value={view.span ? number(engaged("ai").engaged) : null}
            change={<DeltaPill value={channelChange("ai")} label="Change in engaged visits from AI assistants" />}
            notes={[`${share(engaged("ai").engaged, traffic.now.engaged)} of engaged visits.`, counted]}
          />
        </div>
        <VisitTrend key={`${grain}-${current.id}`} grain={series.grain} points={series.points} custom={grain === "custom"} trimmed={series.trimmed} />
        <ChannelTable rows={traffic.channels} total={traffic.now.engaged} spam={traffic.now.spam} />
      </PageSection>

      <PageSection
        id="web-actions"
        marker={3}
        title="Are Visitors Raising Their Hands?"
        summary="The actions that tell sales someone is ready to talk: forms, quote requests, calls, and downloads."
      >
        <div className="score">
          <Metric
            name="Form Submissions"
            about={meaning.forms}
            source="GA4"
            value={view.span ? number(actions.now.forms) : null}
            change={<DeltaPill value={actions.then ? percentChange(actions.now.forms, actions.then.forms) : null} label="Change in form submissions" />}
            notes={[`${share(actions.now.forms, traffic.now.engaged)} of engaged visits.`, counted]}
          />
          <Metric
            name="Quote Requests"
            about={meaning.quotes}
            source="HubSpot"
            value={hubspot.span ? number(hubspot.now.quotes) : null}
            change={<DeltaPill value={hubspot.then ? percentChange(hubspot.now.quotes, hubspot.then.quotes) : null} label="Change in quote requests" />}
            notes={hubspot.span ? [`Of ${number(hubspot.now.contacts)} new form contacts.`, hubspotCounted] : [hubspotCounted]}
          />
          <Metric
            name="Phone Clicks"
            about={meaning.phone}
            source="GA4"
            value={view.span ? number(actions.now.phone) : null}
            change={<DeltaPill value={actions.then && actions.then.phone ? percentChange(actions.now.phone, actions.then.phone) : null} label="Change in phone clicks" />}
            notes={[counted]}
          />
          <Metric
            name="File Downloads"
            about={meaning.downloads}
            source="GA4"
            value={view.span ? number(actions.now.downloads) : null}
            change={<DeltaPill value={actions.then && actions.then.downloads ? percentChange(actions.now.downloads, actions.then.downloads) : null} label="Change in file downloads" />}
            notes={[counted]}
          />
        </div>
        <TrackingTable view={view} />
      </PageSection>

      <PageSection
        id="web-pages"
        marker={4}
        title="Which Pages Do The Work?"
        summary="The pages buyers spend time on, and which ones Google sends people to."
      >
        <div className="sales-stack">
          <GroupBars rows={view.pages.groups} total={view.pages.tracked} />
          <PageTable rows={view.pages.list} google={Boolean(view.pages.googleSpan)} />
        </div>
      </PageSection>

      <PageSection
        id="web-pipeline"
        marker={5}
        title="Does The Site Produce Pipeline?"
        summary="Deals sales opened for contacts who first found PQ online, by the channel that brought them."
      >
        <div className="score">
          <Metric
            name="Contacts From The Website"
            about={meaning.contacts}
            source="HubSpot"
            value={hubspot.span ? number(pipeline.now.contacts) : null}
            change={<DeltaPill value={pipeline.then ? percentChange(pipeline.now.contacts, pipeline.then.contacts) : null} label="Change in contacts from the website" />}
            notes={[hubspotCounted]}
          />
          <Metric
            name="Deals From Website Contacts"
            about={meaning.deals}
            source="HubSpot"
            value={pipeline.span ? number(pipeline.now.deals) : null}
            change={<DeltaPill value={pipeline.then ? percentChange(pipeline.now.deals, pipeline.then.deals) : null} label="Change in deals from website contacts" />}
            notes={[`${share(pipeline.now.deals, pipeline.now.allDeals)} of deals tied to a contact.`, dealCounted]}
          />
          <Metric
            name="Pipeline From The Website"
            about={meaning.pipeline}
            source="HubSpot"
            value={pipeline.span ? dollars(pipeline.now.amount) : null}
            change={<DeltaPill value={pipeline.then && pipeline.then.amount ? percentChange(pipeline.now.amount, pipeline.then.amount) : null} label="Change in pipeline from the website" />}
            notes={[`${number(pipeline.now.unpriced)} of the deals have no amount yet.`, dealCounted]}
          />
          <Metric
            name="Deals Won"
            about={meaning.won}
            source="HubSpot"
            value={pipeline.span ? number(pipeline.now.won) : null}
            change={null}
            notes={[pipeline.now.won ? `Worth ${dollars(pipeline.now.wonAmount)}.` : `${number(pipeline.now.open)} are still open.`, dealCounted]}
          />
        </div>
        <SourceTable rows={pipeline.now.bySource} />
      </PageSection>
    </div>
  );
}

function FixTable({ rows }: { rows: Fix[] }) {
  const { site, crawledOn, crawlRows } = useWebsite();
  return (
    <figure className="chart">
      <figcaption>What To Fix On The Site</figcaption>
      <div className="table-scroll">
        <table className="plain search-table web-fixes">
          <thead>
            <tr>
              <th>Issue</th>
              <th className="num">Pages</th>
              <th>Why it matters</th>
              <th>For example</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.issue}</td>
                <td className="num">{number(row.pages)}</td>
                <td className="web-why">{row.why}</td>
                <td className="search-label" title={row.example ?? ""}>{row.example ? (row.id === "images" ? fileName(row.example) : row.example) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">
        From the Screaming Frog crawl of {site}{crawledOn ? ` on ${longDate(crawledOn)}` : ""}. The free crawler stops at 500 addresses, so it reached {number(crawlRows)} files, including every main page. Images count files, not pages.
      </p>
    </figure>
  );
}

function VisitTrend({ grain, points, custom, trimmed }: { grain: Exclude<Grain, "custom">; points: WebPoint[]; custom: boolean; trimmed: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const { webFrom, webTo } = useWebsite();
  const peak = Math.max(0, ...points.map((point) => point.total));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const name = bucketName[grain];
  const anyPartial = points.some((point) => point.partial);

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>Engaged Visits {name.caption}</figcaption>
      <div className="mom-board">
        <div className="mom-legend">
          {channelOrder.map((id) => <span key={id}><i className={`swatch ${channelClass[id]}`} />{channelName[id]}</span>)}
        </div>
        <div className="mom-y" aria-hidden="true">
          {[...ticks].reverse().map((tick, index) => (
            <span key={tick} className={index === 0 ? "top" : index === ticks.length - 1 ? "base" : ""} style={{ bottom: `${(tick / scale) * 100}%` }}>{compact(tick)}</span>
          ))}
        </div>
        <div className={hover ? "mom-area dim" : "mom-area"}>
          <div className="mom-plot" aria-hidden="true">
            {ticks.map((tick) => <span key={tick} className="mom-grid" style={{ bottom: `${(tick / scale) * 100}%` }} />)}
          </div>
          <div className="mom-cols">
            {points.map((point, index) => {
              const tipId = `web-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              const stack = channelOrder.filter((id) => point.engaged[id] > 0);
              let floor = 0;
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${number(point.total)} engaged visits`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {stack.map((id, layer) => {
                      const height = scale ? (point.engaged[id] / scale) * 100 : 0;
                      const bottom = floor;
                      floor += height;
                      return (
                        <span
                          key={id}
                          className={`search-fill ai-fill ${channelClass[id]}${layer === stack.length - 1 ? " top" : ""}${point.partial ? " partial" : ""}`}
                          style={{ bottom: `${bottom}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${scale ? (point.total / scale) * 100 : 0}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>Engaged visits <b>{number(point.total)}</b></span>
                          {stack.length ? (
                            <ul>
                              {stack.map((id) => <li key={id}><i className={channelClass[id]} />{channelName[id]}<b>{number(point.engaged[id])}</b></li>)}
                            </ul>
                          ) : null}
                          <span className="search-pop-foot">Form submissions <b>{number(point.forms)}</b></span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="mom-label">{point.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="chart-note">
        Each column is {name.each}{trimmed ? `, showing the ${points.length} around the period picked` : custom ? ", across the GA4 history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. GA4 runs {longDate(webFrom)} through {longDate(webTo)}{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function ChannelTable({ rows, total, spam }: { rows: ChannelStat[]; total: number; spam: number }) {
  const { spamHost, spamFrom } = useWebsite();
  return (
    <figure className="chart">
      <figcaption>Where Engaged Visits Come From</figcaption>
      {spam ? (
        <p className="search-takeaway">
          GA4 also logged {number(spam)} spam page views in this period, sent under another company’s web address ({spamHost}), mostly from Singapore and China{spamFrom ? `, starting ${longDate(spamFrom)}` : ""}. They land as direct visits that leave instantly, so this page counts engaged visits only.
        </p>
      ) : null}
      <div className="table-scroll">
        <table className="plain search-table">
          <thead>
            <tr>
              <th>Channel</th>
              <th className="num">Engaged</th>
              <th className="num">Share</th>
              <th className="num">Engagement</th>
              <th className="num">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="search-label"><i className={`swatch ${channelClass[row.id]}`} />{channelName[row.id]}</td>
                <td className="num">{number(row.engaged)}</td>
                <td className="num">{share(row.engaged, total)}</td>
                <td className="num">{share(row.engaged, row.sessions)}</td>
                <td className="num"><DeltaPill value={row.before == null ? null : percentChange(row.engaged, row.before)} label={`Change in engaged visits from ${channelName[row.id].toLowerCase()}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">Engagement is engaged visits out of all visits from that channel. Direct traffic engagement is near zero because the spam hits land there.</p>
    </figure>
  );
}

function TrackingTable({ view }: { view: WebView }) {
  const { all, webFrom, spamHost, spamFrom } = useWebsite();
  const checks = [
    {
      name: "Form submissions",
      seen: `GA4 counted ${number(all.actions.now.forms)} since ${longDate(webFrom)}; HubSpot created ${number(all.hubspot.now.contacts)} contacts from forms.`,
      ok: true,
    },
    { name: "Phone clicks", seen: `${number(all.actions.now.phone)} clicks recorded.`, ok: true },
    { name: "File downloads", seen: `${number(all.actions.now.downloads)} downloads recorded.`, ok: true },
    {
      name: "Quote requests in GA4",
      seen: `Google Ads has its own quote conversion, but GA4 only records a general form submission, so GA4 can’t tell a quote request from a guide download. HubSpot shows ${number(all.hubspot.now.quotes)} quote requests.`,
      ok: false,
    },
    ...(spamHost
      ? [{
          name: "Spam hits",
          seen: `Hits sent under ${spamHost} have reached the GA4 property${spamFrom ? ` since ${longDate(spamFrom)}` : ""}${view.traffic.now.spam ? `, ${number(view.traffic.now.spam)} of them in this period` : ""}. They need to be blocked or filtered out of reports.`,
          ok: false,
        }]
      : []),
  ];
  return (
    <figure className="chart">
      <figcaption>Tracking Check</figcaption>
      <div className="table-scroll">
        <table className="plain search-table web-checks">
          <thead>
            <tr>
              <th>What we track</th>
              <th>What we see</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((check) => (
              <tr key={check.name}>
                <td>{check.name}</td>
                <td className="web-why">{check.seen}</td>
                <td><span className={check.ok ? "lead-status is-done" : "lead-status is-fix"}>{check.ok ? "Working" : "Needs a fix"}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">GA4 events, HubSpot contacts, and the live Google Tag Manager setup, checked December 17, 2026.</p>
    </figure>
  );
}

function GroupBars({ rows, total }: { rows: GroupStat[]; total: number }) {
  const sorted = [...rows].sort((left, right) => right.views - left.views);
  const peak = Math.max(1, ...sorted.map((row) => row.views));
  return (
    <figure className="chart">
      <figcaption>Page Views By Kind Of Page</figcaption>
      {sorted.length ? (
        <ol className="lead-funnel sales-fields web-groups">
          {sorted.map((row) => (
            <li key={row.id}>
              <span className="lead-funnel-name">{row.name}</span>
              <span className="lead-funnel-track"><span style={{ width: `${(row.views / peak) * 100}%` }} /></span>
              <span className="lead-funnel-num">{number(row.views)}</span>
              <span className="lead-funnel-rate">{share(row.views, total)} of views</span>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="chart-note">{sorted.length ? "The 40 most-viewed pages on precisionquincy.com and pqovens.com, grouped by what they do." : "No GA4 page views in this period."}</p>
    </figure>
  );
}

function PageTable({ rows, google }: { rows: PageStat[]; google: boolean }) {
  return (
    <figure className="chart">
      <figcaption>Most Viewed Pages</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table web-pages">
            <thead>
              <tr>
                <th>Page</th>
                <th className="num">Views</th>
                <th className="num">Change</th>
                <th className="num">Google clicks</th>
                <th className="num">Google views</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.path}>
                  <td className="search-label" title={row.path}>
                    {row.name}
                    {row.name === row.path ? null : <span className="web-path">{row.path}</span>}
                  </td>
                  <td className="num">{number(row.views)}</td>
                  <td className="num">{row.before != null && row.before < 20 ? <span className="web-new">New</span> : <DeltaPill value={row.before ? percentChange(row.views, row.before) : null} label={`Change in views of ${row.name}`} />}</td>
                  <td className="num">{google ? number(row.clicks) : "—"}</td>
                  <td className="num">{google ? number(row.impressions) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length ? "Views are GA4 page views on both PQ domains; the site moved from pqovens.com to precisionquincy.com on October 29, 2026, keeping the same paths. " : "No GA4 page views in this period. "}
        Google clicks and views come from Search Console{google ? "" : ", which starts September 7, 2026"}.
      </p>
    </figure>
  );
}

function SourceTable({ rows }: { rows: SourceStat[] }) {
  return (
    <figure className="chart">
      <figcaption>Website Pipeline By Channel</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>First came from</th>
                <th className="num">Contacts</th>
                <th className="num">Deals</th>
                <th className="num">Pipeline</th>
                <th className="num">Won</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="search-label"><i className={`swatch ${channelClass[row.id]}`} />{channelName[row.id]}</td>
                  <td className="num">{number(row.contacts)}</td>
                  <td className="num">{number(row.deals)}</td>
                  <td className="num">{dollars(row.amount)}</td>
                  <td className="num">{number(row.won)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length ? "Contacts are counted when created; deals when opened, so a deal can come from a contact created earlier. " : "No website contacts or deals in this period. "}
        Channel is the original source HubSpot recorded for the contact.
      </p>
    </figure>
  );
}
