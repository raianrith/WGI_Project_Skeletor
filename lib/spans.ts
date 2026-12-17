import { monthName } from "@/lib/paid";
import { fileBounds } from "@/lib/file-bounds";

export { getComparisonRange, isCompletePeriod } from "./comparison-range";

export type Grain = "week" | "biweekly" | "month" | "quarter" | "year" | "custom";
export type Span = { id: string; label: string; from: string; to: string };

export const grainOrder: Grain[] = ["week", "biweekly", "month", "quarter", "year", "custom"];

export const grainLabel: Record<Grain, string> = {
  week: "Weekly",
  biweekly: "Biweekly",
  month: "Monthly",
  quarter: "Quarterly",
  year: "Yearly",
  custom: "Custom",
};

export const periodLabel: Record<Exclude<Grain, "custom">, string> = {
  week: "Week",
  biweekly: "Two weeks",
  month: "Month",
  quarter: "Quarter",
  year: "Year",
};

export const catalog: Record<Exclude<Grain, "custom">, Span[]> = {
  week: weeks(),
  biweekly: biweeks(),
  month: months(),
  quarter: quarters(),
  year: years(),
};

export function coverage(span: Span): "full" | "partial" | "none" {
  if (span.to < fileBounds.min || span.from > fileBounds.max) return "none";
  if (span.from < fileBounds.min || span.to > fileBounds.max) return "partial";
  return "full";
}

export function coverageNote(span: Span) {
  if (coverage(span) !== "partial") return "";
  const start = span.from < fileBounds.min ? `starts ${longDate(fileBounds.min)}` : "";
  const end = span.to > fileBounds.max ? `runs through ${longDate(fileBounds.max)}` : "";
  const detail = [start, end].filter(Boolean).join(" and ");
  return `${span.label} ${detail} in the file.`;
}

export function inSpan(date: string, span: { from: string; to: string }) {
  return Boolean(date) && date >= span.from && date <= span.to;
}

export function dataSpan(span: Span): Span {
  const from = span.from < fileBounds.min ? fileBounds.min : span.from;
  const to = span.to > fileBounds.max ? fileBounds.max : span.to;
  if (from === span.from && to === span.to) return span;
  return { ...span, from, to };
}

export function previousSpan(span: Span, grain: Exclude<Grain, "custom">): Span {
  if (grain === "week") return shiftDays(span, -7);
  if (grain === "biweekly") return shiftDays(span, -14);
  if (grain === "month") {
    const [year, month] = span.id.split("-").map(Number);
    return month === 1 ? monthSpan(year - 1, 12) : monthSpan(year, month - 1);
  }
  if (grain === "quarter") {
    const [year, quarter] = span.id.split("-Q").map(Number);
    return quarter === 1 ? quarterSpan(year - 1, 4) : quarterSpan(year, quarter - 1);
  }
  return yearSpan(Number(span.id) - 1);
}

export function longDate(value: string) {
  const date = parse(value);
  return `${monthName(date.getMonth() + 1)} ${date.getDate()}, ${date.getFullYear()}`;
}

