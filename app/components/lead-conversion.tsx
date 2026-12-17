"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import {
  dealsTo,
  formName,
  leadSeries,
  leadsFrom,
  leadsTo,
  leadView,
  sourceName,
  type FormStat,
  type LeadDeal,
  type LeadForm,
  type LeadPoint,
  type LeadView,
  type SourceStat,
  type WaitBand,
} from "@/lib/lead-conversion";
import { shortDate } from "@/lib/period-buckets";
import { formatShare, percentChange } from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import { GrowthStanding } from "./growth-standing";
import { bucketName, compact, countedLine, Metric, niceStep, number, PageSection, PointPill } from "./search-parts";
import { DeltaPill } from "./ui/delta-pill";

const meaning = {
  contacts: "People who gave Precision Quincy their details for the first time, usually by filling out a form on the website. The one-time import of older contacts is left out.",
  quotes: "New contacts whose first form was a quote request. These people already have a project in mind.",
  asks: "New contacts whose first form was a general contact form or a service and repair request.",
  early: "New contacts who started by downloading the purchasing guide or asking for a retrofit assessment. They are usually earlier in their research.",
  owner: "How many new contacts were given a salesperson within an hour of signing up. Fast follow-up makes a reply more likely.",
  qualified: "New contacts HubSpot marked as sales qualified, meaning sales should reach out. Form fills are marked this way automatically.",
  opportunities: "New contacts who reached the opportunity stage, which usually means sales opened a quote or deal for them.",
  speed: "The typical number of days between someone becoming a contact and becoming an opportunity. Half took less time, half took more.",
  waiting: "Contacts who filled out a form but have no deal and never became an opportunity. These are the people nurture has to keep warm.",
  returned: "Contacts who filled out another form at least a day after their first one. Coming back is a sign of growing interest.",
  late: "Contacts who became an opportunity 30 days or more after first signing up. Something kept them interested until they were ready.",
  deals: "New HubSpot deals attached to the contacts counted on this page, created in this period.",
  pipeline: "The total dollar value of those new deals, including ones since lost. Deals without an amount count as $0.",
  open: "How many of those deals are still being worked, and what they are worth.",
  won: "How many of those deals are marked won in HubSpot.",
};

type ChartGroup = "quote" | "ask" | "early" | "other";
const chartGroups: { id: ChartGroup; name: string; forms: LeadForm[] }[] = [
  { id: "quote", name: "Quote requests", forms: ["quote"] },
  { id: "ask", name: "Contact and service forms", forms: ["contact", "service"] },
  { id: "early", name: "Guide and assessment", forms: ["guide", "assessment"] },
  { id: "other", name: "Added by sales or no form", forms: ["sales", "none"] },
];

const outcome: Record<string, string> = { won: "Won", lost: "Lost", open: "Open" };
const rate = (part: number, whole: number) => (whole ? part / whole : null);
const share = (part: number, whole: number) => (whole ? formatShare(part / whole) : "—");
const dollars = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;
const shortForm: Record<LeadForm, string> = { quote: "Quote request", contact: "Contact", service: "Service", guide: "Guide", assessment: "Assessment", sales: "Added by sales", none: "No form" };

