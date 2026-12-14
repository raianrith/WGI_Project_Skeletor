"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { color } from "@/styles/tokens";
import { monthName } from "@/lib/paid";
import {
  businessLabel,
  complexityLabel,
  countBy,
  fileBounds,
  intakeLabel,
  monthHistory,
  pipelineChoices,
  pipelineCount,
  pipelineLabel,
  pipelineMoney,
  pipelineMonths,
  pipelineView,
  pipelineYears,
  sourceLabel,
  stageLabel,
  stageSlices,
  tally,
  visitRows,
  companyStages,
  contactStages,
  type Period,
  type PipelineChoice,
  type PipelineCompare,
  type PipelineDeal,
} from "@/lib/pipeline";
import { AnalyticsNav, WireHead } from "./wire-chrome";

function move(current: number, previous: number) {
  if (!previous) return "";
  const pct = ((current - previous) / previous) * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

function Bars({ rows }: { rows: { key?: string; label: string; value: number; text?: string }[] }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  if (!rows.length) return <div className="wire-slot">Nothing in this window.</div>;
  return (
    <ul className="mix">
      {rows.slice(0, 8).map((row) => (
        <li key={row.key ?? row.label}>
          <span className="source-name">{row.label}</span>
          <span className="mix-track" aria-hidden="true"><span style={{ width: `${(row.value / max) * 100}%` }} /></span>
          <strong>{row.text ?? row.value.toLocaleString("en-US")}</strong>
        </li>
      ))}
    </ul>
  );
}

function MonthLines({ points, amount }: { points: { label: string; created: number; won: number; lost: number; createdAmount: number; wonAmount: number; lostAmount: number }[]; amount: boolean }) {
  if (points.length < 2) return <div className="wire-slot">Not enough months in this year to draw the line.</div>;
  const width = 720;
  const height = 180;
  const pad = 16;
  const series = [
    { key: amount ? "createdAmount" : "created", color: color.teal700 },
    { key: amount ? "wonAmount" : "won", color: color.teal400 },
    { key: amount ? "lostAmount" : "lost", color: color.warning },
  ] as const;
  const peak = Math.max(1, ...points.flatMap((point) => series.map((item) => point[item.key])));
  const x = (index: number) => pad + (index * (width - pad * 2)) / (points.length - 1);
  const y = (value: number) => pad + (1 - value / peak) * (height - pad * 2);
  return (
    <svg className="spend-line" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Created, won, and lost by month">
      {series.map((item) => (
        <path key={item.key} d={points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)} ${y(point[item.key])}`).join(" ")} fill="none" stroke={item.color} strokeWidth="2" />
      ))}
    </svg>
  );
}

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function exportDeals(rows: PipelineDeal[]) {
  const header = ["Deal", "Pipeline", "Stage", "Status", "Amount", "Source", "Intake", "Contacts"];
  const body = rows.map((row) => [row.name, pipelineLabel(row.pipeline), stageLabel(row.pipeline, row.stage), row.status, row.amount, sourceLabel(row.source), intakeLabel(row.lead), row.contacts]);
  const csv = [header, ...body].map((line) => line.map(csvCell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "deals.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function SalesBook() {
  const { client, scope } = useAudience();
  const [year, setYear] = useState<Period>(2026);
  const [month, setMonth] = useState<Period>(11);
  const [pipeline, setPipeline] = useState<PipelineChoice>("all");
  const [compare, setCompare] = useState<PipelineCompare>("month");
  const [amount, setAmount] = useState(false);
  const years = pipelineYears();
  const months = pipelineMonths(year);
  const view = pipelineView(year, month, pipeline, compare);
  const created = tally(view.created);
  const createdPrior = tally(view.previousCreated);
  const closed = tally(view.closed);
  const closedPrior = tally(view.previousClosed);
  const history = useMemo(() => monthHistory(year, pipeline), [year, pipeline]);
  const intake = countBy(view.created, view.previousCreated, (row) => intakeLabel(row.lead));
  const sources = countBy(view.created, view.previousCreated, (row) => sourceLabel(row.source));
  const business = countBy(view.created, view.previousCreated, (row) => businessLabel(row.business));
  const complexity = countBy(view.created, view.previousCreated, (row) => complexityLabel(row.complexity));
  const stages = stageSlices(view.created.filter((row) => row.status === "open"))
    .filter((row) => row.label !== "Stage Not In The Pipeline File")
    .sort((a, b) => b.amount - a.amount || a.label.localeCompare(b.label));
  const visits = visitRows(year, month);
  const deals = [...view.created].sort((a, b) => b.amount - a.amount);
  const shown = deals.slice(0, 12);

  if (scope !== "all" && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }

  return (
    <div className="wire">
      <AnalyticsNav>
        <label>Year
          <select value={year} onChange={(event) => setYear(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All years</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>Month
          <select value={month} onChange={(event) => setMonth(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All months</option>
            {months.map((item) => <option key={item} value={item}>{monthName(item)}</option>)}
          </select>
        </label>
        <label>Pipeline
          <select value={pipeline} onChange={(event) => setPipeline(event.target.value as PipelineChoice)}>
            {pipelineChoices.map((item) => <option key={item.id} value={item.id}>{item.id === "all" ? "All four" : item.label}</option>)}
          </select>
        </label>
        <label>Owner
          <select aria-label="Owner" defaultValue="all"><option value="all">All</option></select>
        </label>
        <label>Compare
          <select value={compare} onChange={(event) => setCompare(event.target.value as PipelineCompare)}>
            <option value="month">vs prior month</option>
            <option value="quarter">vs prior quarter</option>
            <option value="year">vs prior year</option>
          </select>
        </label>
      </AnalyticsNav>
      <WireHead
        kicker="The sales book"
        title="Pipeline"
        lede={`Pipeline Report, Parts, Onsite Visits, and Retrofits. Amounts are HubSpot deal amounts, not cash collected. File runs ${fileBounds.min} through ${fileBounds.max}. Owner is not on the deal row, so that filter stays on All.`}
      />

      <p className="wire-group">Created in this window, by create date</p>
      <div className="score">
        <section className="kpis">
          <article className="kpi"><p className="kpi-name">Deals created</p><p className="kpi-value">{pipelineCount(created.count)}</p><p className="kpi-move">{move(created.count, createdPrior.count)}</p></article>
          <article className="kpi"><p className="kpi-name">Created amount</p><p className="kpi-value">{pipelineMoney(created.amount)}</p><p className="kpi-move">{move(created.amount, createdPrior.amount)}</p></article>
          <article className="kpi"><p className="kpi-name">Still open</p><p className="kpi-value">{pipelineCount(created.open)}</p><p className="kpi-move">Of those created</p></article>
          <article className="kpi"><p className="kpi-name">Amount still open</p><p className="kpi-value">{pipelineMoney(created.openAmount)}</p><p className="kpi-move">Current file</p></article>
        </section>
      </div>
      <p className="wire-group">Closed in this window, by close date</p>
      <div className="score">
        <section className="kpis">
          <article className="kpi won"><p className="kpi-name">Closed won</p><p className="kpi-value">{pipelineCount(closed.won)}</p><p className="kpi-move">{move(closed.won, closedPrior.won)}</p></article>
          <article className="kpi won"><p className="kpi-name">Won amount</p><p className="kpi-value">{pipelineMoney(closed.wonAmount)}</p><p className="kpi-move">{move(closed.wonAmount, closedPrior.wonAmount)}</p></article>
          <article className="kpi lost"><p className="kpi-name">Closed lost</p><p className="kpi-value">{pipelineCount(closed.lost)}</p><p className="kpi-move">{move(closed.lost, closedPrior.lost)}</p></article>
          <article className="kpi lost"><p className="kpi-name">Lost amount</p><p className="kpi-value">{pipelineMoney(closed.lostAmount)}</p><p className="kpi-move">{move(closed.lostAmount, closedPrior.lostAmount)}</p></article>
        </section>
      </div>

      <figure className="chart">
        <div className="wire-panel-head">
          <figcaption>Month over month</figcaption>
          <div className="wire-filters">
            <button type="button" className="wire-btn" aria-pressed={!amount} onClick={() => setAmount(false)}>Count</button>
            <button type="button" className="wire-btn" aria-pressed={amount} onClick={() => setAmount(true)}>Amount</button>
          </div>
        </div>
        <MonthLines points={history} amount={amount} />
        <p className="wire-note">Green is created, brown is won, orange is lost. {view.compareNote}</p>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Month</th><th className="num">Created</th><th className="num">Won</th><th className="num">Lost</th></tr></thead>
            <tbody>
              {history.map((point) => (
                <tr key={`${point.year}-${point.month}`}>
                  <td>{point.label}</td>
                  <td className="num">{amount ? pipelineMoney(point.createdAmount) : pipelineCount(point.created)}</td>
                  <td className="num">{amount ? pipelineMoney(point.wonAmount) : pipelineCount(point.won)}</td>
                  <td className="num">{amount ? pipelineMoney(point.lostAmount) : pipelineCount(point.lost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>

      <section className="chart" aria-label="Where deals came from">
        <h3>Where deals came from</h3>
        <div className="wire-four">
          <div><p className="wire-group">Intake source</p><Bars rows={intake.map((row) => ({ label: row.label, value: row.value }))} /></div>
          <div><p className="wire-group">Analytics source</p><Bars rows={sources.map((row) => ({ label: row.label, value: row.value }))} /></div>
          <div><p className="wire-group">New vs existing</p><Bars rows={business.map((row) => ({ label: row.label, value: row.value }))} /></div>
          <div><p className="wire-group">Oven complexity</p><Bars rows={complexity.map((row) => ({ label: row.label, value: row.value }))} /></div>
        </div>
      </section>

      <div className="wire-three">
        <section className="chart">
          <h3>Stages</h3>
          <Bars rows={stages.map((row) => ({ key: `${row.pipeline}:${row.stage}`, label: pipeline === "all" ? `${pipelineLabel(row.pipeline)} · ${row.label}` : row.label, value: row.amount, text: pipelineMoney(row.amount) }))} />
          <p className="wire-note">Open amount by current stage, for deals created in this window. Weighted amount is not drawn as a second bar.</p>
        </section>
        <section className="chart">
          <h3>Velocity</h3>
          <div className="wire-slot">Median days in each stage, and the overall cycle, are not in the file.</div>
        </section>
        <section className="chart">
          <h3>Lifecycle</h3>
          <p className="wire-group">Contacts</p>
          <Bars rows={contactStages.map((row) => ({ label: row.label, value: row.contacts }))} />
          <p className="wire-group">Companies</p>
          <Bars rows={companyStages.map((row) => ({ label: row.label, value: row.companies }))} />
          <p className="wire-note">Each person is in one stage. Company rows have no source split.</p>
        </section>
      </div>

      <section className="chart" aria-label="Visits before contact">
        <h3>Visits before contact</h3>
        {visits ? <Bars rows={visits.rows.map((row) => ({ label: row.source, value: row.visits }))} /> : <div className="wire-slot">No visit report for this window.</div>}
        {visits ? <p className="wire-note">{visits.note}</p> : null}
      </section>

      <figure className="chart">
        <div className="wire-panel-head">
          <figcaption>Deals in this window</figcaption>
          <button type="button" className="wire-btn" onClick={() => exportDeals(deals)}>Export CSV</button>
        </div>
        <p className="wire-note">Showing {shown.length} of {deals.length}, by amount. The export includes the full window.</p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Deal</th><th>Pipeline</th><th>Stage</th><th>Status</th><th className="num">Amount</th><th>Source</th><th>Intake</th><th className="num">Contacts</th></tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{pipelineLabel(row.pipeline)}</td>
                  <td>{stageLabel(row.pipeline, row.stage)}</td>
                  <td>{row.status === "won" ? "Won" : row.status === "lost" ? "Lost" : "Open"}</td>
                  <td className="num">{pipelineMoney(row.amount)}</td>
                  <td>{sourceLabel(row.source)}</td>
                  <td>{intakeLabel(row.lead)}</td>
                  <td className="num">{row.contacts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </div>
  );
}
