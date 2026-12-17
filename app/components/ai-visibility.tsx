"use client";

import { useMemo, useState } from "react";
import { aiSeries, aiView, toolShare, type AiDeal, type AiPoint, type AiTool, type Engagement, type ToolStat } from "@/lib/ai-visibility";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { pipelineMoney } from "@/lib/pipeline";
import { formatShare, ga4From, ga4To, percentChange, shortDate } from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import { bucketName, compact, countedLine, duration, Metric, niceStep, number, PointPill, SearchSection } from "./search-parts";
import { DeltaPill } from "./ui/delta-pill";

const meaning = {
  sessions: "Visits to your website from links in AI tools like ChatGPT, Gemini, Perplexity, and Claude. Each one is a person who asked an AI a question and was sent to you.",
  share: "AI visits compared with search engine visits. For example, 8% means about 8 AI visits for every 100 search visits. It shows how much AI tools matter next to Google and Bing.",
  engaged: "The share of AI visits where the person really looked around: they stayed 10 seconds or longer, viewed 2 or more pages, or filled out a form. Higher means AI is sending interested people.",
  time: "How long an AI visitor actively spent on your site, on average, with your page on their screen. Longer usually means the page answered what they came for.",
  contacts: "New people in HubSpot whose very first visit to your site came from an AI tool. A contact is someone who gave you their details, usually through a form.",
  deals: "New deals in HubSpot this period where the person first found you through an AI tool like ChatGPT.",
  pipeline: "The total dollar value of those new deals. Deals without an amount entered count as $0, so the real value may be higher.",
  won: "How many deals that started from an AI tool have ever been won. HubSpot credits only where a deal first came from, so AI that helped later in a deal isn't counted.",
};

const toolClass: Record<AiTool, string> = { ChatGPT: "ai-chatgpt", Gemini: "ai-gemini", Perplexity: "ai-perplexity", Claude: "ai-claude" };

const outcome: Record<string, string> = { won: "Won", lost: "Lost", open: "Open" };

function rate(value: Engagement) {
  return value.sessions ? value.engaged / value.sessions : null;
}

function perVisit(value: Engagement) {
  return value.sessions ? value.seconds / value.sessions : null;
}

