"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { pipelineMoney } from "@/lib/pipeline";
import { AiVisibility } from "./ai-visibility";
import { bucketName, compact, countedLine, Metric, niceStep, number, PointPill, SearchSection } from "./search-parts";
import {
  bingFrom,
  formatPosition,
  formatShare,
  newDomainFrom,
  ga4From,
  percentChange,
  reachSeries,
  searchFrom,
  searchTo,
  searchView,
  weeklyAroundMove,
  type PageStat,
  type QueryStat,
  type ReachPoint,
} from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import { DeltaPill } from "./ui/delta-pill";

const meaning: Record<string, string> = {
  "Google Impressions": "How many times one of your pages showed up in Google search results, whether or not anyone clicked. Think of it as how often you were seen. Includes the new precisionquincy.com and the old pqovens.com.",
  "Non-Brand Impressions": "How often you showed up for searches that didn't include your name, like \"composite curing oven.\" These are buyers looking for what you make who may not know you yet, the audience search work is meant to grow.",
  "Google Clicks": "How many times someone clicked from Google to your website. Google keeps most search terms private, so only a few clicks can be tied to the exact search.",
  "Average Non-Brand Position": "Your average spot in Google for searches that don't include your name. 1 is the first result, and page one holds about the first 10. A smaller number is better.",
  "Top 3 Impression Share": "Out of every time you appeared in Google, how often you were one of the top three results. The top three get most of the clicks, so higher is better.",
  "Striking-Distance Searches": "Searches without your name where you already rank 4th to 15th, on or just past page one, and showed up at least 10 times. These are the best chances to move into the top three.",
  "Non-Brand Searches With A Click": "How many different searches without your name sent at least one visitor. More of these means you're reaching buyers through more topics.",
  "Organic Sessions": "Visits to your website from unpaid search results on Google, Bing, and other search engines, as recorded by Google Analytics.",
  "Bing Impressions": "How many times one of your pages showed up in Bing search results, whether or not anyone clicked. Bing also feeds Microsoft Copilot and DuckDuckGo.",
  "Bing Clicks": "How many times someone clicked from Bing search results to your website, as reported by Bing Webmaster Tools.",
  "Deals Created": "New deals in HubSpot this period where the person first found you through a search engine.",
  "Pipeline Created": "The total dollar value of those new deals. Deals without an amount entered count as $0, so the real value may be higher.",
  "Closed Won, All Time": "How many deals that started from search have ever been won. HubSpot credits only where a deal first came from, so search that helped later in a deal isn't counted.",
};

