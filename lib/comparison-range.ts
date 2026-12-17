export type ComparisonGrain = "week" | "biweekly" | "month" | "quarter" | "year" | "custom";
export type ComparisonSpan = { id: string; label: string; from: string; to: string };

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function iso(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function dayDiff(from: string, to: string) {
  const start = parse(from);
  const end = parse(to);
  const utc = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((utc(end) - utc(start)) / 86400000);
}

function addDays(value: string, days: number) {
  const date = parse(value);
  date.setDate(date.getDate() + days);
  return iso(date);
}

function shiftMonth(value: string, delta: number) {
  const date = parse(value);
  const moved = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const last = new Date(moved.getFullYear(), moved.getMonth() + 1, 0).getDate();
  moved.setDate(Math.min(date.getDate(), last));
  return iso(moved);
}

function shiftYear(value: string, delta: number) {
  const date = parse(value);
  const moved = new Date(date.getFullYear() + delta, date.getMonth(), 1);
  const last = new Date(moved.getFullYear(), moved.getMonth() + 1, 0).getDate();
  moved.setDate(Math.min(date.getDate(), last));
  return iso(moved);
}

function rangeLabel(from: string, to: string) {
  const start = parse(from);
  const end = parse(to);
  const left = `${months[start.getMonth()].slice(0, 3)} ${start.getDate()}`;
  const right = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
    ? String(end.getDate())
    : `${months[end.getMonth()].slice(0, 3)} ${end.getDate()}`;
  if (start.getFullYear() === end.getFullYear()) return `${left}–${right}, ${start.getFullYear()}`;
  return `${left}, ${start.getFullYear()}–${right}, ${end.getFullYear()}`;
}

function span(from: string, to: string, label = rangeLabel(from, to), id = `${from}:${to}`): ComparisonSpan {
  return { id, label, from, to };
}

function monthBounds(date: Date) {
  const from = iso(new Date(date.getFullYear(), date.getMonth(), 1));
  const to = iso(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  return { from, to };
}

function fullMonth(period: ComparisonSpan) {
  const start = parse(period.from);
  const end = parse(period.to);
  if (start.getFullYear() !== end.getFullYear() || start.getMonth() !== end.getMonth()) return null;
  const bounds = monthBounds(start);
  return period.from === bounds.from && period.to === bounds.to ? start : null;
}

export function isCompletePeriod(period: ComparisonSpan, grain: ComparisonGrain): boolean {
  const start = parse(period.from);
  const end = parse(period.to);
  if (grain === "week") return dayDiff(period.from, period.to) === 6;
  if (grain === "biweekly") return dayDiff(period.from, period.to) === 13;
  if (grain === "year") return period.from.endsWith("-01-01") && period.to.endsWith("-12-31");
  if (grain === "quarter") {
    const quarter = Math.floor(start.getMonth() / 3);
    const from = iso(new Date(start.getFullYear(), quarter * 3, 1));
    const to = iso(new Date(start.getFullYear(), quarter * 3 + 3, 0));
    return period.from === from && period.to === to && end.getFullYear() === start.getFullYear();
  }
  return Boolean(fullMonth(period));
}

function previousMonth(date: Date): ComparisonSpan {
  const prev = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  const bounds = monthBounds(prev);
  return span(bounds.from, bounds.to, `${months[prev.getMonth()]} ${prev.getFullYear()}`, `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`);
}

function equalWindow(period: ComparisonSpan): ComparisonSpan {
  const length = dayDiff(period.from, period.to);
  const to = addDays(period.from, -1);
  const from = addDays(to, -length);
  return span(from, to);
}

export function getComparisonRange(period: ComparisonSpan, grain: ComparisonGrain = "month"): ComparisonSpan {
  const start = parse(period.from);
  const end = parse(period.to);
  if (grain === "week") {
    const from = addDays(period.from, -7);
    const to = addDays(period.to, -7);
    return span(from, to);
  }
  if (grain === "biweekly") {
    const from = addDays(period.from, -14);
    const to = addDays(period.to, -14);
    return span(from, to);
  }
  if (grain === "quarter") {
    const quarter = Math.floor(start.getMonth() / 3);
    const quarterStart = new Date(start.getFullYear(), quarter * 3, 1);
    const quarterEnd = new Date(start.getFullYear(), quarter * 3 + 3, 0);
    const prevStart = new Date(quarterStart.getFullYear(), quarterStart.getMonth() - 3, 1);
    const prevEnd = new Date(prevStart.getFullYear(), prevStart.getMonth() + 3, 0);
    if (period.from === iso(quarterStart) && period.to === iso(quarterEnd)) {
      const prevQuarter = Math.floor(prevStart.getMonth() / 3) + 1;
      return span(iso(prevStart), iso(prevEnd), `Q${prevQuarter} ${prevStart.getFullYear()}`, `${prevStart.getFullYear()}-Q${prevQuarter}`);
    }
    const from = addDays(iso(prevStart), dayDiff(iso(quarterStart), period.from));
    const toDate = addDays(from, dayDiff(period.from, period.to));
    const to = toDate > iso(prevEnd) ? iso(prevEnd) : toDate;
    return span(from, to);
  }
  if (grain === "year") {
    if (period.from.endsWith("-01-01") && period.to.endsWith("-12-31")) {
      const year = start.getFullYear() - 1;
      return span(`${year}-01-01`, `${year}-12-31`, String(year), String(year));
    }
    return span(shiftYear(period.from, -1), shiftYear(period.to, -1));
  }
  const month = fullMonth(period);
  if (month) return previousMonth(month);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return span(shiftMonth(period.from, -1), shiftMonth(period.to, -1));
  }
  return equalWindow(period);
}