export function clampDate(value: string, min: string, max: string) {
  if (!value) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function rangeLabel(from: string, to: string) {
  const start = parse(from);
  const end = parse(to);
  const leftMonth = monthName(start.getMonth() + 1).slice(0, 3);
  const rightMonth = monthName(end.getMonth() + 1).slice(0, 3);
  const left = `${leftMonth} ${start.getDate()}`;
  const right = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
    ? String(end.getDate())
    : `${rightMonth} ${end.getDate()}`;
  if (start.getFullYear() === end.getFullYear()) return `${left}–${right}, ${start.getFullYear()}`;
  return `${left}, ${start.getFullYear()}–${right}, ${end.getFullYear()}`;
}

export function chipLabel(span: Span) {
  return span.label.replace(/, \d{4}$/, "");
}

export function trailingSpans(grain: Grain, current: Span, count = 12) {
  const series = grain === "custom" ? catalog.month : catalog[grain];
  let index = series.findIndex((item) => item.id === current.id);
  if (index < 0) index = series.findIndex((item) => item.from <= current.to && item.to >= current.to);
  if (index < 0) index = series.length - 1;
  return series.slice(Math.max(0, index - (count - 1)), index + 1);
}

export function axisText(span: Span, index: number) {
  if (span.id.includes("-Q") || /^\d{4}$/.test(span.id)) return span.label.replace(/ \d{4}$/, "");
  const start = parse(span.from);
  const end = parse(span.to);
  const month = monthName(start.getMonth() + 1).slice(0, 3);
  if (start.getMonth() !== end.getMonth() || start.getFullYear() !== end.getFullYear()) return chipLabel(span);
  if (index === 0 || start.getMonth() === 0) return `${month} '${String(start.getFullYear()).slice(2)}`;
  return month;
}

export function isSelectedSpan(span: Span, current: Span, grain: Grain) {
  if (span.id === current.id) return true;
  return grain === "custom" && span.from <= current.to && span.to >= current.to;
}

function labelSpan(span: Span): Span {
  if (coverage(span) !== "partial") return span;
  const from = span.from < fileBounds.min ? fileBounds.min : span.from;
  const to = span.to > fileBounds.max ? fileBounds.max : span.to;
  return { ...span, label: `${chipLabel({ ...span, label: rangeLabel(from, to) })} (partial)` };
}

function shiftDays(span: Span, days: number): Span {
  const from = addDays(span.from, days);
  const to = addDays(span.to, days);
  return { id: from, label: rangeLabel(from, to), from, to };
}

function weeks() {
  const spans: Span[] = [];
  let cursor = mondayOnOrBefore(fileBounds.min);
  while (cursor <= fileBounds.max) {
    const to = addDays(cursor, 6);
    spans.push(labelSpan({ id: cursor, label: rangeLabel(cursor, to), from: cursor, to }));
    cursor = addDays(cursor, 7);
  }
  return spans;
}

function biweeks() {
  const spans: Span[] = [];
  let cursor = mondayOnOrBefore(fileBounds.min);
  while (cursor <= fileBounds.max) {
    const to = addDays(cursor, 13);
    spans.push(labelSpan({ id: cursor, label: rangeLabel(cursor, to), from: cursor, to }));
    cursor = addDays(cursor, 14);
  }
  return spans;
}

function months() {
  const spans: Span[] = [];
  let year = Number(fileBounds.min.slice(0, 4));
  let month = Number(fileBounds.min.slice(5, 7));
  const last = { year: Number(fileBounds.max.slice(0, 4)), month: Number(fileBounds.max.slice(5, 7)) };
  while (year < last.year || (year === last.year && month <= last.month)) {
    spans.push(labelSpan(monthSpan(year, month)));
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }
  return spans;
}

function quarters() {
  const spans: Span[] = [];
  for (let year = Number(fileBounds.min.slice(0, 4)); year <= Number(fileBounds.max.slice(0, 4)); year += 1) {
    for (let quarter = 1; quarter <= 4; quarter += 1) {
      const span = quarterSpan(year, quarter);
      if (span.to >= fileBounds.min && span.from <= fileBounds.max) spans.push(labelSpan(span));
    }
  }
  return spans;
}

function years() {
  const spans: Span[] = [];
  for (let year = Number(fileBounds.min.slice(0, 4)); year <= Number(fileBounds.max.slice(0, 4)); year += 1) {
    const span = yearSpan(year);
    if (span.to >= fileBounds.min && span.from <= fileBounds.max) spans.push(labelSpan(span));
  }
  return spans;
}

function monthSpan(year: number, month: number): Span {
  const from = `${year}-${pad(month)}-01`;
  const to = iso(new Date(year, month, 0));
  return { id: `${year}-${pad(month)}`, label: `${monthName(month)} ${year}`, from, to };
}

function quarterSpan(year: number, quarter: number): Span {
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  return {
    id: `${year}-Q${quarter}`,
    label: `Q${quarter} ${year}`,
    from: `${year}-${pad(startMonth)}-01`,
    to: iso(new Date(year, endMonth, 0)),
  };
}

function yearSpan(year: number): Span {
  return { id: String(year), label: String(year), from: `${year}-01-01`, to: `${year}-12-31` };
}

function mondayOnOrBefore(value: string) {
  const date = parse(value);
  const day = date.getDay();
  const delta = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - delta);
  return iso(date);
}

export function addDays(value: string, days: number) {
  const date = parse(value);
  date.setDate(date.getDate() + days);
  return iso(date);
}

export function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function iso(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function pad(value: number) {
  return String(value).padStart(2, "0");
}
