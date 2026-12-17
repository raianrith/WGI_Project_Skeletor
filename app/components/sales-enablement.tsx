"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { shortDate } from "@/lib/period-buckets";
import {
  complexityName,
  pipelineName,
  pipelineOrder,
  salesFrom,
  salesSeries,
  salesTo,
  salesView,
  type ComplexitySpeed,
  type FieldStat,
  type Outcome,
  type PipelineSpeed,
  type SalesPoint,
  type StageRow,
} from "@/lib/sales-enablement";
import { formatShare, percentChange } from "@/lib/search-visibility";
import { longDate, type Grain } from "@/lib/spans";
import { bucketName, compact, countedLine, Metric, niceStep, number, PageSection, PointPill } from "./search-parts";
import { DeltaPill } from "./ui/delta-pill";

const meaning = {
  opened: "New deals sales opened in HubSpot in this period, across new ovens, parts, onsite visits, and retrofits. Each one is usually a quote someone asked for.",
  sent: "Deals that moved past quoting to the customer’s decision in this period. That is the closest HubSpot gets to “the quote went out.”",
  ovenDays: "For new oven quotes that went out in this period, the typical number of days from opening the deal to sending the quote. Half were faster, half slower.",
  backlog: "New oven deals still being quoted that have sat in the same quoting stage for 30 days or more, as of the latest HubSpot data.",
  amount: "The share of new deals with a dollar amount. Without it, pipeline value and forecasts undercount.",
  owner: "The share of new deals assigned to a salesperson in HubSpot. An owner is how reminders, reports, and handoffs know who is responsible.",
  activity: "The share of new deals with any notes, logged calls or emails, or a next step. This is how anyone else can see where a deal stands.",
  reason: "The share of closed deals with a reason for winning or losing. Reasons show which objections or competitors cost deals.",
  open: "Deals still being worked, across all four pipelines, as of the latest HubSpot data.",
  stuck: "Open deals that have not changed stage in 90 days or more. Many are likely dead and should be closed or revived.",
  overdue: "Open deals whose expected close date has already passed. Most open deals have no expected close date at all.",
  closed: "Deals marked won or lost in this period.",
  won: "Deals marked won in HubSpot in this period.",
  winRate: "Won deals out of all deals closed in this period. HubSpot only shows the deals sales marks won, so this undercounts if orders are recorded elsewhere.",
  wonAmount: "The dollar value of deals marked won in this period.",
};

const pipelineClass = { oven: "sales-oven", parts: "sales-parts", onsite: "sales-onsite", retrofit: "sales-retrofit" } as const;
const rate = (part: number, whole: number) => (whole ? part / whole : null);
const share = (part: number, whole: number) => (whole ? formatShare(part / whole) : "—");
const dollars = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

function daysText(value: number | null) {
  if (value == null) return null;
  if (value < 1) return "Same day";
  const whole = Math.round(value);
  return `${whole} ${whole === 1 ? "day" : "days"}`;
}