export function LeadConversion() {
  const { client, clientId } = useAudience();
  const { grain, current, previous } = useDashboardPeriod();
  const view = useMemo(() => leadView(current, previous), [current, previous]);
  const series = useMemo(() => leadSeries(grain, current), [grain, current]);
  const counted = !view.span && current.from > leadsTo ? `HubSpot contacts run through ${longDate(leadsTo)}` : countedLine(view.span, "HubSpot", leadsFrom);
  const dealsCounted = !view.revenue.span && current.from > dealsTo ? `HubSpot deals run through ${longDate(dealsTo)}` : countedLine(view.revenue.span, "HubSpot", leadsFrom);
  const { capture, handoff, warm, revenue } = view;
  const now = capture.now;
  const then = capture.then;
  const reach = rate(handoff.now.opportunities, handoff.now.contacts);
  const reachThen = handoff.then ? rate(handoff.then.opportunities, handoff.then.contacts) : null;
  const fast = rate(handoff.now.ownedFast, handoff.now.contacts);
  const fastThen = handoff.then ? rate(handoff.then.ownedFast, handoff.then.contacts) : null;

  return (
    <div className="lead-page">
      <PageSection
        id="leads-capture"
        marker={1}
        title="Are We Capturing The Right Contacts?"
        summary={`New people who reached out to ${client.name}, and which forms they used. Quote requests come from buyers with a project in hand.`}
      >
        <div className="score">
          <Metric
            name="New Contacts"
            about={meaning.contacts}
            source="HubSpot"
            value={view.span ? number(now.contacts) : null}
            change={<DeltaPill value={then ? percentChange(now.contacts, then.contacts) : null} label="Change in new contacts" />}
            notes={[now.contacts ? `${share(now.forms, now.contacts)} came through a website form.` : "No new contacts in this period.", counted]}
          />
          <Metric
            name="Quote Requests"
            about={meaning.quotes}
            source="HubSpot"
            value={view.span ? number(now.quotes) : null}
            change={<DeltaPill value={then ? percentChange(now.quotes, then.quotes) : null} label="Change in quote requests" />}
            notes={[now.contacts ? `${share(now.quotes, now.contacts)} of new contacts.` : "No new contacts in this period.", counted]}
          />
          <Metric
            name="Contact And Service Forms"
            about={meaning.asks}
            source="HubSpot"
            value={view.span ? number(now.asks) : null}
            change={<DeltaPill value={then ? percentChange(now.asks, then.asks) : null} label="Change in contact and service forms" />}
            notes={[now.contacts ? `${share(now.asks, now.contacts)} of new contacts.` : "No new contacts in this period.", counted]}
          />
          <Metric
            name="Early Research Forms"
            about={meaning.early}
            source="HubSpot"
            value={view.span ? number(now.early) : null}
            change={<DeltaPill value={then ? percentChange(now.early, then.early) : null} label="Change in early research forms" />}
            notes={["Purchasing guide downloads and retrofit assessments.", counted]}
          />
        </div>
        <ContactTrend key={`${grain}-${current.id}`} grain={series.grain} points={series.points} custom={grain === "custom"} trimmed={series.trimmed} />
        <div className="lead-pair">
          <FormTable rows={view.forms} />
          <SourceTable rows={view.sources} />
        </div>
      </PageSection>

      <PageSection
        id="leads-handoff"
        marker={2}
        title="Are They Reaching Sales Fast?"
        summary="How quickly a new contact gets a salesperson, and how many turn into real opportunities."
      >
        <div className="score">
          <Metric
            name="Owner Within An Hour"
            about={meaning.owner}
            source="HubSpot"
            value={view.span && fast != null ? formatShare(fast) : null}
            change={<PointPill now={fast == null ? null : fast * 100} then={fastThen == null ? null : fastThen * 100} unit="pts" sense="higher" digits={1} label="Change in owner within an hour" />}
            notes={[
              `${number(handoff.now.contacts - handoff.now.owned)} of ${number(handoff.now.contacts)} still have no owner.`,
              counted,
            ]}
          />
          <Metric
            name="Sales Qualified"
            about={meaning.qualified}
            source="HubSpot"
            value={view.span ? number(handoff.now.qualified) : null}
            change={<DeltaPill value={handoff.then ? percentChange(handoff.now.qualified, handoff.then.qualified) : null} label="Change in sales qualified contacts" />}
            notes={[
              handoff.now.qualified ? `${share(handoff.now.qualifiedFast, handoff.now.qualified)} within an hour of signing up.` : "None marked sales qualified.",
              counted,
            ]}
          />
          <Metric
            name="Became Opportunities"
            about={meaning.opportunities}
            source="HubSpot"
            value={view.span ? number(handoff.now.opportunities) : null}
            change={<PointPill now={reach == null ? null : reach * 100} then={reachThen == null ? null : reachThen * 100} unit="pts" sense="higher" digits={1} label="Change in share that became opportunities" />}
            notes={[reach == null ? "No new contacts in this period." : `${formatShare(reach)} of new contacts.`, counted]}
          />
          <Metric
            name="Days To Opportunity"
            about={meaning.speed}
            source="HubSpot"
            value={handoff.now.daysToOpportunity == null ? null : days(handoff.now.daysToOpportunity)}
            change={<DeltaPill value={handoff.then?.daysToOpportunity != null && handoff.now.daysToOpportunity != null && handoff.then.daysToOpportunity > 0 ? percentChange(handoff.now.daysToOpportunity, handoff.then.daysToOpportunity) : null} sense="lower" label="Change in days to opportunity" />}
            notes={["Typical time from first form to opportunity.", counted]}
          />
        </div>
        <Funnel view={view} />
      </PageSection>

      <PageSection
        id="leads-warm"
        marker={3}
        title="Are We Keeping Them Warm?"
        summary="People who are not ready yet: who is still waiting, who came back on their own, and who converted later."
      >
        <div className="score search-score">
          <Metric
            name="Waiting Without A Deal"
            about={meaning.waiting}
            source="HubSpot"
            value={view.span ? number(view.waiting.count) : null}
            change={null}
            notes={[
              `${number(view.waiting.quotes)} of them asked for a quote.`,
              `Signed up ${view.span ? spanWords(view.span) : "in this period"}, as of ${longDate(leadsTo)}.`,
            ]}
          />
          <Metric
            name="Came Back"
            about={meaning.returned}
            source="HubSpot"
            value={view.span ? number(warm.now.returned) : null}
            change={<DeltaPill value={warm.then ? percentChange(warm.now.returned, warm.then.returned) : null} label="Change in contacts who came back" />}
            notes={["Filled out another form in this period.", counted]}
          />
          <Metric
            name="Late Opportunities"
            about={meaning.late}
            source="HubSpot"
            value={view.span ? number(warm.now.late) : null}
            change={<DeltaPill value={warm.then ? percentChange(warm.now.late, warm.then.late) : null} label="Change in late opportunities" />}
            notes={[
              warm.now.reached ? `${number(warm.now.late)} of the ${number(warm.now.reached)} contacts who became opportunities in this period, including people who signed up earlier.` : "No one became an opportunity in this period.",
              counted,
            ]}
          />
        </div>
        <WaitTable bands={view.allWaiting.bands} total={view.allWaiting.count} quotes={view.allWaiting.quotes} />
      </PageSection>

      <PageSection
        id="leads-revenue"
        marker={4}
        title="Do They Turn Into Revenue?"
        summary="Deals opened for these contacts, what they are worth, and how they ended."
      >
        <div className="score">
          <Metric
            name="Deals Created"
            about={meaning.deals}
            source="HubSpot"
            value={revenue.span ? number(revenue.now.created) : null}
            change={<DeltaPill value={revenue.then ? percentChange(revenue.now.created, revenue.then.created) : null} label="Change in deals created" />}
            notes={[`${number(revenue.now.lost)} lost so far.`, dealsCounted]}
          />
          <Metric
            name="Pipeline Created"
            about={meaning.pipeline}
            source="HubSpot"
            value={revenue.span ? dollars(revenue.now.amount) : null}
            change={<DeltaPill value={revenue.then && revenue.now.amount ? percentChange(revenue.now.amount, revenue.then.amount) : null} label="Change in pipeline created" />}
            notes={[
              ...(revenue.now.unpriced ? [`${number(revenue.now.unpriced)} of ${number(revenue.now.created)} ${revenue.now.created === 1 ? "deal has" : "deals have"} no amount yet.`] : []),
              dealsCounted,
            ]}
          />
          <Metric
            name="Still Open"
            about={meaning.open}
            source="HubSpot"
            value={revenue.span ? number(revenue.now.open) : null}
            change={null}
            notes={[`Worth ${dollars(revenue.now.openAmount)}.`, dealsCounted]}
          />
          <Metric
            name="Deals Won"
            about={meaning.won}
            source="HubSpot"
            value={revenue.span ? number(revenue.now.won) : null}
            change={null}
            notes={[
              revenue.now.won ? `Worth ${dollars(revenue.now.wonAmount)}.` : `${number(revenue.allTime.won)} of ${number(revenue.allTime.closed)} closed deals since ${longDate(leadsFrom)}.`,
              dealsCounted,
            ]}
          />
        </div>
        <DealTable rows={revenue.now.list} created={revenue.now.created} won={revenue.allTime.won} closed={revenue.allTime.closed} />
      </PageSection>

      <PageSection
        id="leads-standing"
        title="Where Lead Conversion Stands"
        summary="How the lead conversion capabilities score today against their target, and the work planned to close the gap. Scores come from the Growth Engine."
      >
        <GrowthStanding clientId={clientId} clientName={client.name} chapterId="leads" topic="Lead conversion" />
      </PageSection>
    </div>
  );
}

