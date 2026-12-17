"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { paidMoney } from "@/lib/paid";
import {
  adPlatformName,
  adsFrom,
  aroundRebuild,
  campaignRebuild,
  costPer,
  googleTo,
  microsoftTo,
  paidSeries,
  paidView,
  paidVisitsFrom,
  type AdPlatform,
  type AdTotals,
  type CampaignStat,
  type Engagement,
  type KeywordStat,
  type PaidDeal,
  type PaidPoint,
  type PlatformStat,
} from "@/lib/paid-search";
import { shortDate } from "@/lib/period-buckets";
import { pipelineMoney } from "@/lib/pipeline";
import { formatShare, percentChange } from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import { bucketName, compact, countedLine, duration, Metric, niceStep, number, PageSection, PointPill } from "./search-parts";
import { DeltaPill } from "./ui/delta-pill";

const meaning = {
  spend: "How much was spent on Google and Microsoft search ads in this period. You pay each time someone clicks an ad.",
  clicks: "How many times someone clicked one of your ads and landed on your website.",
  conversions: "How many times an ad click led to an action you track, like a quote request or contact form. The ad platforms count these.",
  costPerConversion: "Ad spend divided by conversions: what one quote request or form fill costs. Lower is better.",
  sessions: "Visits to your website that came from a paid ad click, as recorded by Google Analytics.",
  engaged: "The share of ad visits where the person really looked around: they stayed 10 seconds or longer, viewed 2 or more pages, or filled out a form. Higher means the ads bring interested people.",
  time: "How long an ad visitor actively spent on your site, on average. Longer usually means the landing page matched what they searched for.",
  contacts: "New people in HubSpot whose first visit came from a paid search ad. A contact is someone who gave you their details, usually through a form.",
  costPerContact: "Ad spend divided by new HubSpot contacts from paid search: what one new contact costs. Lower is better.",
  deals: "New deals in HubSpot this period where the person first found you through a paid search ad.",
  pipeline: "The total dollar value of those new deals, including ones since lost. Deals without an amount count as $0.",
};

const platformClass: Record<AdPlatform, string> = { google: "paid-google", microsoft: "paid-microsoft" };
const outcome: Record<string, string> = { won: "Won", lost: "Lost", open: "Open" };

const money = (value: number) => paidMoney(value);
const rate = (part: number, whole: number) => (whole ? part / whole : null);

function sourceName(platforms: AdPlatform[]) {
  return platforms.map((id) => adPlatformName[id]).join(" and ") || "Google Ads";
}