export function SalesEnablement() {
  const { client } = useAudience();
  const { grain, current, previous } = useDashboardPeriod();
  const view = useMemo(() => salesView(current, previous), [current, previous]);
  const series = useMemo(() => salesSeries(grain, current), [grain, current]);
  const counted = !view.span && current.from > salesTo ? `HubSpot deals run through ${longDate(salesTo)}` : countedLine(view.span, "HubSpot deals", salesFrom);
  const asOf = `As of ${longDate(salesTo)}.`;
  const { quoting, hygiene, movement, outcomes } = view;
  const field = (rows: FieldStat[], name: string) => rows.find((row) => row.name === name)!;
  const fieldRate = (rows: FieldStat[], name: string) => rate(field(rows, name).filled, field(rows, name).of);
  const activity = (rows: FieldStat[]) => Math.max(fieldRate(rows, "Notes or logged activity") ?? 0, fieldRate(rows, "Next step") ?? 0);
  const winRate = rate(outcomes.now.won, outcomes.now.closed);
  const winRateThen = outcomes.then ? rate(outcomes.then.won, outcomes.then.closed) : null;

  return (
    <div className="sales-page">
      <PageSection
        id="sales-quotes"
        marker={1}
        title="Are Quotes Getting Out Fast?"
        summary={`How many quote requests ${client.name}’s sales team opened, and how long customers waited for a quote.`}
      >
        <div className="score">
          <Metric
            name="Deals Opened"
            about={meaning.opened}
            source="HubSpot"
            value={view.span ? number(quoting.now.opened) : null}
            change={<DeltaPill value={quoting.then ? percentChange(quoting.now.opened, quoting.then.opened) : null} label="Change in deals opened" />}
            notes={[counted]}
          />
          <Metric
            name="Quotes Sent"
            about={meaning.sent}
            source="HubSpot"
            value={view.span ? number(quoting.now.sent) : null}
            change={<DeltaPill value={quoting.then ? percentChange(quoting.now.sent, quoting.then.sent) : null} label="Change in quotes sent" />}
            notes={[`${number(quoting.now.ovenSent)} of them for new ovens.`, counted]}
          />
          <Metric
            name="Days To Send An Oven Quote"
            about={meaning.ovenDays}
            source="HubSpot"
            value={daysText(quoting.now.ovenDays)}
            change={<DeltaPill value={quoting.then?.ovenDays && quoting.now.ovenDays != null ? percentChange(quoting.now.ovenDays, quoting.then.ovenDays) : null} sense="lower" label="Change in days to send an oven quote" />}
            notes={["Typical time from opening the deal to sending the quote.", counted]}
          />
          <Metric
            name="Oven Quotes Waiting 30+ Days"
            about={meaning.backlog}
            source="HubSpot"
            value={number(view.backlog.ovenQuotesOld)}
            change={null}
            notes={[`Of ${number(view.backlog.ovenQuotes)} oven deals still being quoted.`, asOf]}
          />
        </div>
        <DealTrend key={`${grain}-${current.id}`} grain={series.grain} points={series.points} custom={grain === "custom"} trimmed={series.trimmed} />
        <div className="sales-stack">
          <SpeedTable rows={quoting.now.pipelines} />
          <ComplexityTable rows={quoting.now.complexity} />
        </div>
      </PageSection>

      <PageSection
        id="sales-crm"
        marker={2}
        title="Are Reps Working Deals In HubSpot?"
        summary="How complete each deal record is. When the details live in HubSpot, anyone can see where a deal stands and marketing can tell what helps close it."
      >
        <div className="score">
          <Metric
            name="Deals With An Amount"
            about={meaning.amount}
            source="HubSpot"
            value={view.span && fieldRate(hygiene, "Deal amount") != null ? formatShare(fieldRate(hygiene, "Deal amount")!) : null}
            change={null}
            notes={[`${number(field(hygiene, "Deal amount").filled)} of ${number(field(hygiene, "Deal amount").of)} new deals.`, counted]}
          />
          <Metric
            name="Deals With An Owner"
            about={meaning.owner}
            source="HubSpot"
            value={view.span && fieldRate(hygiene, "Deal owner") != null ? formatShare(fieldRate(hygiene, "Deal owner")!) : null}
            change={null}
            notes={[`${number(field(hygiene, "Deal owner").filled)} of ${number(field(hygiene, "Deal owner").of)} new deals.`, counted]}
          />
          <Metric
            name="Deals With Notes Or A Next Step"
            about={meaning.activity}
            source="HubSpot"
            value={view.span && field(hygiene, "Deal amount").of ? formatShare(activity(hygiene)) : null}
            change={null}
            notes={["Notes, logged calls or emails, or a next step.", counted]}
          />
          <Metric
            name="Closed Deals With A Reason"
            about={meaning.reason}
            source="HubSpot"
            value={view.span && fieldRate(hygiene, "Reason won or lost") != null ? formatShare(fieldRate(hygiene, "Reason won or lost")!) : null}
            change={null}
            notes={[`${number(field(hygiene, "Reason won or lost").filled)} of ${number(field(hygiene, "Reason won or lost").of)} closed.`, counted]}
          />
        </div>
        <HygieneBars rows={view.allHygiene} />
      </PageSection>

      <PageSection
        id="sales-movement"
        marker={3}
        title="Are Deals Moving Forward?"
        summary="Where open deals sit right now, and how many have stopped moving."
      >
        <div className="score">
          <Metric
            name="Open Deals"
            about={meaning.open}
            source="HubSpot"
            value={number(movement.open)}
            change={null}
            notes={[`Worth ${dollars(movement.value)}; ${number(movement.unpriced)} have no amount.`, asOf]}
          />
          <Metric
            name="No Stage Change In 90+ Days"
            about={meaning.stuck}
            source="HubSpot"
            value={number(movement.stuck)}
            change={null}
            notes={[`${share(movement.stuck, movement.open)} of open deals.`, asOf]}
          />
          <Metric
            name="Past Their Close Date"
            about={meaning.overdue}
            source="HubSpot"
            value={number(movement.overdue)}
            change={null}
            notes={[`Only ${number(movement.withClose)} of ${number(movement.open)} open deals have an expected close date.`, asOf]}
          />
          <Metric
            name="Days Before An Oven Deal Is Lost"
            about="For new oven deals marked lost in this period, the typical number of days between opening the deal and closing it as lost."
            source="HubSpot"
            value={daysText(outcomes.now.ovenLostDays)}
            change={null}
            notes={[field(view.allHygiene, "Reason won or lost").filled ? "Typical time from opening to losing the deal." : "No reason is recorded for any of them.", counted]}
          />
        </div>
        <div className="sales-stack">
          <StageTable rows={movement.stages} />
          <OpenTable rows={movement.byPipeline} />
        </div>
      </PageSection>

      <PageSection
        id="sales-revenue"
        marker={4}
        title="Is It Winning Revenue?"
        summary="Deals sales closed in this period, and how many of them HubSpot shows as won."
      >
        <div className="score">
          <Metric
            name="Deals Closed"
            about={meaning.closed}
            source="HubSpot"
            value={view.span ? number(outcomes.now.closed) : null}
            change={<DeltaPill value={outcomes.then ? percentChange(outcomes.now.closed, outcomes.then.closed) : null} sense="neutral" label="Change in deals closed" />}
            notes={[`${number(outcomes.now.lost)} lost.`, counted]}
          />
          <Metric
            name="Deals Won"
            about={meaning.won}
            source="HubSpot"
            value={view.span ? number(outcomes.now.won) : null}
            change={<DeltaPill value={outcomes.then && outcomes.then.won ? percentChange(outcomes.now.won, outcomes.then.won) : null} label="Change in deals won" />}
            notes={[`${number(outcomes.all.won)} since ${longDate(salesFrom)}.`, counted]}
          />
          <Metric
            name="Win Rate"
            about={meaning.winRate}
            source="HubSpot"
            value={view.span && winRate != null ? formatShare(winRate) : null}
            change={<PointPill now={winRate == null ? null : winRate * 100} then={winRateThen == null ? null : winRateThen * 100} unit="pts" sense="higher" digits={1} label="Change in win rate" />}
            notes={[`${share(outcomes.all.won, outcomes.all.closed)} since ${longDate(salesFrom)}.`, counted]}
          />
          <Metric
            name="Won Revenue"
            about={meaning.wonAmount}
            source="HubSpot"
            value={view.span ? dollars(outcomes.now.wonAmount) : null}
            change={null}
            notes={[`${dollars(outcomes.all.wonAmount)} since ${longDate(salesFrom)}.`, counted]}
          />
        </div>
        <OutcomeTable rows={outcomes.now.pipelines} all={outcomes.all} />
      </PageSection>
    </div>
  );
}

