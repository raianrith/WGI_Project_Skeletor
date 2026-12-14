"use client";

import { useState } from "react";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { axisText, chipLabel, isSelectedSpan, trailingSpans } from "@/lib/spans";
import { Select } from "./ui/select";
import { attributionFor } from "@/config/attribution";
import { clientPipelineChoices, clientSourceValues, closedDealsForClient } from "@/lib/client-deals";
import { pipelineAllowed, summarize, type AttributionDeal, type ClosedSummary } from "@/lib/closed-won";
import { monthName } from "@/lib/paid";
import { fileBounds, pipelineMoney, sourceLabel } from "@/lib/pipeline";

export function ClosedWonCard({ clientId }: { clientId: string }) {
  const [hot, setHot] = useState<string | null>(null);
  const { grain, current, previous } = useDashboardPeriod();
  const config = attributionFor(clientId);
  const deals = closedDealsForClient(clientId).filter((deal) => pipelineAllowed(deal, config));
  const pipelineCatalog = clientPipelineChoices(clientId);
  const catalog = clientSourceValues(clientId);
  const [pipelines, setPipelines] = useState<string[]>(pipelineCatalog.map((item) => item.id));
  const [sources, setSources] = useState<string[]>(catalog);
  const chosen = deals.filter((deal) => pipelines.includes(deal.pipeline) && sources.includes(dealSource(deal)));
  const nowDeals = chosen.filter((deal) => inWindow(deal, current.from, current.to));
  const thenDeals = chosen.filter((deal) => inWindow(deal, previous.from, previous.to));
  const now = summarize(nowDeals, config);
  const then = summarize(thenDeals, config);
  const low = now.total.count < config.minClosedWonDeals;
  const compare = !low;
  const versus = `vs ${chipLabel(previous)}`;
  const buckets = trailingSpans(grain, current).map((span, index) => {
    const rows = chosen.filter((deal) => inWindow(deal, span.from, span.to));
    return {
      ...span,
      key: span.id,
      axis: axisText(span, index),
      title: span.label,
      partial: span.from < fileBounds.min || span.to > fileBounds.max,
      summary: summarize(rows, config),
      sourceLines: sourceLines(rows),
      active: isSelectedSpan(span, current, grain),
    };
  });
  const peak = Math.max(...buckets.map((bucket) => bucket.summary.total.amount), 0);
  const scale = niceTop(peak);
  const period = current.label;

  return (
    <figure className="chart exec-closed" onMouseLeave={() => setHot(null)}>
      <div className="won-head">
        <h3>Closed-won revenue</h3>
        <div className="exec-pipeline-filters">
          <Select
            multiple
            label="Pipeline"
            placeholder="All pipelines"
            value={pipelines}
            onChange={setPipelines}
            options={pipelineCatalog.map((item) => ({ value: item.id, label: item.label }))}
          />
          <Select
            multiple
            label="Original traffic source"
            placeholder="All sources"
            value={sources}
            onChange={setSources}
            options={catalog.map((item) => ({ value: item, label: sourceLabel(item) || "No source" }))}
          />
        </div>
      </div>
      <p className="mom-period">{period}</p>
      <div className="mom-kpis won-kpis">
        <WonStat label="Closed-won" amount={now.total.amount} before={then.total.amount} versus={versus} compare={compare} />
        <WonStat label="Influenced" amount={now.influenced.amount} before={then.influenced.amount} versus={versus} compare={compare} />
        <WonStat label="Sourced" amount={now.sourced.amount} before={then.sourced.amount} versus={versus} compare={compare} />
        <div className="mom-stat">
          <span className="mom-stat-label">Source coverage</span>
          <span className="mom-stat-value">{now.total.amount ? `${((now.total.amount - now.unknown.amount) / now.total.amount * 100).toFixed(1)}%` : "—"}</span>
        </div>
      </div>
      <div className="won-legend">
        <span><i className="sourced" />Sourced</span>
        <span><i className="influenced" />Influenced</span>
        <span><i className="touch" />No marketing touch</span>
        <span><i className="unknown" />Source unknown</span>
      </div>
      {low ? <p className="won-banner">Only {now.total.count} closed-won {now.total.count === 1 ? "deal" : "deals"} in this view.</p> : null}
      <div className="won-board">
        <div className="won-y" aria-hidden="true">
          {(scale > 1 ? [1, 2 / 3, 1 / 3, 0] : [0]).map((step) => <span key={step} className={scale > 1 ? undefined : "won-y-zero"}>{compactMoney(scale * step)}</span>)}
        </div>
        <div className="won-plot">
          <div className="won-grid" aria-hidden="true">{[0, 1, 2, 3].map((line) => <span key={line} />)}</div>
          <div className="won-cols">
            {buckets.map((bucket, index) => {
              const flag = bucket.partial ? "(partial)" : "";
              const count = bucket.summary.total.count;
              const edge = index === 0 ? "start" : index === buckets.length - 1 ? "end" : "";
              return (
                <button
                  key={bucket.key}
                  type="button"
                  className={["won-col", hot === bucket.key ? "hot" : hot ? "dim" : "", edge].filter(Boolean).join(" ")}
                  aria-label={columnLabel(bucket, flag)}
                  onMouseEnter={() => setHot(bucket.key)}
                  onFocus={() => setHot(bucket.key)}
                  onBlur={() => setHot(null)}
                >
                  <span className="won-bar">
                    {bucket.summary.total.amount ? (
                      <span className={bucket.active ? "won-stack is-current" : "won-stack"} style={{ height: `${(bucket.summary.total.amount / scale) * 100}%` }}>
                        {([
                          ["sourced", bucket.summary.sourced.amount],
                          ["influenced", bucket.summary.influenced.amount],
                          ["touch", bucket.summary.noTouch.amount],
                          ["unknown", bucket.summary.unknown.amount],
                        ] as const).filter(([, amount]) => amount > 0).map(([name, amount]) => (
                          <span key={name} className={`won-seg ${name}`} style={{ flexGrow: amount }} />
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <span className="won-label">{bucket.axis}</span>
                  {flag ? <span className="won-flag">{flag}</span> : null}
                  {hot === bucket.key ? (
                    <span className="won-tip" role="tooltip">
                      <strong>{bucket.title}</strong>
                      <span>Closed-won <b>{pipelineMoney(bucket.summary.total.amount)} · {count} {count === 1 ? "deal" : "deals"}</b></span>
                      {bucket.sourceLines.length ? (
                        <ul>
                          {bucket.sourceLines.map((item) => (
                            <li key={item.source || "none"}>{item.label}<b>{pipelineMoney(item.amount)}</b></li>
                          ))}
                        </ul>
                      ) : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}

function WonStat({ label, amount, before, versus, compare }: { label: string; amount: number; before: number; versus: string; compare: boolean }) {
  const change = before ? ((amount - before) / before) * 100 : amount > 0 ? null : undefined;
  return (
    <div className="mom-stat">
      <span className="mom-stat-label">{label}</span>
      <span className="mom-stat-value" tabIndex={0} aria-label={pipelineMoney(amount)}>
        {compactMoney(amount)}
        <span className="mom-exact" role="tooltip">{pipelineMoney(amount)}</span>
      </span>
      {compare ? (
        <span className="mom-move">
          {change === null ? <span className="mom-pill flat">New</span> : change === undefined ? <span className="mom-pill flat">—</span> : <span className={change < 0 ? "mom-pill down" : change > 0 ? "mom-pill up" : "mom-pill flat"}>{change > 0 ? "+" : ""}{change.toFixed(1)}%</span>}
          <span className="mom-vs">{versus}</span>
        </span>
      ) : null}
    </div>
  );
}

function columnLabel(bucket: { title: string; summary: ClosedSummary; sourceLines: { label: string; amount: number }[] }, flag: string) {
  const count = bucket.summary.total.count;
  const when = `${bucket.title}${flag ? `, ${flag}` : ""}`;
  const sources = bucket.sourceLines.map((item) => `${item.label} ${pipelineMoney(item.amount)}`).join(", ");
  const total = `${when}. Closed-won ${pipelineMoney(bucket.summary.total.amount)}, ${count} ${count === 1 ? "deal" : "deals"}.`;
  return sources ? `${total} Sources: ${sources}.` : total;
}

function sourceLines(deals: AttributionDeal[]) {
  const totals = new Map<string, { amount: number; count: number }>();
  for (const deal of deals) {
    const source = dealSource(deal);
    const current = totals.get(source) ?? { amount: 0, count: 0 };
    current.amount = Math.round((current.amount + deal.amount) * 100) / 100;
    current.count += 1;
    totals.set(source, current);
  }
  return [...totals.entries()]
    .map(([source, total]) => ({ source, label: sourceLabel(source), amount: total.amount, count: total.count }))
    .sort((left, right) => right.amount - left.amount || left.label.localeCompare(right.label));
}

function dealSource(deal: AttributionDeal) {
  return (deal.fields.hs_analytics_source ?? "").trim();
}

function inWindow(deal: AttributionDeal, from: string, to: string) {
  return Boolean(deal.closed) && deal.closed >= from && deal.closed <= to;
}

function defaultClosedYear() {
  const today = new Date().getFullYear();
  const years = fileYears();
  if (years.includes(today)) return today;
  return years[years.length - 1] ?? today;
}

function fileYears() {
  const start = Number(fileBounds.min.slice(0, 4));
  const end = Number(fileBounds.max.slice(0, 4));
  const years: number[] = [];
  for (let year = start; year <= end; year += 1) years.push(year);
  return years;
}

function yearSpan(year: number) {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const start = from < fileBounds.min ? fileBounds.min : from;
  const end = to > fileBounds.max ? fileBounds.max : to;
  if (start > end) return null;
  return { from: start, to: end };
}

function yearBucket(year: number) {
  const span = yearSpan(year) ?? { from: `${year}-01-01`, to: `${year}-12-31` };
  return {
    key: String(year),
    title: String(year),
    axis: String(year),
    from: span.from,
    to: span.to,
    partial: span.from !== `${year}-01-01` || span.to !== `${year}-12-31`,
    year,
    month: 0,
  };
}

function monthsOf(year: number) {
  const rows: { key: string; title: string; axis: string; from: string; to: string; partial: boolean; year: number; month: number }[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const start = `${year}-${pad(month)}-01`;
    const finish = iso(new Date(year, month, 0));
    if (finish < fileBounds.min || start > fileBounds.max) continue;
    const from = start < fileBounds.min ? fileBounds.min : start;
    const to = finish > fileBounds.max ? fileBounds.max : finish;
    const name = monthName(month).slice(0, 3);
    rows.push({
      key: `${year}-${pad(month)}`,
      title: `${monthName(month)} ${year}`,
      axis: month === 1 || rows.length === 0 ? `${name} '${String(year).slice(2)}` : name,
      from,
      to,
      partial: from !== start || to !== finish,
      year,
      month,
    });
  }
  return rows;
}

function partialText(bucket: { from: string; to: string; year: number; month: number }) {
  const start = parse(bucket.from);
  const end = parse(bucket.to);
  const short = (date: Date) => `${monthName(date.getMonth() + 1).slice(0, 3)} ${date.getDate()}`;
  if (bucket.month === 0) {
    if (bucket.from !== `${bucket.year}-01-01` && bucket.to !== `${bucket.year}-12-31`) return `Partial · ${short(start)}–${short(end)}`;
    if (bucket.to !== `${bucket.year}-12-31`) return `Partial · thru ${short(end)}`;
    return `Partial · from ${short(start)}`;
  }
  const finish = iso(new Date(bucket.year, bucket.month, 0));
  if (bucket.to < finish) return `Partial · thru ${short(end)}`;
  return `Partial · from ${short(start)}`;
}

function niceTop(max: number) {
  if (max <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = max / power;
  const nice = step <= 1 ? 1 : step <= 2 ? 2 : step <= 5 ? 5 : 10;
  return nice * power;
}

function compactMoney(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${trimNumber(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}$${trimNumber(abs / 1_000)}K`;
  return `${sign}$${Math.round(abs).toLocaleString("en-US")}`;
}

function trimNumber(value: number) {
  const digits = Math.round(value * 10) % 10 === 0 ? 0 : 1;
  return value.toFixed(digits);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function iso(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