export function PaidSearch() {
  const { client } = useAudience();
  const { grain, current, previous, platforms: picked } = useDashboardPeriod();
  const view = useMemo(() => paidView(current, previous, picked), [current, previous, picked]);
  const series = useMemo(() => paidSeries(grain, current, picked), [grain, current, picked]);
  const rebuild = useMemo(() => aroundRebuild(picked), [picked]);
  const { now, then, visits, contacts, deals } = view;

  if (!view.platforms.length) {
    return <p className="lede">LinkedIn Ads has no rows in the warehouse for {client.name}. Pick Google Ads or Microsoft Advertising in the platform menu to see paid search.</p>;
  }

  const source = sourceName(view.platforms);
  const counted = countedLine(view.span, source, adsFrom);
  const both = view.platforms.length === 2;
  const nowPer = costPer(now.cost, now.conversions);
  const thenPer = then ? costPer(then.cost, then.conversions) : null;
  const visitCounted = countedLine(visits.span, "Google Analytics", paidVisitsFrom);
  const contactCounted = countedLine(contacts.span, "HubSpot contacts", adsFrom);
  const perContact = both && contacts.span ? costPer(now.cost, contacts.count) : null;
  const dealsWindow = `${current.label}, through December 11, 2026`;
  const engagedNow = rate(visits.now.engaged, visits.now.sessions);
  const engagedThen = visits.then ? rate(visits.then.engaged, visits.then.sessions) : null;
  const timeNow = rate(visits.now.seconds, visits.now.sessions);
  const timeThen = visits.then ? rate(visits.then.seconds, visits.then.sessions) : null;

  return (
    <div className="paid-search">
      <PageSection id="paid-results" title="Paid Search Results" summary={`What ${client.name} spent on search ads, and the clicks and conversions that spend bought.`}>
        <div className="score">
          <Metric
            name="Ad Spend"
            about={meaning.spend}
            source={source}
            value={view.span ? money(now.cost) : null}
            change={<DeltaPill value={then ? percentChange(now.cost, then.cost) : null} sense="neutral" label="Change in ad spend" />}
            notes={[counted]}
          />
          <Metric
            name="Ad Clicks"
            about={meaning.clicks}
            source={source}
            value={view.span ? number(now.clicks) : null}
            change={<DeltaPill value={then ? percentChange(now.clicks, then.clicks) : null} label="Change in ad clicks" />}
            notes={[now.clicks ? `${money(now.cost / now.clicks)} per click.` : "No clicks in this period.", counted]}
          />
          <Metric
            name="Conversions"
            about={meaning.conversions}
            source={source}
            value={view.span ? number(Math.round(now.conversions)) : null}
            change={<DeltaPill value={then ? percentChange(now.conversions, then.conversions) : null} label="Change in conversions" />}
            notes={[now.clicks ? `${formatShare(now.conversions / now.clicks)} of clicks converted.` : "No clicks in this period.", counted]}
          />
          <Metric
            name="Cost Per Conversion"
            about={meaning.costPerConversion}
            source={source}
            value={view.span && nowPer != null ? money(nowPer) : null}
            change={<DeltaPill value={nowPer != null && thenPer != null ? percentChange(nowPer, thenPer) : null} sense="lower" label="Change in cost per conversion" />}
            notes={[counted]}
          />
        </div>
        <PaidTrend key={`${grain}-${current.id}-${picked.join()}`} grain={series.grain} points={series.points} custom={grain === "custom"} trimmed={series.trimmed} rebuild={rebuild} platforms={view.platforms} />
      </PageSection>

      <PageSection id="paid-platforms" title="Google Ads Vs Microsoft Advertising" summary="How the two ad platforms compare on cost, clicks, and conversions in this period.">
        <PlatformTable rows={view.byPlatform} total={now} pastMicrosoft={Boolean(view.span && view.span.to > microsoftTo && view.platforms.includes("microsoft"))} />
      </PageSection>

      <PageSection id="paid-campaigns" title="Campaigns" summary="Each campaign across both platforms, with the HubSpot contacts it brought in.">
        <CampaignTable rows={view.campaigns} compare={Boolean(then)} />
      </PageSection>

      <PageSection id="paid-terms" title="Search Terms Behind New Contacts" summary="The searches people typed before clicking an ad and becoming a HubSpot contact.">
        <KeywordTable rows={view.keywords} counted={view.keywordContacts} total={contacts.count} />
      </PageSection>

      <PageSection id="paid-visits" title="Paid Visitors On The Site" summary="What people do on the website after clicking an ad, compared with people who arrive from unpaid search.">
        <div className="score search-score">
          <Metric
            name="Paid Sessions"
            about={meaning.sessions}
            source="Google Analytics 4"
            value={visits.span ? number(visits.now.sessions) : null}
            change={<DeltaPill value={visits.then ? percentChange(visits.now.sessions, visits.then.sessions) : null} label="Change in paid sessions" />}
            notes={[visitCounted]}
          />
          <Metric
            name="Engaged Paid Visits"
            about={meaning.engaged}
            source="Google Analytics 4"
            value={visits.span && engagedNow != null ? formatShare(engagedNow) : null}
            change={<PointPill now={engagedNow == null ? null : engagedNow * 100} then={engagedThen == null ? null : engagedThen * 100} unit="pts" sense="higher" digits={1} label="Change in engaged paid visits" />}
            notes={[comparison(visits.organic, (value) => formatShare(value.engaged / value.sessions)), visitCounted]}
          />
          <Metric
            name="Time Per Paid Visit"
            about={meaning.time}
            source="Google Analytics 4"
            value={visits.span && timeNow != null ? duration(timeNow) : null}
            change={<DeltaPill value={timeNow != null && timeThen != null ? percentChange(timeNow, timeThen) : null} label="Change in time per paid visit" />}
            notes={[comparison(visits.organic, (value) => duration(value.seconds / value.sessions)), visitCounted]}
          />
        </div>
      </PageSection>

      <PageSection id="paid-deals" title="Leads And Deals From Paid Search" summary="HubSpot contacts and deals from people who first found you through a paid search ad.">
        <div className="score">
          <Metric
            name="Contacts From Paid Search"
            about={meaning.contacts}
            source="HubSpot"
            value={contacts.span ? number(contacts.count) : null}
            change={<DeltaPill value={percentChange(contacts.count, contacts.previous)} label="Change in contacts from paid search" />}
            notes={[contacts.count ? `${number(contacts.opportunities)} of ${number(contacts.count)} became opportunities.` : "No new paid search contacts in this period.", contactCounted]}
          />
          <Metric
            name="Cost Per Contact"
            about={meaning.costPerContact}
            source="Google Ads Microsoft Advertising HubSpot"
            value={perContact != null ? money(perContact) : null}
            change={null}
            notes={[both ? "Ad spend from both platforms over HubSpot contacts." : "Shown with all platforms selected, since HubSpot counts contacts across both.", contactCounted]}
          />
          <Metric
            name="Deals Created"
            about={meaning.deals}
            source="HubSpot"
            value={number(deals.created)}
            change={<DeltaPill value={percentChange(deals.created, deals.previousCreated)} label="Change in paid search deals created" />}
            notes={[`${number(deals.open)} still open.`, dealsWindow]}
          />
          <Metric
            name="Pipeline Created"
            about={meaning.pipeline}
            source="HubSpot"
            value={pipelineMoney(deals.amount)}
            change={<DeltaPill value={deals.amount ? percentChange(deals.amount, deals.previousAmount) : null} label="Change in paid search pipeline" />}
            notes={[
              ...(deals.unpriced ? [`${number(deals.unpriced)} of ${number(deals.created)} ${deals.created === 1 ? "deal has" : "deals have"} no amount in HubSpot yet.`] : []),
              dealsWindow,
            ]}
          />
        </div>
        <DealTable rows={deals.list} created={deals.created} total={deals.total} won={deals.won} since={deals.since} />
      </PageSection>
    </div>
  );
}

