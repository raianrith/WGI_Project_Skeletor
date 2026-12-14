"use client";

import { useEffect, useRef, useState } from "react";
import { attributionFor } from "@/config/attribution";
import { clientPipelineChoices, clientSourceValues, closedDealsForClient } from "@/lib/client-deals";
import { pipelineAllowed, summarize, type AttributionDeal, type ClosedSummary } from "@/lib/closed-won";
import { monthName } from "@/lib/paid";
import { fileBounds, pipelineMoney, sourceLabel } from "@/lib/pipeline";

export function ClosedWonCard({ clientId }: { clientId: string }) {
  const [hot, setHot] = useState<string | null>(null);
  const [year, setYear] = useState<number | "all">(defaultClosedYear());
  const [menu, setMenu] = useState<"year" | "pipeline" | "source" | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const config = attributionFor(clientId);
  const deals = closedDealsForClient(clientId).filter((deal) => pipelineAllowed(deal, config));
  const pipelineCatalog = clientPipelineChoices(clientId);
  const catalog = clientSourceValues(clientId);
  const [pipelines, setPipelines] = useState<string[]>(pipelineCatalog.map((item) => item.id));
  const [sources, setSources] = useState<string[]>(catalog);
  const allPipelines = pipelines.length === pipelineCatalog.length;
  const allSources = sources.length === catalog.length;
  const chosen = deals.filter((deal) => pipelines.includes(deal.pipeline) && sources.includes(dealSource(deal)));
  const window = year === "all" ? null : yearSpan(year);
  const prior = year === "all" ? null : yearSpan(year - 1);
  const nowDeals = window ? chosen.filter((deal) => inWindow(deal, window.from, window.to)) : chosen;
  const thenDeals = prior ? chosen.filter((deal) => inWindow(deal, prior.from, prior.to)) : [];
  const now = summarize(nowDeals, config);
  const then = summarize(thenDeals, config);
  const low = now.total.count < config.minClosedWonDeals;
  const compare = Boolean(prior) && !low;
  const versus = typeof year === "number" && prior ? `vs ${year - 1}` : "";
  const buckets = (year === "all" ? fileYears().map(yearBucket) : monthsOf(year)).map((bucket) => {
    const rows = chosen.filter((deal) => inWindow(deal, bucket.from, bucket.to));
    return { ...bucket, summary: summarize(rows, config), sourceLines: sourceLines(rows) };
  });
  const peak = Math.max(...buckets.map((bucket) => bucket.summary.total.amount), 0);
  const scale = niceTop(peak);
  const period = year === "all" ? "All years" : String(year);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const togglePipeline = (value: string) => {
    setPipelines((currentPipelines) => currentPipelines.includes(value) ? currentPipelines.filter((item) => item !== value) : [...currentPipelines, value]);
  };
  const toggleSource = (value: string) => {
    setSources((currentSources) => currentSources.includes(value) ? currentSources.filter((item) => item !== value) : [...currentSources, value]);
  };

  return (
    <figure className="chart exec-closed" onMouseLeave={() => setHot(null)}>
      <div className="won-head">
        <h3>Closed-won revenue</h3>
        <div className="exec-pipeline-filters" ref={filterRef}>
          <div className="pipe-filter">
            <button type="button" className="pipe-button year" aria-label={`Year, ${period}`} aria-haspopup="listbox" aria-expanded={menu === "year"} onClick={() => setMenu(menu === "year" ? null : "year")}>
              <span>{period}</span>
              <Chevron />
            </button>
            {menu === "year" ? (
              <div className="pipe-menu years" role="listbox" aria-label="Year">
                <button type="button" role="option" aria-selected={year === "all"} className="pipe-option" onClick={() => { setYear("all"); setMenu(null); }}>All years</button>
                {fileYears().map((item) => (
                  <button key={item} type="button" role="option" aria-selected={year === item} className="pipe-option" onClick={() => { setYear(item); setMenu(null); }}>
                    {item}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="pipe-filter">
            <button type="button" className="pipe-button" aria-label={`Pipeline, ${pipelineButtonLabel(pipelines, pipelineCatalog)}`} aria-haspopup="dialog" aria-expanded={menu === "pipeline"} onClick={() => setMenu(menu === "pipeline" ? null : "pipeline")}>
              <span>{pipelineButtonLabel(pipelines, pipelineCatalog)}</span>
              <Chevron />
            </button>
            {menu === "pipeline" ? (
              <div className="pipe-menu" role="group" aria-label="Pipelines">
                <label>
                  <input
                    type="checkbox"
                    checked={allPipelines}
                    ref={(node) => { if (node) node.indeterminate = pipelines.length > 0 && !allPipelines; }}
                    onChange={() => setPipelines(allPipelines ? [] : pipelineCatalog.map((item) => item.id))}
                  />
                  All pipelines
                </label>
                {pipelineCatalog.map((item) => (
                  <label key={item.id}>
                    <input type="checkbox" checked={pipelines.includes(item.id)} onChange={() => togglePipeline(item.id)} />
                    {item.label}
                  </label>
                ))}
              </div>
            ) : null}
          </div>
          <div className="pipe-filter">
            <button type="button" className="pipe-button" aria-label={`Original traffic source, ${sourceButtonLabel(sources, catalog)}`} aria-haspopup="dialog" aria-expanded={menu === "source"} onClick={() => setMenu(menu === "source" ? null : "source")}>
              <span>{sourceButtonLabel(sources, catalog)}</span>
              <Chevron />
            </button>
            {menu === "source" ? (
              <div className="pipe-menu" role="group" aria-label="Original traffic sources">
                <label>
                  <input
                    type="checkbox"
                    checked={allSources}
                    ref={(node) => { if (node) node.indeterminate = sources.length > 0 && !allSources; }}
                    onChange={() => setSources(allSources ? [] : [...catalog])}
                  />
                  All sources
                </label>
                {catalog.map((item) => (
                  <label key={item || "none"}>
                    <input type="checkbox" checked={sources.includes(item)} onChange={() => toggleSource(item)} />
                    {sourceLabel(item)}
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <p className="mom-period">{period}</p>
      <div className="mom-kpis won-kpis">
        <WonStat label="Closed-won" amount={now.total.amount} before={then.total.amount} versus={versus} compare={compare} />
      </div>
      {low ? <p className="won-banner">Only {now.total.count} closed-won {now.total.count === 1 ? "deal" : "deals"} in this view. Check that won deals are moved to a Closed Won stage in HubSpot.</p> : null}
      <div className="won-board">
        <div className="won-y" aria-hidden="true">
          {(scale > 1 ? [1, 2 / 3, 1 / 3, 0] : [0]).map((step) => <span key={step} className={scale > 1 ? undefined : "won-y-zero"}>{compactMoney(scale * step)}</span>)}
        </div>
        <div className="won-plot">
          <div className="won-grid" aria-hidden="true">{[0, 1, 2, 3].map((line) => <span key={line} />)}</div>
          <div className={year === "all" ? "won-cols years" : "won-cols"}>
            {buckets.map((bucket, index) => {
              const flag = bucket.partial ? partialText(bucket) : "";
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
                      <span className="won-stack" style={{ height: `${(bucket.summary.total.amount / scale) * 100}%` }}>
                        <span className="won-seg total" />
                      </span>
                    ) : null}
                  </span>
                  <span className="won-label">{bucket.axis}</span>
                  {year === "all" ? <span className="won-note">{flag}</span> : flag ? <span className="won-flag">{flag}</span> : null}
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

function pipelineButtonLabel(selected: string[], catalog: { id: string; label: string }[]) {
  if (selected.length === catalog.length) return "All pipelines";
  if (selected.length === 0) return "No pipelines";
  if (selected.length === 1) return catalog.find((item) => item.id === selected[0])?.label ?? selected[0];
  return `${selected.length} pipelines`;
}

function sourceButtonLabel(sources: string[], catalog: string[]) {
  if (sources.length === catalog.length) return "All sources";
  if (sources.length === 0) return "No sources";
  if (sources.length === 1) return sourceLabel(sources[0]);
  return `${sources.length} sources`;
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

function Chevron() {
  return <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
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