function DealTrend({ grain, points, custom, trimmed }: { grain: Exclude<Grain, "custom">; points: SalesPoint[]; custom: boolean; trimmed: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.total));
  const step = niceStep(peak / 4);
  const scale = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);
  const name = bucketName[grain];
  const anyPartial = points.some((point) => point.partial);

  return (
    <figure className={points.length > 8 ? "chart search-trend dense" : "chart search-trend"}>
      <figcaption>Deals Opened {name.caption}</figcaption>
      <div className="mom-board">
        <div className="mom-legend">
          {pipelineOrder.map((id) => <span key={id}><i className={`swatch ${pipelineClass[id]}`} />{pipelineName[id]}</span>)}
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
              const tipId = `sales-tip-${point.id}`;
              const edge = points.length > 3 ? (index < 2 ? " start" : index > points.length * 0.72 ? " end" : "") : "";
              const stack = pipelineOrder.filter((id) => point.opened[id] > 0);
              let floor = 0;
              return (
                <div
                  key={point.id}
                  className={["mom-col", hover === point.id ? "hot" : "", point.selected ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  aria-label={`${point.title}: ${number(point.total)} deals opened`}
                  aria-describedby={tipId}
                  onMouseEnter={() => setHover(point.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(point.id)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {stack.map((id, layer) => {
                      const height = scale ? (point.opened[id] / scale) * 100 : 0;
                      const bottom = floor;
                      floor += height;
                      return (
                        <span
                          key={id}
                          className={`search-fill ai-fill ${pipelineClass[id]}${layer === stack.length - 1 ? " top" : ""}${point.partial ? " partial" : ""}`}
                          style={{ bottom: `${bottom}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    <div className={`mom-pop${edge}`} role="tooltip" id={tipId} style={{ bottom: `calc(${scale ? (point.total / scale) * 100 : 0}% + 10px)` }}>
                      <strong>{point.title}</strong>
                      {point.from > point.to ? null : (
                        <>
                          <span>Deals opened <b>{number(point.total)}</b></span>
                          {stack.length ? (
                            <ul>
                              {stack.map((id) => <li key={id}><i className={pipelineClass[id]} />{pipelineName[id]}<b>{number(point.opened[id])}</b></li>)}
                            </ul>
                          ) : null}
                          <span className="search-pop-foot">Quotes sent <b>{number(point.sent)}</b></span>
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
        Each column is {name.each}{trimmed ? `, showing the ${points.length} around the period picked` : custom ? ", across the HubSpot history" : ""}. The underlined {custom ? "columns overlap the custom range" : "column is the period picked in the top bar"}. Deals run {longDate(salesFrom)} through {longDate(salesTo)}, after the June 2025 imports{anyPartial ? ", so hatched columns are partial" : ""}.
      </p>
    </figure>
  );
}

function SpeedTable({ rows }: { rows: PipelineSpeed[] }) {
  const shown = rows.filter((row) => row.opened || row.sent);
  return (
    <figure className="chart">
      <figcaption>Quote Speed By Pipeline</figcaption>
      {shown.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Pipeline</th>
                <th className="num">Opened</th>
                <th className="num">Sent</th>
                <th className="num">Typical</th>
                <th className="num">In a week</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <td className="search-label"><i className={`swatch ${pipelineClass[row.id]}`} />{pipelineName[row.id]}</td>
                  <td className="num">{number(row.opened)}</td>
                  <td className="num">{number(row.sent)}</td>
                  <td className="num">{daysText(row.days) ?? "—"}</td>
                  <td className="num">{share(row.withinWeek, row.sent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">{shown.length ? "Typical is the median days from opening a deal to sending its quote. In a week is the share of quotes sent within 7 days." : "No deals in this period."}</p>
    </figure>
  );
}

function ComplexityTable({ rows }: { rows: ComplexitySpeed[] }) {
  return (
    <figure className="chart">
      <figcaption>Oven Quote Speed By Complexity</figcaption>
      {rows.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Oven complexity</th>
                <th className="num">Quotes</th>
                <th className="num">Typical</th>
                <th className="num">Average</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id || "none"}>
                  <td>{complexityName[row.id] ?? row.id}</td>
                  <td className="num">{number(row.sent)}</td>
                  <td className="num">{daysText(row.days) ?? "—"}</td>
                  <td className="num">{row.amount == null ? "—" : dollars(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">{rows.length ? "Complexity is the oven type level sales sets on the deal, from simple cabinet ovens (1A) to large custom systems (5). Average is the mean quote amount." : "No oven quotes went out in this period."}</p>
    </figure>
  );
}

function HygieneBars({ rows }: { rows: FieldStat[] }) {
  const empty = rows.filter((row) => row.of && row.filled / row.of < 0.05).map((row) => fieldPhrase[row.name] ?? row.name.toLowerCase());
  const scopeWord = { all: "of new deals", open: "of open deals", closed: "of closed deals" } as const;
  return (
    <figure className="chart">
      <figcaption>What A Complete Deal Record Has</figcaption>
      {empty.length ? <p className="search-takeaway">Almost no deals have {list(empty)}.</p> : null}
      <ol className="lead-funnel sales-fields">
        {rows.map((row) => (
          <li key={row.name}>
            <span className="lead-funnel-name">{row.name}</span>
            <span className="lead-funnel-track"><span style={{ width: `${row.of ? Math.max(row.filled ? 1.5 : 0, (row.filled / row.of) * 100) : 0}%` }} /></span>
            <span className="lead-funnel-num">{share(row.filled, row.of)}</span>
            <span className="lead-funnel-rate">{scopeWord[row.scope]}</span>
          </li>
        ))}
      </ol>
      <p className="chart-note">Every deal opened since {longDate(salesFrom)}, regardless of the period picked. Close dates are checked on open deals and reasons on closed deals.</p>
    </figure>
  );
}

const fieldPhrase: Record<string, string> = {
  "Deal amount": "an amount",
  "Contact attached": "a contact",
  "Deal owner": "an owner",
  "Notes or logged activity": "notes or logged activity",
  "Next step": "a next step",
  "Expected close date": "an expected close date",
  "Reason won or lost": "a reason they were won or lost",
};

function list(items: string[]) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")}, or ${items.at(-1)}`;
}

function StageTable({ rows }: { rows: StageRow[] }) {
  return (
    <figure className="chart">
      <figcaption>Open New Oven Deals By Stage</figcaption>
      <div className="table-scroll">
        <table className="plain search-table">
          <thead>
            <tr>
              <th>Stage</th>
              <th className="num">Deals</th>
              <th className="num">Value</th>
              <th className="num">Days</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td className="search-label" title={row.name}>{row.name}</td>
                <td className="num">{number(row.deals)}</td>
                <td className="num">{dollars(row.value)}</td>
                <td className="num">{row.days == null ? "—" : number(Math.round(row.days))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">Days is the typical number of days deals have sat in that stage, as of {longDate(salesTo)}.</p>
    </figure>
  );
}

function OpenTable({ rows }: { rows: { id: (typeof pipelineOrder)[number]; deals: number; value: number; stuck: number }[] }) {
  return (
    <figure className="chart">
      <figcaption>Open Deals By Pipeline</figcaption>
      <div className="table-scroll">
        <table className="plain search-table">
          <thead>
            <tr>
              <th>Pipeline</th>
              <th className="num">Deals</th>
              <th className="num">Value</th>
              <th className="num">Stalled</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="search-label"><i className={`swatch ${pipelineClass[row.id]}`} />{pipelineName[row.id]}</td>
                <td className="num">{number(row.deals)}</td>
                <td className="num">{dollars(row.value)}</td>
                <td className="num">{share(row.stuck, row.deals)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-note">Stalled is the share with no stage change in 90 days or more, as of {longDate(salesTo)}.</p>
    </figure>
  );
}

function OutcomeTable({ rows, all }: { rows: Outcome[]; all: { won: number; closed: number } }) {
  const shown = rows.filter((row) => row.closed);
  return (
    <figure className="chart">
      <figcaption>Outcomes By Pipeline In This Period</figcaption>
      <p className="search-takeaway">
        HubSpot shows {number(all.won)} won out of {number(all.closed)} deals closed since {shortDate(salesFrom)}, {salesFrom.slice(0, 4)}. Orders are likely being recorded outside HubSpot, so these numbers understate what sales actually wins.
      </p>
      {shown.length ? (
        <div className="table-scroll">
          <table className="plain search-table">
            <thead>
              <tr>
                <th>Pipeline</th>
                <th className="num">Closed</th>
                <th className="num">Won</th>
                <th className="num">Lost</th>
                <th className="num">Win rate</th>
                <th className="num">Won value</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <td className="search-label"><i className={`swatch ${pipelineClass[row.id]}`} />{pipelineName[row.id]}</td>
                  <td className="num">{number(row.closed)}</td>
                  <td className="num">{number(row.won)}</td>
                  <td className="num">{number(row.lost)}</td>
                  <td className="num">{share(row.won, row.closed)}</td>
                  <td className="num">{dollars(row.wonAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="chart-note">
        {shown.length ? "Counted by close date. " : "No deals closed in this period. "}
        The 2,914 parts, onsite, and retrofit deals bulk-closed on June 30, 2025, when those pipelines were set up, are left out.
      </p>
    </figure>
  );
}
