"use client";

import { deltaTone, type DeltaSense } from "@/lib/paid/delta";
import { longDate, type Grain } from "@/lib/spans";
import { searchSections, type SearchSectionId } from "@/lib/search-sections";
import type { Span } from "@/lib/search-visibility";
import { SourceLogo } from "./source-logo";

export const number = (value: number) => value.toLocaleString("en-US");

export function SearchSection({ id, summary, children }: { id: SearchSectionId; summary: string; children: React.ReactNode }) {
  const title = searchSections.find((section) => section.id === id)!.title;
  return <PageSection id={id} title={title} summary={summary}>{children}</PageSection>;
}

export function duration(seconds: number) {
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole}s`;
  return `${Math.floor(whole / 60)}m ${String(whole % 60).padStart(2, "0")}s`;
}

export function PageSection({ id, title, summary, marker, children }: { id: string; title: string; summary: string; marker?: number; children: React.ReactNode }) {
  return (
    <section id={id} className="search-section" aria-labelledby={`${id}-title`}>
      <header className={marker ? "search-section-head marked" : "search-section-head"}>
        {marker ? <span className="section-marker" aria-hidden="true">{marker}</span> : null}
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{summary}</p>
      </header>
      {children}
    </section>
  );
}

export function countedLine(span: Span | null, source: string, starts: string) {
  if (!span) return `${source} starts ${longDate(starts)}`;
  const from = span.from.slice(0, 4) === span.to.slice(0, 4) ? longDate(span.from).replace(/, \d{4}$/, "") : longDate(span.from);
  return `Counted ${from} through ${longDate(span.to)}`;
}

export function Metric({ name, about, source, value, change, notes }: { name: string; about?: string; source?: string; value: string | null; change: React.ReactNode; notes: string[] }) {
  return (
    <article className="kpi exec-kpi search-kpi">
      <div className="search-kpi-top">
        <h3>{name}</h3>
        <span className="search-kpi-tools">
          {source ? (
            <span className="kpi-from" title={source}>
              <SourceLogo name={source} />
              <span className="sr">From {source}</span>
            </span>
          ) : null}
          {about ? (
            <button type="button" className="info end" aria-label={`What ${name} means`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 11.2v4.6" />
                <circle className="dot" cx="12" cy="8.2" r="0.9" />
              </svg>
              <span className="info-card" role="tooltip">{about}</span>
            </button>
          ) : null}
        </span>
      </div>
      {value == null ? <p className="exec-missing">No data for this period</p> : <p className="exec-value">{value}</p>}
      {value == null ? null : change}
      {notes.map((note) => <p className="exec-meta" key={note}>{note}</p>)}
    </article>
  );
}

export function PointPill({ now, then, unit, sense, digits, label }: { now: number | null; then: number | null; unit: string; sense: DeltaSense; digits: number; label: string }) {
  if (now == null || then == null) return <span className="ui-delta neutral">—</span>;
  const change = now - then;
  const rounded = Number(change.toFixed(digits));
  const tone = deltaTone(rounded, sense);
  const better = tone === "positive";
  const arrow = rounded === 0 ? "" : sense === "lower" ? (better ? "↑" : "↓") : rounded > 0 ? "↑" : "↓";
  const words = sense === "lower" && rounded !== 0 ? `${unit} ${better ? "higher" : "lower"}` : unit;
  const text = `${arrow} ${Math.abs(rounded).toFixed(digits)} ${words}`.trim();
  return <span className={`ui-delta ${tone}`} aria-label={`${label}: ${text}`}>{text}</span>;
}

export const bucketName: Record<Exclude<Grain, "custom">, { caption: string; each: string }> = {
  week: { caption: "By Week", each: "a week starting Monday" },
  biweekly: { caption: "By Two Weeks", each: "two weeks" },
  month: { caption: "By Month", each: "a month" },
  quarter: { caption: "By Quarter", each: "a quarter" },
  year: { caption: "By Year", each: "a year" },
};

export function niceStep(raw: number) {
  if (raw <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power;
}

export function compact(value: number) {
  return value >= 1000 ? `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : number(value);
}