export function AiVisibility({ clientName }: { clientName: string }) {
  const { grain, current, previous } = useDashboardPeriod();
  const view = useMemo(() => aiView(current, previous), [current, previous]);
  const series = useMemo(() => aiSeries(grain, current), [grain, current]);
  const { now, then, organic, previousOrganic, contacts, deals } = view;
  const prior = previous.from >= ga4From;
  const counted = countedLine(view.span, "Google Analytics", ga4From);
  const share = organic.sessions ? now.sessions / organic.sessions : null;
  const previousShare = prior && previousOrganic.sessions ? then.sessions / previousOrganic.sessions : null;
  const nowRate = rate(now);
  const nowTime = perVisit(now);
  const dealsWindow = `${current.label}, through December 11, 2026`;

  return (
    <>
      <SearchSection id="ai-visits" summary={`How often ChatGPT, Gemini, Perplexity, and Claude send people to ${clientName}, and how engaged those visitors are.`}>
        <div className="score">
          <Metric
            name="AI Assistant Sessions"
            about={meaning.sessions}
            source="Google Analytics 4"
            value={view.span ? number(now.sessions) : null}
            change={<DeltaPill value={prior ? percentChange(now.sessions, then.sessions) : null} label="Change in AI assistant sessions" />}
            notes={[
              view.tools.some((row) => row.now.sessions) ? view.tools.filter((row) => row.now.sessions).map((row) => `${row.name} ${number(row.now.sessions)}`).join(", ") : "No AI assistant visits in this period.",
              counted,
            ]}
          />
          <Metric
            name="AI Share Of Organic"
            about={meaning.share}
            source="Google Analytics 4"
            value={view.span && share != null ? formatShare(share) : null}
            change={<PointPill now={share == null ? null : share * 100} then={previousShare == null ? null : previousShare * 100} unit="pts" sense="higher" digits={1} label="Change in AI share of organic" />}
            notes={[`Next to ${number(organic.sessions)} search engine sessions.`, counted]}
          />
          <Metric
            name="Engaged AI Visits"
            about={meaning.engaged}
            source="Google Analytics 4"
            value={view.span && nowRate != null ? formatShare(nowRate) : null}
            change={<PointPill now={nowRate == null ? null : nowRate * 100} then={prior && rate(then) != null ? rate(then)! * 100 : null} unit="pts" sense="higher" digits={1} label="Change in engaged AI visits" />}
            notes={[rate(organic) != null ? `Search visitors: ${formatShare(rate(organic)!)}.` : "No search visits to compare.", counted]}
          />
          <Metric
            name="Time Per AI Visit"
            about={meaning.time}
            source="Google Analytics 4"
            value={view.span && nowTime != null ? duration(nowTime) : null}
            change={<DeltaPill value={prior ? percentChange(nowTime, perVisit(then)) : null} label="Change in time per AI visit" />}
            notes={[perVisit(organic) != null ? `Search visitors: ${duration(perVisit(organic)!)}.` : "No search visits to compare.", counted]}
          />
        </div>
        <AiTrend key={`${grain}-${current.id}`} grain={series.grain} points={series.points} custom={grain === "custom"} />
        <ToolTable rows={view.tools} organic={organic} compare={prior} />
      </SearchSection>

      <SearchSection id="ai-deals" summary="HubSpot contacts and deals from people who first found you through an AI tool.">
        <div className="score">
          <Metric
            name="Contacts From AI"
            about={meaning.contacts}
            source="HubSpot"
            value={contacts.span ? number(contacts.count) : null}
            change={<DeltaPill value={percentChange(contacts.count, contacts.previous)} label="Change in contacts from AI assistants" />}
            notes={[
              `${number(contacts.opportunities)} of ${number(contacts.total)} since ${longDate(contacts.since)} became opportunities.`,
              countedLine(contacts.span, "HubSpot contacts", contacts.since),
            ]}
          />
          <Metric
            name="Deals Created"
            about={meaning.deals}
            source="HubSpot"
            value={number(deals.created)}
            change={<DeltaPill value={percentChange(deals.created, deals.previousCreated)} label="Change in AI-source deals created" />}
            notes={[`${number(deals.open)} still open.`, dealsWindow]}
          />
          <Metric
            name="Pipeline Created"
            about={meaning.pipeline}
            source="HubSpot"
            value={pipelineMoney(deals.amount)}
            change={<DeltaPill value={deals.amount ? percentChange(deals.amount, deals.previousAmount) : null} label="Change in AI-source pipeline" />}
            notes={[
              ...(deals.unpriced ? [`${number(deals.unpriced)} of ${number(deals.created)} ${deals.created === 1 ? "deal has" : "deals have"} no amount in HubSpot yet.`] : []),
              dealsWindow,
            ]}
          />
          <Metric
            name="Closed Won, All Time"
            about={meaning.won}
            source="HubSpot"
            value={number(deals.won)}
            change={null}
            notes={[`Out of ${number(deals.total)} AI-source deals since ${longDate(deals.since)}, quoted at ${pipelineMoney(deals.quoted)} in total.`]}
          />
        </div>
        <DealTable rows={deals.list} current={current} />
      </SearchSection>
    </>
  );
}

const tools: AiTool[] = ["ChatGPT", "Gemini", "Perplexity", "Claude"];