function comparison(organic: Engagement, format: (value: Engagement) => string) {
  return organic.sessions ? `Unpaid search visitors: ${format(organic)}.` : "No unpaid search visits to compare.";
}

function PaidTrend({ grain, points, custom, trimmed, rebuild, platforms }: { grain: Exclude<Grain, "custom">; points: PaidPoint[]; custom: boolean; trimmed: boolean; rebuild: ReturnType<typeof aroundRebuild>; platforms: AdPlatform[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.total));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const name = bucketName[grain];
  const anyPartial = points.some((point) => point.partial);
  const better = rebuild.before != null && rebuild.after != null ? rebuild.after <= rebuild.before : null;

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>Ad Spend {name.caption}</figcaption>
      {rebuild.before != null && rebuild.after != null ? (
        <p className="search-takeaway">
          Since the new campaigns launched {shortDate(campaignRebuild)}, a conversion costs {money(rebuild.after)}, compared with {money(rebuild.before)} in the {rebuild.days} days before
          <span className={better ? "up" : "down"}> ({better ? "−" : "+"}{formatShare(Math.abs(rebuild.after - rebuild.before) / rebuild.before)})</span>.
        </p>
      ) : null}
      <div className="mom-board">
        <div className="mom-legend">
          {platforms.map((id) => <span key={id}><i className={`swatch ${platformClass[id]}`} />{adPlatformName[id]}</span>)}
        </div>
        <div className="mom-y" aria-hidden="true">
          {[...ticks].reverse().map((tick, index) => (
            <span key={tick} className={index === 0 ? "top" : index === ticks.length - 1 ? "base" : ""} style={{ bottom: `${(tick / scale) * 100}%` }}>${compact(tick)}</span>
          ))}
        </div>
        <div className={hover ? "mom-area dim" : "mom-area"}>
          <div className="mom-plot" aria-hidden="true">
            {ticks.map((tick) => <span key={tick} className="mom-grid" style={{ bottom: `${(tick / scale) * 100}%` }} />)}
          </div>
          <div className="mom-cols">
            {points.map((point, index) => {
              const tipId = `paid-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              const stack = platforms.filter((id) => point.cost[id] > 0);
              const per = costPer(point.total, point.conversions);
              let floor = 0;
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${money(point.total)} ad spend`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {point.rebuild ? <span className="search-move" style={{ bottom: `calc(${((point.total / scale) * 100).toFixed(2)}% + 6px)` }}>New campaigns</span> : null}
                    {stack.map((id, layer) => {
                      const height = (point.cost[id] / scale) * 100;
                      const bottom = floor;
                      floor += height;
                      return (
                        <span
                          key={id}
                          className={`search-fill ai-fill ${platformClass[id]}${layer === stack.length - 1 ? " top" : ""}${point.partial ? " partial" : ""}`}
                          style={{ bottom: `${bottom}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${(point.total / scale) * 100}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>Ad spend <b>{money(point.total)}</b></span>
                          {stack.length ? (
                            <ul>
                              {stack.map((id) => <li key={id}><i className={platformClass[id]} />{adPlatformName[id]}<b>{money(point.cost[id])}</b></li>)}
                            </ul>
                          ) : null}
                          <span className="search-pop-foot">
                            Clicks <b>{number(point.clicks)}</b> · Conversions <b>{number(Math.round(point.conversions))}</b>
                            {per != null ? <> · <b>{money(per)}</b> each</> : null}
                          </span>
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
        Each column is {name.each}{trimmed ? `, showing the ${points.length} around the period picked` : custom ? ", across the ad history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. The new WG campaigns replaced the older ones on {longDate(campaignRebuild)}. Ad data runs {longDate(adsFrom)} through {longDate(googleTo)}{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function PlatformTable({ rows, total, pastMicrosoft }: { rows: PlatformStat[]; total: AdTotals; pastMicrosoft: boolean }) {
  const priced = rows.filter((row) => row.now.conversions > 0);
  const takeaway = priced.length === 2 ? cheaper(priced) : null;
  const line = (label: React.ReactNode, value: AdTotals, key: string, foot = false) => {
    const per = costPer(value.cost, value.conversions);
    return (
      <tr key={key} className={foot ? "paid-total" : undefined}>
        <td>{label}</td>
        <td className="num">{money(value.cost)}</td>
        <td className="num">{total.cost ? formatShare(value.cost / total.cost) : "—"}</td>
        <td className="num">{number(value.clicks)}</td>
        <td className="num">{value.impressions ? formatShare(value.clicks / value.impressions) : "—"}</td>
        <td className="num">{value.clicks ? money(value.cost / value.clicks) : "—"}</td>
        <td className="num">{number(Math.round(value.conversions))}</td>
        <td className="num">{value.clicks ? formatShare(value.conversions / value.clicks) : "—"}</td>
        <td className="num">{per == null ? "—" : money(per)}</td>
      </tr>
    );
  };
  return (
    <figure className="chart">
      <figcaption>Platform Comparison</figcaption>
      {takeaway ? <p className="search-takeaway">{takeaway}</p> : null}
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table paid-table">
            <thead>
              <tr>
                <th>Platform</th>
                <th className="num">Spend</th>
                <th className="num">Share</th>
                <th className="num">Clicks</th>
                <th className="num">Click rate</th>
                <th className="num">Per click</th>
                <th className="num">Conversions</th>
                <th className="num">Conv. rate</th>
                <th className="num">Per conv.</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => line(<><i className={`swatch ${platformClass[row.id]}`} />{adPlatformName[row.id]}</>, row.now, row.id))}
            </tbody>
            {rows.length > 1 ? <tfoot>{line("Both platforms", total, "total", true)}</tfoot> : null}
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length
          ? `Click rate is clicks out of ad impressions. Conversions are counted by each ad platform.${pastMicrosoft ? ` Microsoft Advertising data runs through ${longDate(microsoftTo)}.` : ""}`
          : "No ad spend in this period."}
      </p>
    </figure>
  );
}

function cheaper(rows: PlatformStat[]) {
  const [left, right] = rows.map((row) => ({ id: row.id, per: row.now.cost / row.now.conversions })).sort((a, b) => a.per - b.per);
  if (left.per === right.per) return `Both platforms paid ${money(left.per)} per conversion.`;
  return `${adPlatformName[left.id]} conversions cost ${formatShare(1 - left.per / right.per)} less than ${adPlatformName[right.id]} (${money(left.per)} vs ${money(right.per)}).`;
}

function CampaignTable({ rows, compare }: { rows: CampaignStat[]; compare: boolean }) {
  return (
    <figure className="chart">
      <figcaption>Campaigns By Spend</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table paid-table paid-campaigns">
            <thead>
              <tr>
                <th>Campaign</th>
                <th className="num">Spend</th>
                <th className="num">Clicks</th>
                <th className="num">Conversions</th>
                <th className="num">Per conv.</th>
                <th className="num">Contacts</th>
                <th className="num">Spend before</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const per = costPer(row.now.cost, row.now.conversions);
                const split = (["google", "microsoft"] as AdPlatform[]).filter((id) => row.split[id] > 0);
                return (
                  <tr key={row.name}>
                    <td>
                      <span className="search-label paid-name" title={row.name}>{row.name}</span>
                      {split.length ? (
                        <span className="paid-split">
                          {split.map((id) => <span key={id}><i className={`swatch ${platformClass[id]}`} />{id === "google" ? "Google" : "Microsoft"} {money(row.split[id])}</span>)}
                        </span>
                      ) : null}
                    </td>
                    <td className="num">{money(row.now.cost)}</td>
                    <td className="num">{number(row.now.clicks)}</td>
                    <td className="num">{number(Math.round(row.now.conversions))}</td>
                    <td className="num">{per == null ? "—" : money(per)}</td>
                    <td className="num">{number(row.contacts)}</td>
                    <td className="num">{compare && row.previousCost != null ? money(row.previousCost) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length
          ? "The same campaign runs on both platforms, so each row adds them together. Contacts are HubSpot contacts whose first visit came from that campaign, through December 12, 2026."
          : "No campaign spent in this period."}
      </p>
    </figure>
  );
}

function KeywordTable({ rows, counted, total }: { rows: KeywordStat[]; counted: number; total: number }) {
  return (
    <figure className="chart">
      <figcaption>Search Terms By New Contacts</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Search term</th>
                <th>Campaign</th>
                <th className="num">Contacts</th>
                <th className="num">Opportunities</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.keyword}>
                  <td className="search-label" title={row.keyword}>{row.keyword}</td>
                  <td className="search-label paid-quiet" title={row.campaign}>{row.campaign || "—"}</td>
                  <td className="num">{number(row.contacts)}</td>
                  <td className="num">{number(row.opportunities)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length
          ? `HubSpot recorded a search term for ${number(counted)} of ${number(total)} new paid search contacts. Opportunities are contacts now at the opportunity stage.`
          : "HubSpot recorded no search terms for new paid search contacts in this period."}
      </p>
    </figure>
  );
}

function DealTable({ rows, created, total, won, since }: { rows: PaidDeal[]; created: number; total: number; won: number; since: string }) {
  return (
    <figure className="chart">
      <figcaption>Largest Paid Search Deals In This Period</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table ai-table">
            <thead>
              <tr>
                <th>Deal</th>
                <th className="num">Created</th>
                <th className="num">Amount</th>
                <th className="num">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="search-label" title={row.name}>{row.name}</td>
                  <td className="num">{`${shortDate(row.created)}, ${row.created.slice(0, 4)}`}</td>
                  <td className="num">{row.amount ? pipelineMoney(row.amount) : "No amount"}</td>
                  <td className="num">{outcome[row.status] ?? row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length ? `${created > rows.length ? `The ${rows.length} largest of ${number(created)}. ` : ""}` : "No paid search deal was created in this period. "}
        {won
          ? `${number(won)} of ${number(total)} paid search deals since ${longDate(since)} ${won === 1 ? "is" : "are"} marked won.`
          : `None of the ${number(total)} paid search deals since ${longDate(since)} is marked won yet; HubSpot records most wins with an offline source.`}
      </p>
    </figure>
  );
}

