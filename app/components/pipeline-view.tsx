"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { clients } from "@/lib/sample";
import { ClientSplit, standInSentence } from "./client-split";
import { SourceLogo } from "./source-logo";
import { monthName } from "@/lib/paid";
import {
  businessLabel,
  companyStages,
  complexityLabel,
  contactStages,
  countBy,
  fileBounds,
  intakeLabel,
  monthHistory,
  pipelineChoices,
  pipelineCompareLabel,
  pipelineCount,
  pipelineLabel,
  pipelineMoney,
  pipelineMonths,
  pipelineView,
  pipelineYears,
  scopeLabel,
  sourceLabel,
  stageLabel,
  stageOrder,
  stageSlices,
  tally,
  visitRows,
  type HistoryMetric,
  type MonthPoint,
  type Period,
  type PipelineChoice,
  type PipelineCompare,
  type PipelineDeal,
} from "@/lib/pipeline";

function InfoTip({ label, text, align }: { label: string; text: string; align: "start" | "end" }) {
  return (
    <button type="button" className={align === "end" ? "info end" : "info"} aria-label={`What ${label} measures`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 11.2v4.6" />
        <circle className="dot" cx="12" cy="8.2" r="0.9" />
      </svg>
      <span className="info-card" role="tooltip">{text}</span>
    </button>
  );
}

function move(current: number, previous: number, label: string, lowerIsBetter = false) {
  if (!label) return null;
  if (previous === 0 && current === 0) return null;
  if (previous === 0) return { text: `None in ${label}`, down: false };
  const pct = ((current - previous) / previous) * 100;
  if (pct === 0) return null;
  return {
    text: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs ${label}`,
    down: lowerIsBetter ? pct > 0 : pct < 0,
  };
}

function Cards({
  items,
}: {
  items: { name: string; value: string; about: string; move?: string | null; down?: boolean }[];
}) {
  return (
    <div className="score">
      <section className="kpis" aria-label="Summary">
        {items.map((item, index) => (
          <article className="kpi" key={item.name}>
            <div className="kpi-top">
              <p className="kpi-name">{item.name}</p>
              <span className="kpi-tools">
                <InfoTip label={item.name} text={item.about} align={index % 4 >= 2 ? "end" : "start"} />
                <span className="kpi-from">
                  <SourceLogo name="HubSpot" />
                  <span className="sr">HubSpot</span>
                </span>
              </span>
            </div>
            <p className="kpi-value">{item.value}</p>
            {item.move ? <p className={item.down ? "kpi-move down" : "kpi-move"}>{item.move}</p> : <p className="kpi-move reserve" aria-hidden="true" />}
          </article>
        ))}
      </section>
    </div>
  );
}

function Bars({ title, note, rows }: { title: string; note: string; rows: { label: string; value: number; hint?: string }[] }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <p className="chart-note">{note}</p>
      <ul className="mix">
        {rows.length ? rows.map((row) => (
          <li key={row.label}>
            <span>
              <span className="source-name">{row.label}</span>
              {row.hint ? <span className="field">{row.hint}</span> : null}
            </span>
            <span className="mix-track" aria-hidden="true">
              <span style={{ width: `${row.value > 0 ? (row.value / max) * 100 : 0}%` }} />
            </span>
            <strong>{pipelineCount(row.value)}</strong>
          </li>
        )) : <li><span className="source-name">No deals in this window</span></li>}
      </ul>
    </figure>
  );
}

const historyMetrics: { id: HistoryMetric; label: string; money: boolean }[] = [
  { id: "created", label: "Deals Created", money: false },
  { id: "createdAmount", label: "Created Amount", money: true },
  { id: "won", label: "Closed Won", money: false },
  { id: "wonAmount", label: "Won Amount", money: true },
  { id: "lost", label: "Closed Lost", money: false },
  { id: "lostAmount", label: "Lost Amount", money: true },
];

function historyValue(point: MonthPoint, metric: HistoryMetric) {
  return point[metric];
}

function historyTicks(peak: number) {
  if (peak <= 0) return [0, 1];
  const rough = peak / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((factor) => factor * power).find((size) => size >= rough) ?? power * 10;
  const top = Math.ceil(peak / step) * step;
  const ticks: number[] = [];
  for (let tick = 0; tick <= top + step * 0.001; tick += step) ticks.push(Math.round(tick));
  return ticks;
}

function axisMoney(value: number) {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `$${Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1)}M`;
  }
  if (value >= 1000) return `$${Math.round(value / 1000)}k`;
  return `$${Math.round(value)}`;
}

function YearTrend({ year, pipeline, month }: { year: Period; pipeline: PipelineChoice; month: Period }) {
  const [metric, setMetric] = useState<HistoryMetric>("created");
  const [tip, setTip] = useState<number | null>(null);
  const points = monthHistory(year, pipeline);
  const spec = historyMetrics.find((item) => item.id === metric) ?? historyMetrics[0];
  const values = points.map((point) => historyValue(point, metric));
  const width = 720;
  const height = 228;
  const padL = 58;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const ticks = historyTicks(Math.max(...values, 0));
  const top = ticks[ticks.length - 1] || 1;
  const x = (index: number) => (points.length <= 1 ? padL + (width - padL - padR) / 2 : padL + (index * (width - padL - padR)) / (points.length - 1));
  const y = (value: number) => padT + (1 - value / top) * (height - padT - padB);
  const plotted = points.map((point, index) => ({ ...point, x: x(index), y: y(historyValue(point, metric)) }));
  const path = plotted.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const format = (value: number) => (spec.money ? pipelineMoney(value) : pipelineCount(value));
  const latest = points[points.length - 1];
  const total = values.reduce((sum, value) => sum + value, 0);
  const active = tip !== null ? plotted[tip] : null;
  const span = latest ? `${points[0].label} through ${latest.label}` : "";

  return (
    <figure className="chart history">
      <div className="chart-head">
        <div>
          <figcaption className="card-source">
            <span>{spec.label}</span>
            <span className="kpi-from">
              <SourceLogo name="HubSpot" />
              <span className="sr">HubSpot</span>
            </span>
          </figcaption>
          <p className="chart-figure">
            {latest ? (
              <>
                {format(historyValue(latest, metric))}
                <span className="chart-unit">
                  {` in ${monthName(latest.month)}${year === "all" ? ` ${latest.year}` : ""}. ${format(spec.money ? Math.round(total * 100) / 100 : total)} from ${span}.`}
                </span>
              </>
            ) : "—"}
          </p>
          <p className="chart-note">
            Deals created use the create date. Closed won and closed lost use the close date. The month filter does not hide months on this chart.
            {points.some((point) => point.year === 2025 && point.month === 6) ? " June 2025 includes the Pipedrive import." : ""}
            {" "}Open pipeline is not drawn month by month, because the file only has each deal’s current stage.
          </p>
        </div>
      </div>
      <ul className="metric-switch">
        {historyMetrics.map((item) => (
          <li key={item.id}>
            <button type="button" aria-pressed={item.id === metric} onClick={() => { setMetric(item.id); setTip(null); }}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      {plotted.length ? (
        <div className="plot">
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${spec.label}, ${span}`}>
            {ticks.map((tick) => (
              <line key={tick} x1={padL} x2={width - padR} y1={y(tick)} y2={y(tick)} stroke="var(--plot)" strokeOpacity="0.08" />
            ))}
            {plotted.length > 1 ? <path d={path} fill="none" stroke="var(--ice)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> : null}
            {plotted.map((point, index) => {
              const previous = plotted[index - 1]?.x ?? padL;
              const next = plotted[index + 1]?.x ?? width - padR;
              const left = index === 0 ? padL : (previous + point.x) / 2;
              const right = index === plotted.length - 1 ? width - padR : (point.x + next) / 2;
              return (
                <g key={`${point.year}-${point.month}`} className="point">
                  <line className="guide" x1={point.x} x2={point.x} y1={point.y} y2={y(0)} stroke="var(--plot)" strokeOpacity="0.18" />
                  <circle className="mark" cx={point.x} cy={point.y} r="3.25" fill="var(--dot)" stroke="var(--ice)" strokeWidth="2" />
                  <rect
                    x={left}
                    y={padT}
                    width={Math.max(right - left, 0)}
                    height={Math.max(y(0) - padT, 0)}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${monthName(point.month)} ${point.year}, ${format(historyValue(point, metric))}`}
                    onMouseEnter={() => setTip(index)}
                    onMouseLeave={() => setTip(null)}
                    onFocus={() => setTip(index)}
                    onBlur={() => setTip(null)}
                  />
                </g>
              );
            })}
          </svg>
          <div className="y-axis" aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick} style={{ top: `${(y(tick) / height) * 100}%` }}>{spec.money ? axisMoney(tick) : pipelineCount(tick)}</span>
            ))}
          </div>
          <div className="x-axis" aria-hidden="true">
            {plotted.map((point, index) => (
              <span key={`${point.year}-${point.month}`} className={index === 0 ? "start" : index === plotted.length - 1 ? "end" : undefined} style={{ left: `${(point.x / width) * 100}%` }}>
                {point.label}
              </span>
            ))}
          </div>
          {active ? (
            <p className={active.x > width * 0.62 ? "plot-tip end" : "plot-tip"} style={{ left: `${(active.x / width) * 100}%`, top: `${(active.y / height) * 100}%` }}>
              <span>{monthName(active.month)} {active.year}</span>
              <strong>{format(historyValue(active, metric))}</strong>
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="table-scroll">
        <table className="plain pipeline-history">
          <caption className="sr">{year === "all" ? "Month over month" : `${year} month over month`}</caption>
          <thead>
            <tr>
              <th>Month</th>
              <th className="num">Deals Created</th>
              <th className="num">Amount</th>
              <th className="num">Closed Won</th>
              <th className="num">Won Amount</th>
              <th className="num">Closed Lost</th>
              <th className="num">Lost Amount</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={`${point.year}-${point.month}`} className={month === point.month && (year === "all" || year === point.year) ? "on" : undefined}>
                <td>{monthName(point.month)}{year === "all" ? ` ${point.year}` : ""}</td>
                <td className="num">{pipelineCount(point.created)}</td>
                <td className="num">{pipelineMoney(point.createdAmount)}</td>
                <td className="num">{pipelineCount(point.won)}</td>
                <td className="num">{pipelineMoney(point.wonAmount)}</td>
                <td className="num">{pipelineCount(point.lost)}</td>
                <td className="num">{pipelineMoney(point.lostAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

const statusLabel: Record<PipelineDeal["status"], string> = {
  open: "Open",
  won: "Closed Won",
  lost: "Closed Lost",
};

type SortKey = "name" | "pipeline" | "stage" | "status" | "amount" | "source" | "lead" | "created" | "closed" | "contacts";

function clampDate(value: string, min: string, max: string) {
  if (!value) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function PipelineBoard() {
  const { scope: clientScope, allowed } = useAudience();
  const viewingAll = clientScope === "all";
  const [year, setYear] = useState<Period>(2026);
  const [month, setMonth] = useState<Period>(11);
  const [pipeline, setPipeline] = useState<PipelineChoice>("all");
  const [compare, setCompare] = useState<PipelineCompare>("month");
  const [from, setFrom] = useState("2026-10-01");
  const [to, setTo] = useState("2026-10-31");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(25);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "amount", dir: "desc" });

  const years = pipelineYears();
  const months = pipelineMonths(year);
  const monthValue: Period = month === "all" || months.includes(month) ? month : "all";
  const fromValue = clampDate(from, fileBounds.min, to || fileBounds.max);
  const toValue = clampDate(to, fromValue, fileBounds.max);
  const view = pipelineView(year, monthValue, pipeline, compare, fromValue, toValue);
  const created = tally(view.created);
  const previousCreated = tally(view.previousCreated);
  const closed = tally(view.closed);
  const previousClosed = tally(view.previousClosed);
  const label = view.compareLabel;
  const scope = scopeLabel(year, monthValue);
  const prior = view.created.filter((row) => row.prior).length;
  const splitIntake = view.created.filter((row) => row.lead.includes(",")).length;
  const infratrol = view.created.filter((row) => intakeLabel(row.lead) === "Infratrol Website Form").length;

  const analytics = countBy(view.created, view.previousCreated, (row) => sourceLabel(row.source));
  const intake = countBy(view.created, view.previousCreated, (row) => intakeLabel(row.lead));
  const business = countBy(view.created, view.previousCreated, (row) => businessLabel(row.business));
  const complexity = countBy(view.created, view.previousCreated, (row) => complexityLabel(row.complexity));
  const stages = stageSlices(view.created);
  const visits = visitRows(year, monthValue);

  const compared = (amount: number | null, previous?: number) => {
    const now = amount === null ? scope : `${pipelineMoney(amount)} in ${scope}`;
    if (!label || previous === undefined) return now;
    return `${now} · ${pipelineCount(previous)} in ${label}`;
  };

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = view.created.filter((row) => !needle || row.name.toLowerCase().includes(needle));
    const direction = sort.dir === "asc" ? 1 : -1;
    const value = (row: PipelineDeal) => {
      if (sort.key === "name") return row.name;
      if (sort.key === "pipeline") return pipelineLabel(row.pipeline);
      if (sort.key === "stage") return stageOrder(row.pipeline, row.stage);
      if (sort.key === "status") return row.status;
      if (sort.key === "amount") return row.amount;
      if (sort.key === "source") return sourceLabel(row.source);
      if (sort.key === "lead") return intakeLabel(row.lead);
      if (sort.key === "created") return row.created;
      if (sort.key === "closed") return row.closed || "0000";
      return row.contacts;
    };
    return [...filtered].sort((a, b) => {
      const left = value(a);
      const right = value(b);
      if (left < right) return -1 * direction;
      if (left > right) return 1 * direction;
      return a.name.localeCompare(b.name);
    });
  }, [query, sort, view.created]);

  const toggle = (key: SortKey) => {
    setSort((current) => (current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" ? "asc" : "desc" }));
  };

  const chooseYear = (next: Period) => {
    setYear(next);
    setShown(25);
    if (monthValue !== "all" && !pipelineMonths(next).includes(monthValue as number)) setMonth("all");
  };

  return (
    <div className="pipeline-block">
      <div className="paid-filters" role="group" aria-label="Pipeline Filters">
        <label>
          Year
          <select value={year} onChange={(event) => chooseYear(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Years</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          Month
          <select
            value={monthValue}
            onChange={(event) => {
              setMonth(event.target.value === "all" ? "all" : Number(event.target.value));
              setShown(25);
            }}
          >
            <option value="all">All Months</option>
            {months.map((item) => <option key={item} value={item}>{monthName(item)}</option>)}
          </select>
        </label>
        <label>
          Pipeline
          <select
            value={pipeline}
            onChange={(event) => {
              setPipeline(event.target.value as PipelineChoice);
              setShown(25);
            }}
          >
            {pipelineChoices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>
          Compare To
          <select value={compare} onChange={(event) => setCompare(event.target.value as PipelineCompare)}>
            {(Object.keys(pipelineCompareLabel) as PipelineCompare[]).map((item) => (
              <option key={item} value={item}>{pipelineCompareLabel[item]}</option>
            ))}
          </select>
        </label>
        {compare === "custom" ? (
          <div className="paid-dates">
            <label>
              From
              <input type="date" min={fileBounds.min} max={toValue} value={fromValue} onChange={(event) => setFrom(clampDate(event.target.value, fileBounds.min, toValue))} />
            </label>
            <label>
              To
              <input type="date" min={fromValue} max={fileBounds.max} value={toValue} onChange={(event) => setTo(clampDate(event.target.value, fromValue, fileBounds.max))} />
            </label>
          </div>
        ) : null}
      </div>
      <p className="lede">
        {label ? `Change on the cards is against ${label}. ` : ""}
        {compare === "quarter" || compare === "half" ? "That comparison is those months added together. " : ""}
        {compare === "custom" ? "Custom dates count deals on those days. " : ""}
        {view.compareNote}
      </p>

      <h2>Created In {scope}</h2>
      <Cards
        items={[
          { name: "Deals Created", value: pipelineCount(created.count), about: "HubSpot deals whose create date falls in this window. This is not the number still open.", move: move(created.count, previousCreated.count, label)?.text, down: move(created.count, previousCreated.count, label)?.down },
          { name: "Amount", value: pipelineMoney(created.amount), about: "Sum of HubSpot deal amount on deals created in this window. It includes open, won, and lost deals. It is not cash collected.", move: move(created.amount, previousCreated.amount, label)?.text, down: move(created.amount, previousCreated.amount, label)?.down },
          { name: "Still Open", value: pipelineCount(created.open), about: "Deals created in this window that are not closed in the current file. A deal created in April and closed in November counts as open only if it is still open now.", move: move(created.open, previousCreated.open, label)?.text, down: move(created.open, previousCreated.open, label)?.down },
          { name: "Open Amount", value: pipelineMoney(created.openAmount), about: "HubSpot deal amount on the deals created in this window that are still open. Large oven quotes sit in early stages, so this is not a forecast.", move: move(created.openAmount, previousCreated.openAmount, label)?.text, down: move(created.openAmount, previousCreated.openAmount, label)?.down },
        ]}
      />
      <p className="lede">
        Of the deals created in this window, {pipelineCount(created.open)} are still open, {pipelineCount(created.won)} are closed won, and {pipelineCount(created.lost)} are closed lost.
        {prior ? ` ${pipelineCount(prior)} have a Pipedrive date before June 2025.` : ""}
      </p>
      {viewingAll ? (
        <ClientSplit
          title="By Client"
          note={`Deals created in ${scope}. The cards above are this total. ${standInSentence(allowed)} The deal file is Precision Quincy.`}
          heads={["Deals Created", "Amount", "Still Open", "Open Amount"]}
          rows={allowed.map((id) => {
            const record = clients[id];
            if (record.standIn || id !== "pq") return { id, name: record.name, standIn: record.standIn, values: ["—", "—", "—", "—"] };
            return {
              id,
              name: record.name,
              standIn: false,
              values: [pipelineCount(created.count), pipelineMoney(created.amount), pipelineCount(created.open), pipelineMoney(created.openAmount)],
            };
          })}
        />
      ) : null}

      <h2>Closed In {scope}</h2>
      <Cards
        items={[
          { name: "Closed Won", value: pipelineCount(closed.won), about: "Deals whose close date falls in this window and whose current stage is closed won. This is not limited to deals created in the window.", move: move(closed.won, previousClosed.won, label)?.text, down: move(closed.won, previousClosed.won, label)?.down },
          { name: "Won Amount", value: pipelineMoney(closed.wonAmount), about: "HubSpot deal amount on those closed-won deals. The whole file has 19 closed won deals, $1,196,161.14, and every one of them has the analytics source Offline.", move: move(closed.wonAmount, previousClosed.wonAmount, label)?.text, down: move(closed.wonAmount, previousClosed.wonAmount, label)?.down },
          { name: "Closed Lost", value: pipelineCount(closed.lost), about: "Deals whose close date falls in this window and whose current stage is closed lost. An open deal's close date is left out, because HubSpot uses that field as the expected close.", move: move(closed.lost, previousClosed.lost, label, true)?.text, down: move(closed.lost, previousClosed.lost, label, true)?.down },
          { name: "Lost Amount", value: pipelineMoney(closed.lostAmount), about: "HubSpot deal amount on those closed-lost deals. Close reasons are blank on every won and lost deal in the file.", move: move(closed.lostAmount, previousClosed.lostAmount, label, true)?.text, down: move(closed.lostAmount, previousClosed.lostAmount, label, true)?.down },
        ]}
      />
      {viewingAll ? (
        <ClientSplit
          title="Closed By Client"
          note={`Deals closed in ${scope}. The cards above are this total. ${standInSentence(allowed)}`}
          heads={["Closed Won", "Won Amount", "Closed Lost", "Lost Amount"]}
          rows={allowed.map((id) => {
            const record = clients[id];
            if (record.standIn || id !== "pq") return { id, name: record.name, standIn: record.standIn, values: ["—", "—", "—", "—"] };
            return {
              id,
              name: record.name,
              standIn: false,
              values: [pipelineCount(closed.won), pipelineMoney(closed.wonAmount), pipelineCount(closed.lost), pipelineMoney(closed.lostAmount)],
            };
          })}
        />
      ) : null}

      <h2>{year === "all" ? "Month Over Month" : `${year} Month Over Month`}</h2>
      <YearTrend year={year} pipeline={pipeline} month={monthValue} />

      <h2>Where Deals Came From</h2>
      <section className="source-row source-pair" aria-label="Where Deals Came From">
        <Bars
          title="Intake"
          note={`Pipedrive lead source on deals created in ${scope}. The bar and the number on the right are ${scope}.${label ? ` The other count is ${label}, from Compare To.` : ""} ${pipelineCount(splitIntake)} ${splitIntake === 1 ? "deal lists" : "deals list"} more than one source, and the bar uses the first one.${infratrol ? ` ${pipelineCount(infratrol)} ${infratrol === 1 ? "is" : "are"} tagged Infratrol Website Form. Infratrol.com redirects to Precision Quincy, so that form stays in this pipeline.` : ""}`}
          rows={intake.map((row) => ({ label: row.label, value: row.value, hint: compared(row.amount, row.previous) }))}
        />
        <Bars
          title="Analytics Source"
          note={`HubSpot original analytics source on deals created in ${scope}. The bar and the number on the right are ${scope}.${label ? ` The other count is ${label}, from Compare To.` : ""} No Source means the field is blank. Paid search has no closed-won deal in the file.`}
          rows={analytics.map((row) => ({ label: row.label, value: row.value, hint: compared(row.amount, row.previous) }))}
        />
      </section>
      <section className="source-row source-pair" aria-label="Business And Complexity">
        <Bars
          title="New Or Existing"
          note={`Pipedrive field for new or existing business, on deals created in ${scope}. The bar and the number on the right are ${scope}.${label ? ` The other count is ${label}, from Compare To.` : ""}`}
          rows={business.map((row) => ({ label: row.label, value: row.value, hint: compared(null, row.previous) }))}
        />
        <Bars
          title="Oven Complexity"
          note="HubSpot oven complexity on deals created in this window. Not Set means the field is blank. The amount on type 4 and type 5 is why the open book is large."
          rows={complexity.map((row) => ({ label: row.label, value: row.value, hint: pipelineMoney(row.amount) }))}
        />
      </section>

      <h2>Stages</h2>
      <figure className="chart pipeline-table">
        <figcaption>Current Stage Of Deals Created In {scope}</figcaption>
        <p className="chart-note">
          Stage names come from the four HubSpot pipelines. A stage with no deals in this window is left out. Weighted is HubSpot's stage probability times the amount. Closed lost is zero. Closed won is the full amount.
        </p>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                <th>Pipeline</th>
                <th>Stage</th>
                <th className="num">Deals</th>
                <th className="num">Amount</th>
                <th className="num">Weighted</th>
              </tr>
            </thead>
            <tbody>
              {stages.length ? stages.map((row) => (
                <tr key={`${row.pipeline}:${row.stage}`}>
                  <td>{pipelineLabel(row.pipeline)}</td>
                  <td>{row.label}</td>
                  <td className="num">{pipelineCount(row.deals)}</td>
                  <td className="num">{pipelineMoney(row.amount)}</td>
                  <td className="num">{pipelineMoney(row.weighted)}</td>
                </tr>
              )) : (
                <tr><td colSpan={5}>No deals were created in this window.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </figure>

      <h2>Lifecycle</h2>
      <p className="lede">
        The contacts file is 450 people, last modified October 4 through December 7, 2026. It is not every Precision Quincy contact. Companies are 2,253. Neither list follows the month filter. The contact file has Lead, Sales Qualified Lead, Opportunity, and Customer. It has no marketing qualified lead. Company deal value on the company record is not the sum of the deal file, so it is not shown here.
      </p>
      <figure className="chart pipeline-table">
        <figcaption>Contacts By Lifecycle And Source</figcaption>
        <p className="chart-note">Original analytics source on the contact. A contact can be on more than one deal, so these people are not added into the deal counts above.</p>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                <th>Lifecycle</th>
                <th className="num">Contacts</th>
                <th className="num">Paid Search</th>
                <th className="num">Offline</th>
                <th className="num">Direct</th>
                <th className="num">Organic</th>
                <th className="num">Referrals</th>
                <th className="num">AI Referrals</th>
              </tr>
            </thead>
            <tbody>
              {contactStages.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td className="num">{pipelineCount(row.contacts)}</td>
                  <td className="num">{pipelineCount(row.paid)}</td>
                  <td className="num">{pipelineCount(row.offline)}</td>
                  <td className="num">{pipelineCount(row.direct)}</td>
                  <td className="num">{pipelineCount(row.organic)}</td>
                  <td className="num">{pipelineCount(row.referrals)}</td>
                  <td className="num">{pipelineCount(row.ai)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
      <section className="source-row" aria-label="Companies By Lifecycle">
        <Bars
          title="Companies By Lifecycle"
          note="2,253 companies. 1,418 are Lead, 803 are Opportunity, and 32 are Customer."
          rows={companyStages.map((row) => ({ label: row.label, value: row.companies }))}
        />
      </section>

      <h2>HubSpot Visits</h2>
      {visits ? (
        <figure className="chart pipeline-table">
          <figcaption>Visits Before A Contact</figcaption>
          <p className="chart-note">{visits.note}</p>
          <div className="table-scroll">
            <table className="plain">
              <thead>
                <tr>
                  <th>Source</th>
                  <th className="num">Visits</th>
                  <th className="num">Contacts</th>
                  <th className="num">Opportunities</th>
                  <th className="num">Sales Qualified Leads</th>
                </tr>
              </thead>
              <tbody>
                {visits.rows.map((row) => (
                  <tr key={row.source}>
                    <td>{row.source}</td>
                    <td className="num">{pipelineCount(row.visits)}</td>
                    <td className="num">{pipelineCount(row.contacts)}</td>
                    <td className="num">{pipelineCount(row.opportunities)}</td>
                    <td className="num">{pipelineCount(row.qualified)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      ) : (
        <p className="lede">HubSpot visits are only loaded for October 3 through December 6, 2026, so this filter has none.</p>
      )}

      <h2>Deals</h2>
      <figure className="chart pipeline-table">
        <figcaption>{pipelineCount(rows.length)} deals created in {scope}</figcaption>
        <p className="chart-note">
          Deal names are the HubSpot deal title. Intake is the first Pipedrive source. Analytics source is HubSpot's original source. Contacts is the count of people on the deal, not their names. Close date is shown only when the deal is closed.
        </p>
        <div className="query-tools">
          <label>
            Search Deals
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShown(25); }} placeholder="Search deal title" />
          </label>
        </div>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                {([
                  ["name", "Deal", ""],
                  ["pipeline", "Pipeline", ""],
                  ["stage", "Stage", ""],
                  ["status", "Status", "Open, closed won, or closed lost in the current file."],
                  ["amount", "Amount", "HubSpot deal amount. Not cash collected."],
                  ["source", "Analytics Source", "HubSpot original analytics source on the deal."],
                  ["lead", "Intake", "First Pipedrive lead source. A deal can list more than one."],
                  ["created", "Created", ""],
                  ["closed", "Closed", "Close date. Blank while the deal is open."],
                  ["contacts", "Contacts", "Number of associated contacts. Names are not in this table."],
                ] as const).map(([key, heading, about]) => (
                  <th key={key} className={key === "amount" || key === "contacts" ? "num" : undefined} aria-sort={sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <span className="col-label">
                      <button className="sort" type="button" onClick={() => toggle(key)}>{heading}</button>
                      {about ? <InfoTip label={heading} text={about} align="end" /> : null}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, shown).map((row) => (
                <tr key={row.id}>
                  <td className="deal-name">{row.name}</td>
                  <td>{pipelineLabel(row.pipeline)}</td>
                  <td>{stageLabel(row.pipeline, row.stage)}</td>
                  <td><span className={`pipeline-status ${row.status}`}>{statusLabel[row.status]}</span></td>
                  <td className="num">{pipelineMoney(row.amount)}</td>
                  <td>{sourceLabel(row.source)}</td>
                  <td>{intakeLabel(row.lead)}</td>
                  <td>{row.created}</td>
                  <td>{row.closed || "—"}</td>
                  <td className="num">{pipelineCount(row.contacts)}</td>
                </tr>
              ))}
              {!rows.length ? <tr><td colSpan={10}>No deal title matches.</td></tr> : null}
            </tbody>
          </table>
        </div>
        {rows.length > shown ? (
          <button className="query-more" type="button" onClick={() => setShown((current) => current + 25)}>
            Show 25 more · {pipelineCount(rows.length - shown)} left
          </button>
        ) : null}
      </figure>
    </div>
  );
}