function AiTrend({ grain, points, custom }: { grain: Exclude<Grain, "custom">; points: AiPoint[]; custom: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.sessions));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const name = bucketName[grain];
  const lead = toolShare();
  const anyPartial = points.some((point) => point.partial);
  const shown = tools.filter((tool) => points.some((point) => point.tools[tool]));

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>AI Assistant Sessions {name.caption}</figcaption>
      {lead.all ? (
        <p className="search-takeaway">{lead.leader} sent {formatShare(lead.share)} of all {number(lead.all)} AI visits since {longDate(ga4From)}.</p>
      ) : null}
      <div className="mom-board">
        <div className="mom-legend">
          {shown.map((tool) => <span key={tool}><i className={`swatch ${toolClass[tool]}`} />{tool}</span>)}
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
              const tipId = `ai-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              const stack = tools.filter((tool) => point.tools[tool]);
              let floor = 0;
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${number(point.sessions)} AI assistant sessions`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {stack.map((tool, layer) => {
                      const height = (point.tools[tool] / scale) * 100;
                      const bottom = floor;
                      floor += height;
                      return (
                        <span
                          key={tool}
                          className={`search-fill ai-fill ${toolClass[tool]}${layer === stack.length - 1 ? " top" : ""}${point.partial ? " partial" : ""}`}
                          style={{ bottom: `${bottom}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${(point.sessions / scale) * 100}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>AI assistant sessions <b>{number(point.sessions)}</b></span>
                          {stack.length ? (
                            <ul>
                              {stack.map((tool) => <li key={tool}><i className={toolClass[tool]} />{tool}<b>{number(point.tools[tool])}</b></li>)}
                            </ul>
                          ) : null}
                          {point.sessions ? <span className="search-pop-foot">Engaged visits <b>{number(point.engaged)} ({formatShare(point.engaged / point.sessions)})</b></span> : null}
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
        Each column is {name.each}{custom ? ", across the whole Google Analytics history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. Google Analytics runs {longDate(ga4From)} through {longDate(ga4To)}{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function ToolTable({ rows, organic, compare }: { rows: ToolStat[]; organic: Engagement; compare: boolean }) {
  const shown = rows.filter((row) => row.now.sessions > 0 || compare);
  return (
    <figure className="chart">
      <figcaption>Which AI Assistants Send Visitors</figcaption>
      {shown.length ? (
        <div className="table-scroll">
          <table className="plain search-table ai-table">
            <thead>
              <tr>
                <th>Assistant</th>
                <th className="num">Sessions</th>
                <th className="num">Engaged</th>
                <th className="num">Time per visit</th>
                <th className="num">Sessions before</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.name}>
                  <td><i className={`swatch ${toolClass[row.name]}`} />{row.name}</td>
                  <td className="num">{number(row.now.sessions)}</td>
                  <td className="num">{rate(row.now) == null ? "—" : formatShare(rate(row.now)!)}</td>
                  <td className="num">{perVisit(row.now) == null ? "—" : duration(perVisit(row.now)!)}</td>
                  <td className="num">{compare ? number(row.previousSessions) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Search engines, for comparison</td>
                <td className="num">{number(organic.sessions)}</td>
                <td className="num">{rate(organic) == null ? "—" : formatShare(rate(organic)!)}</td>
                <td className="num">{perVisit(organic) == null ? "—" : duration(perVisit(organic)!)}</td>
                <td className="num" />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {shown.length
          ? "Engaged visits lasted 10 seconds or longer, viewed 2 or more pages, or filled out a form. Sessions before is the comparison period."
          : "No AI assistant sent a visit in this period."}
      </p>
    </figure>
  );
}

function DealTable({ rows, current }: { rows: AiDeal[]; current: { from: string; to: string } }) {
  const shown = rows.slice(0, 10);
  return (
    <figure className="chart">
      <figcaption>Deals That Started From An AI Assistant</figcaption>
      {shown.length ? (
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
              {shown.map((row) => (
                <tr key={row.id} className={row.created >= current.from && row.created <= current.to ? "ai-in-period" : undefined}>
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
        {shown.length
          ? `${rows.length > shown.length ? `The ${shown.length} newest of ${number(rows.length)}. ` : ""}HubSpot deals whose original source is AI referrals${shown.some((row) => row.created >= current.from && row.created <= current.to) ? "; bold rows were created in the selected period" : ""}.`
          : "No HubSpot deal has AI referrals as its original source yet."}
      </p>
    </figure>
  );
}