function days(value: number) {
  if (value < 1) return "Same day";
  const whole = Math.round(value);
  return `${whole} ${whole === 1 ? "day" : "days"}`;
}

function spanWords(span: { from: string; to: string }) {
  return `${shortDate(span.from)} to ${shortDate(span.to)}`;
}

function ContactTrend({ grain, points, custom, trimmed }: { grain: Exclude<Grain, "custom">; points: LeadPoint[]; custom: boolean; trimmed: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.total));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const name = bucketName[grain];
  const anyPartial = points.some((point) => point.partial);
  const groupCount = (point: LeadPoint, group: (typeof chartGroups)[number]) => group.forms.reduce((sum, id) => sum + point.forms[id], 0);
  const picked = points.filter((point) => point.selected);
  const quoteShare = (() => {
    const total = picked.reduce((sum, point) => sum + point.total, 0);
    const quotes = picked.reduce((sum, point) => sum + point.forms.quote, 0);
    const all = points.reduce((sum, point) => sum + point.total, 0);
    const allQuotes = points.reduce((sum, point) => sum + point.forms.quote, 0);
    if (!total || !all) return null;
    return { now: quotes / total, typical: allQuotes / all };
  })();

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>New Contacts {name.caption}</figcaption>
      {quoteShare ? (
        <p className="search-takeaway">
          Quote requests are {formatShare(quoteShare.now)} of new contacts in the period picked, compared with {formatShare(quoteShare.typical)} across the columns shown.
        </p>
      ) : null}
      <div className="mom-board">
        <div className="mom-legend">
          {chartGroups.map((group) => <span key={group.id}><i className={`swatch lead-${group.id}`} />{group.name}</span>)}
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
              const tipId = `lead-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              const stack = chartGroups.filter((group) => groupCount(point, group) > 0);
              let floor = 0;
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${number(point.total)} new contacts`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {stack.map((group, layer) => {
                      const height = scale ? (groupCount(point, group) / scale) * 100 : 0;
                      const bottom = floor;
                      floor += height;
                      return (
                        <span
                          key={group.id}
                          className={`search-fill ai-fill lead-${group.id}${layer === stack.length - 1 ? " top" : ""}${point.partial ? " partial" : ""}`}
                          style={{ bottom: `${bottom}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${scale ? (point.total / scale) * 100 : 0}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>New contacts <b>{number(point.total)}</b></span>
                          {stack.length ? (
                            <ul>
                              {stack.map((group) => <li key={group.id}><i className={`lead-${group.id}`} />{group.name}<b>{number(groupCount(point, group))}</b></li>)}
                            </ul>
                          ) : null}
                          <span className="search-pop-foot">
                            Became opportunities <b>{number(point.opportunities)}</b>
                            {point.total ? <> · <b>{formatShare(point.opportunities / point.total)}</b></> : null}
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
        Each column is {name.each}{trimmed ? `, showing the ${points.length} around the period picked` : custom ? ", across the HubSpot history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. Contacts are grouped by the first form they filled out. HubSpot contacts run {longDate(leadsFrom)} through {longDate(leadsTo)}{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function FormTable({ rows }: { rows: FormStat[] }) {
  const best = rows.filter((row) => row.contacts >= 5).sort((left, right) => right.opportunities / right.contacts - left.opportunities / left.contacts)[0];
  return (
    <figure className="chart">
      <figcaption>Which Forms Lead To Opportunities</figcaption>
      {best ? <p className="search-takeaway">{share(best.opportunities, best.contacts)} of {formName[best.form].toLowerCase()} contacts became opportunities, the highest of any form.</p> : null}
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table lead-table">
            <thead>
              <tr>
                <th>First form</th>
                <th className="num">Contacts</th>
                <th className="num">Opportunities</th>
                <th className="num">Rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.form}>
                  <td className="search-label" title={formName[row.form]}>{formName[row.form]}</td>
                  <td className="num">{number(row.contacts)}</td>
                  <td className="num">{number(row.opportunities)}</td>
                  <td className="num">{share(row.opportunities, row.contacts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">{rows.length ? "Opportunities are contacts who have reached the opportunity stage at any point since they signed up." : "No new contacts in this period."}</p>
    </figure>
  );
}

function SourceTable({ rows }: { rows: SourceStat[] }) {
  return (
    <figure className="chart">
      <figcaption>Where New Contacts Come From</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table lead-table">
            <thead>
              <tr>
                <th>Source</th>
                <th className="num">Contacts</th>
                <th className="num">Quotes</th>
                <th className="num">Opp. rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.source}>
                  <td className="search-label" title={sourceName[row.source]}>{sourceName[row.source]}</td>
                  <td className="num">{number(row.contacts)}</td>
                  <td className="num">{number(row.quotes)}</td>
                  <td className="num">{share(row.opportunities, row.contacts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">{rows.length ? "The source is how each person first found the site, as HubSpot recorded it. Direct means they typed the address or came from a saved link. Opp. rate is the share that became opportunities." : "No new contacts in this period."}</p>
    </figure>
  );
}

function Funnel({ view }: { view: LeadView }) {
  const contacts = view.handoff.now.contacts;
  const steps = [
    { name: "New contacts", value: contacts },
    { name: "Sales qualified", value: view.handoff.now.qualified },
    { name: "Became opportunities", value: view.handoff.now.opportunities },
  ];
  const drop = contacts ? contacts - view.handoff.now.opportunities : 0;
  return (
    <figure className="chart">
      <figcaption>From New Contact To Opportunity</figcaption>
      {contacts ? (
        <p className="search-takeaway">
          {number(drop)} of {number(contacts)} new contacts ({share(drop, contacts)}) have not become an opportunity yet.
        </p>
      ) : null}
      <ol className="lead-funnel">
        {steps.map((step) => (
          <li key={step.name}>
            <span className="lead-funnel-name">{step.name}</span>
            <span className="lead-funnel-track"><span style={{ width: `${contacts ? Math.max(1.5, (step.value / contacts) * 100) : 0}%` }} /></span>
            <span className="lead-funnel-num">{number(step.value)}</span>
            <span className="lead-funnel-rate">{share(step.value, contacts)}</span>
          </li>
        ))}
      </ol>
      <p className="chart-note">
        Every step counts the contacts who signed up in this period. HubSpot marks a form fill sales qualified on its own, so the first real drop shows up at the opportunity step.
      </p>
    </figure>
  );
}

function WaitTable({ bands, total, quotes }: { bands: WaitBand[]; total: number; quotes: number }) {
  const old = bands.slice(2).reduce((sum, band) => sum + band.quotes, 0);
  return (
    <figure className="chart">
      <figcaption>Everyone Still Waiting, By How Long</figcaption>
      <p className="search-takeaway">
        {number(total)} contacts since {longDate(leadsFrom)} have no deal and never became an opportunity, including {number(quotes)} who asked for a quote. {number(old)} of those quote requests are 90 days old or more.
      </p>
      <div className="table-scroll">
        <table className="plain search-table">
          <thead>
            <tr>
              <th>Waiting for</th>
              <th className="num">Contacts</th>
              <th className="num">Quote requests</th>
              <th className="num">Share</th>
            </tr>
          </thead>
          <tbody>
            {bands.map((band) => (
              <tr key={band.label}>
                <td>{band.label}</td>
                <td className="num">{number(band.contacts)}</td>
                <td className="num">{number(band.quotes)}</td>
                <td className="num">{share(band.contacts, total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">
        Counted as of {longDate(leadsTo)}, across all contacts regardless of the period picked. HubSpot has no marketing email, sequence, or lead status activity for these contacts, so this page cannot yet show which nurture emails they received.
      </p>
    </figure>
  );
}

function DealTable({ rows, created, won, closed }: { rows: LeadDeal[]; created: number; won: number; closed: number }) {
  return (
    <figure className="chart">
      <figcaption>Largest Deals From New Contacts In This Period</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table ai-table">
            <thead>
              <tr>
                <th>Deal</th>
                <th className="num">First form</th>
                <th className="num">Created</th>
                <th className="num">Amount</th>
                <th className="num">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.name}-${index}`}>
                  <td className="search-label" title={row.name}>{row.name || "Untitled deal"}</td>
                  <td className="num search-label">{shortForm[row.form]}</td>
                  <td className="num">{`${shortDate(row.created)}, ${row.created.slice(0, 4)}`}</td>
                  <td className="num">{row.amount ? dollars(row.amount) : "No amount"}</td>
                  <td className="num">{outcome[row.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {rows.length ? (created > rows.length ? `The ${rows.length} largest of ${number(created)}. ` : "") : "No deal was opened for new contacts in this period. "}
        {`${number(won)} of ${number(closed)} closed deals from these contacts since ${longDate(leadsFrom)} ${won === 1 ? "is" : "are"} marked won; HubSpot records most wins on separate order deals, so wins here undercount. Deals run through ${longDate(dealsTo)}.`}
      </p>
    </figure>
  );
}
