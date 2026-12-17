import { axisText, catalog, isSelectedSpan, rangeLabel, type Grain, type Span } from "./spans";

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortDate(iso: string) {
  const [, month, day] = iso.split("-").map(Number);
  return `${monthNames[month - 1]} ${day}`;
}

function dayCount(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1;
}

export type Bucket = { id: string; label: string; title: string; from: string; to: string; partial: boolean; selected: boolean; span: Span };

export function periodBuckets(grain: Grain, current: Span, dataFrom: string, dataTo: string, source: string): { grain: Exclude<Grain, "custom">; buckets: Bucket[] } {
  const custom = grain === "custom";
  const bucketGrain = custom ? (dayCount(current.from, current.to) <= 120 ? "week" : "month") : grain;
  const last = current.to > dataTo ? current.to : dataTo;
  const spans = catalog[bucketGrain].filter((span) => span.to >= dataFrom && span.from <= last);
  return { grain: bucketGrain, buckets: spans.map((span, index) => {
    const from = span.from < dataFrom ? dataFrom : span.from;
    const to = span.to > dataTo ? dataTo : span.to;
    const empty = from > to;
    const partial = !empty && (from !== span.from || to !== span.to);
    return {
      id: span.id,
      label: bucketLabel(bucketGrain, span, index),
      title: empty ? `${rangeLabel(span.from, span.to)}: no ${source} data yet` : partial ? `${rangeLabel(from, to)} (partial)` : span.label,
      from,
      to,
      partial,
      selected: custom ? span.from <= current.to && span.to >= current.from : isSelectedSpan(span, current, grain),
      span,
    };
  }) };
}

function bucketLabel(grain: Exclude<Grain, "custom">, span: Span, index: number) {
  if (grain === "week" || grain === "biweekly") return shortDate(span.from);
  if (grain === "quarter") {
    const [year, quarter] = span.id.split("-Q");
    return `Q${quarter} ${year}`;
  }
  if (grain === "year") return span.id;
  return axisText(span, index);
}