export function SearchVisibility() {
  const { client, clientId } = useAudience();
  const { grain, current, previous } = useDashboardPeriod();
  const view = useMemo(() => searchView(current, previous), [current, previous]);
  const reach = useMemo(() => reachSeries(grain, current), [grain, current]);

  if (clientId !== "pq" || client.standIn) {
    return <p className="lede">{client.name} is a stand-in. Search visibility has no warehouse rows for that client.</p>;
  }

  const { now, then, search, visits, bing, deals } = view;
  const searchCounted = countedLine(search, "Google Search Console", searchFrom);
  const priorSearch = Boolean(view.previousSearch) && previous.from >= searchFrom;
  const priorVisits = previous.from >= ga4From;
  const priorBing = previous.from >= bingFrom;
  const pick = <T,>(value: T) => (priorSearch ? value : null);

  return (
    <>
      <SearchSection id="google-reach" summary={`How often ${client.name} appears in Google results, and how many people click through to the site.`}>
        <div className="score">
          <Metric
            name="Google Impressions"
            about={meaning["Google Impressions"]}
            source="Google Search Console"
            value={search ? number(now.impressions) : null}
            change={<DeltaPill value={pick(percentChange(now.impressions, then.impressions))} label="Change in Google impressions" />}
            notes={[searchCounted]}
          />
          <Metric
            name="Non-Brand Impressions"
            about={meaning["Non-Brand Impressions"]}
            source="Google Search Console"
            value={search ? number(now.nonbrandImpressions) : null}
            change={<DeltaPill value={pick(percentChange(now.nonbrandImpressions, then.nonbrandImpressions))} label="Change in non-brand impressions" />}
            notes={[searchCounted]}
          />
          <Metric
            name="Google Clicks"
            about={meaning["Google Clicks"]}
            source="Google Search Console"
            value={search ? number(now.clicks) : null}
            change={<DeltaPill value={pick(percentChange(now.clicks, then.clicks))} label="Change in Google clicks" />}
            notes={search && now.clicks ? [`${number(now.nonbrandClicks)} came from a non-brand search Google could name.`, searchCounted] : [searchCounted]}
          />
          <Metric
            name="Average Non-Brand Position"
            about={meaning["Average Non-Brand Position"]}
            source="Google Search Console"
            value={search && now.position != null ? formatPosition(now.position) : null}
            change={<PointPill now={now.position} then={pick(then.position)} unit="positions" sense="lower" digits={1} label="Change in average non-brand position" />}
            notes={[searchCounted]}
          />
        </div>
        <ReachTrend key={`${grain}-${current.id}`} grain={reach.grain} points={reach.points} custom={grain === "custom"} />
      </SearchSection>

      <SearchSection id="google-rankings" summary="Where your pages rank in Google, and which searches are closest to the top three results.">
        <div className="score search-score">
          <Metric
            name="Top 3 Impression Share"
            about={meaning["Top 3 Impression Share"]}
            source="Google Search Console"
            value={search && now.top3Share != null ? formatShare(now.top3Share) : null}
            change={<PointPill now={now.top3Share == null ? null : now.top3Share * 100} then={pick(then.top3Share == null ? null : then.top3Share * 100)} unit="pts" sense="higher" digits={1} label="Change in top 3 impression share" />}
            notes={[searchCounted]}
          />
          <Metric
            name="Striking-Distance Searches"
            about={meaning["Striking-Distance Searches"]}
            source="Google Search Console"
            value={search ? number(view.strikingCount) : null}
            change={<DeltaPill value={pick(percentChange(view.strikingCount, view.previousStrikingCount))} label="Change in striking-distance searches" />}
            notes={[searchCounted]}
          />
          <Metric
            name="Non-Brand Searches With A Click"
            about={meaning["Non-Brand Searches With A Click"]}
            source="Google Search Console"
            value={search ? number(view.clickedCount) : null}
            change={<DeltaPill value={pick(percentChange(view.clickedCount, view.previousClickedCount))} label="Change in non-brand searches with a click" />}
            notes={[searchCounted]}
          />
        </div>
        <QueryTable
          title="Closest To The Top Three"
          rows={view.striking}
          empty="No non-brand search averaged position 4 to 15 with at least 10 impressions in this period."
          note={view.strikingCount > view.striking.length ? `The ${view.striking.length} with the most impressions, of ${number(view.strikingCount)}.` : "Sorted by impressions."}
        />
        <QueryTable
          title="Non-Brand Searches That Sent Clicks"
          rows={view.queries}
          empty="No non-brand search Google names sent a click in this period."
          note="Sorted by clicks. Google withholds low-volume searches, so this is a floor."
        />
      </SearchSection>

      <SearchSection id="google-pages" summary="The pages people land on after clicking a Google result.">
        <PageTable rows={view.pages} compare={priorSearch} />
      </SearchSection>

      <SearchSection id="other-search" summary="Every unpaid search visit to the site from any search engine, plus Bing on its own.">
        <div className="score search-score">
          <Metric
            name="Organic Sessions"
            about={meaning["Organic Sessions"]}
            source="Google Analytics 4"
            value={visits.span ? number(visits.organic) : null}
            change={<DeltaPill value={priorVisits ? percentChange(visits.organic, visits.previousOrganic) : null} label="Change in organic sessions" />}
            notes={[countedLine(visits.span, "Google Analytics", visits.span?.from ?? "")]}
          />
          <Metric
            name="Bing Impressions"
            about={meaning["Bing Impressions"]}
            source="Bing Webmaster Tools"
            value={bing.span ? number(bing.impressions) : null}
            change={<DeltaPill value={priorBing ? percentChange(bing.impressions, bing.previousImpressions) : null} label="Change in Bing impressions" />}
            notes={[countedLine(bing.span, "Bing Webmaster Tools", bingFrom)]}
          />
          <Metric
            name="Bing Clicks"
            about={meaning["Bing Clicks"]}
            source="Bing Webmaster Tools"
            value={bing.span ? number(bing.clicks) : null}
            change={<DeltaPill value={priorBing ? percentChange(bing.clicks, bing.previousClicks) : null} label="Change in Bing clicks" />}
            notes={[countedLine(bing.span, "Bing Webmaster Tools", bingFrom)]}
          />
        </div>
      </SearchSection>

      <SearchSection id="organic-deals" summary="HubSpot deals from people who first found you through a search engine.">
        <div className="score search-score">
          <Metric
            name="Deals Created"
            about={meaning["Deals Created"]}
            source="HubSpot"
            value={number(deals.created)}
            change={<DeltaPill value={percentChange(deals.created, deals.previousCreated)} label="Change in organic-source deals created" />}
            notes={[`${number(deals.open)} still open.`, `${current.label}, through December 11, 2026`]}
          />
          <Metric
            name="Pipeline Created"
            about={meaning["Pipeline Created"]}
            source="HubSpot"
            value={pipelineMoney(deals.amount)}
            change={<DeltaPill value={deals.amount ? percentChange(deals.amount, deals.previousAmount) : null} label="Change in organic-source pipeline" />}
            notes={[
              ...(deals.unpriced ? [`${number(deals.unpriced)} of ${number(deals.created)} ${deals.created === 1 ? "deal has" : "deals have"} no amount in HubSpot yet.`] : []),
              `${current.label}, through December 11, 2026`,
            ]}
          />
          <Metric
            name="Closed Won, All Time"
            about={meaning["Closed Won, All Time"]}
            source="HubSpot"
            value={number(deals.organicWon)}
            change={null}
            notes={[`Out of ${number(deals.organicTotal)} organic-search deals created since ${longDate(deals.organicSince)}.`]}
          />
        </div>
      </SearchSection>

      <AiVisibility clientName={client.name} />
    </>
  );
}

function ReachTrend({ grain, points, custom }: { grain: Exclude<Grain, "custom">; points: ReachPoint[]; custom: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.oldImpressions + point.newImpressions));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const around = weeklyAroundMove();
  const name = bucketName[grain];
  const anyPartial = points.some((point) => point.partial);

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>Google Impressions {name.caption}</figcaption>
      {around.before != null && around.after != null ? (
        <p className="search-takeaway">
          {number(around.before)} a week before the domain move, {number(around.after)} a week since
          <span className={around.after >= around.before ? "up" : "down"}> ({around.after >= around.before ? "+" : "−"}{formatShare(Math.abs(around.after - around.before) / around.before)})</span>.
        </p>
      ) : null}
      <div className="mom-board">
        <div className="mom-legend">
          <span><i className="swatch search-new" />precisionquincy.com</span>
          <span><i className="swatch search-old" />pqovens.com (old domain)</span>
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
              const total = point.oldImpressions + point.newImpressions;
              const newHeight = (point.newImpressions / scale) * 100;
              const oldHeight = (point.oldImpressions / scale) * 100;
              const tipId = `reach-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${number(total)} Google impressions`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {point.move ? <span className="search-move" style={{ bottom: `calc(${((total / scale) * 100).toFixed(2)}% + 6px)` }}>Domain move</span> : null}
                    {point.newImpressions ? <span className={`search-fill new${point.oldImpressions ? "" : " top"}${point.partial ? " partial" : ""}`} style={{ height: `${newHeight}%` }} /> : null}
                    {point.oldImpressions ? <span className={`search-fill old${point.partial ? " partial" : ""}`} style={{ bottom: `${newHeight}%`, height: `${oldHeight}%` }} /> : null}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${(total / scale) * 100}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>Google impressions <b>{number(total)}</b></span>
                          <ul>
                            <li><i className="search-new" />precisionquincy.com<b>{number(point.newImpressions)}</b></li>
                            <li><i className="search-old" />pqovens.com<b>{number(point.oldImpressions)}</b></li>
                          </ul>
                          <span className="search-pop-foot">Google clicks <b>{number(point.clicks)}</b></span>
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
        Each column is {name.each}{custom ? ", across the whole Search Console history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. precisionquincy.com replaced pqovens.com on {longDate(newDomainFrom)}, so both Search Console properties are stacked. Search Console runs {longDate(searchFrom)} through {longDate(searchTo)}{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function QueryTable({ title, rows, empty, note }: { title: string; rows: QueryStat[]; empty: string; note: string }) {
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Search</th>
                <th className="num">Impressions</th>
                <th className="num">Position</th>
                <th className="num">Clicks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.query}>
                  <td className="search-label" title={row.query}>{row.query}</td>
                  <td className="num">{number(row.impressions)}</td>
                  <td className="num">{formatPosition(row.position)}</td>
                  <td className="num">{number(row.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">{rows.length ? note : empty}</p>
    </figure>
  );
}

function PageTable({ rows, compare }: { rows: PageStat[]; compare: boolean }) {
  return (
    <figure className="chart">
      <figcaption>Pages With The Most Google Clicks</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Page</th>
                <th className="num">Impressions</th>
                <th className="num">Clicks</th>
                <th className="num">Clicks before</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.path}>
                  <td className="search-label" title={row.path}>{row.path}</td>
                  <td className="num">{number(row.impressions)}</td>
                  <td className="num">{number(row.clicks)}</td>
                  <td className="num">{compare ? number(row.previousClicks) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length
          ? "Includes brand and non-brand searches; Search Console doesn't store the search and the page together. Pages that start with pqovens.com are on the old domain. Clicks before is the comparison period."
          : "No page had a Google click in this period."}
      </p>
    </figure>
  );
}
