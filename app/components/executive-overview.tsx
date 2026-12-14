"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAudience } from "@/lib/audience";
import { monthName } from "@/lib/paid";
import { fileBounds, pipelineChoices, pipelineDeals, pipelineMoney, sourceLabel, stageLabel, stageOrder as dealStageOrder, type PipelineDeal } from "@/lib/pipeline";
import { ClosedWonCard } from "@/app/components/closed-won";
import { color } from "@/styles/tokens";
import { deleteBudgetLine, listBudgetState, listLifecycleDays, saveBudgetLine, type BudgetLine, type BudgetState, type LifecycleDay } from "@/app/overview/actions";

const missing = "Not on file";

const budgetLines = [
  "Trade Shows",
  "Agencies",
  "Software",
  "Misc",
  "Photo/Video",
  "Digital Ads",
  "Print Ads",
  "Development/Events",
  "Travel",
  "Collateral/Tools",
];

const funnel = ["MQLs", "SQLs", "SALs", "Opportunities", "Closed-won deals"] as const;
type FunnelRow = (typeof funnel)[number];
const demandCards = ["MQLs", "SQLs", "SALs"] as const;

function blankStages(): Record<FunnelRow, string> {
  return { MQLs: "", SQLs: "", SALs: "", Opportunities: "", "Closed-won deals": "" };
}

function stageStorageKey(clientId: string) {
  return `wgi360-lifecycle-${clientId}`;
}

function readStoredStages(clientId: string): Record<FunnelRow, string> {
  const next = blankStages();
  try {
    const raw = sessionStorage.getItem(stageStorageKey(clientId));
    if (!raw) return next;
    const parsed = JSON.parse(raw) as Partial<Record<FunnelRow, string>>;
    for (const row of funnel) {
      if (typeof parsed[row] === "string") next[row] = parsed[row];
    }
  } catch {
    return blankStages();
  }
  return next;
}
const stageOrder = ["Lead", "Marketing Qualified Lead", "Sales Qualified Lead", "Opportunity", "Customer"];

type Grain = "week" | "month" | "biweekly" | "quarter" | "year" | "custom";

type Span = { id: string; label: string; from: string; to: string };

const grainLabel: Record<Grain, string> = {
  week: "Weekly",
  month: "Monthly",
  biweekly: "Biweekly",
  quarter: "Quarterly",
  year: "Yearly",
  custom: "Custom",
};

const periodLabel: Record<Exclude<Grain, "custom">, string> = {
  week: "Week",
  month: "Month",
  biweekly: "Two weeks",
  quarter: "Quarter",
  year: "Year",
};

const catalog: Record<Exclude<Grain, "custom">, Span[]> = {
  week: weeks(),
  month: months(),
  biweekly: biweeks(),
  quarter: quarters(),
  year: years(),
};

export function ExecutiveOverview() {
  const { client, clientId, role } = useAudience();
  const [lines, setLines] = useState<BudgetLine[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [compose, setCompose] = useState(false);
  const budgetOpener = useRef<HTMLButtonElement>(null);
  const [stageChoice, setStageChoice] = useState<Record<FunnelRow, string>>(blankStages);
  const [lifecycleDays, setLifecycleDays] = useState<LifecycleDay[]>([]);
  const warehouse = clientId === "pq" && !client.standIn;
  const [grain, setGrain] = useState<Grain>("month");
  const [periodId, setPeriodId] = useState(catalog.month[catalog.month.length - 1].id);
  const [periodFrom, setPeriodFrom] = useState(fileBounds.min);
  const [periodTo, setPeriodTo] = useState(fileBounds.max);
  const [compareFrom, setCompareFrom] = useState(fileBounds.min);
  const [compareTo, setCompareTo] = useState(fileBounds.max);

  const current = grain === "custom"
    ? { id: "custom", label: rangeLabel(periodFrom, periodTo), from: periodFrom, to: periodTo }
    : catalog[grain].find((item) => item.id === periodId) ?? catalog[grain][catalog[grain].length - 1];
  const previous = grain === "custom"
    ? { id: "compare", label: rangeLabel(compareFrom, compareTo), from: compareFrom, to: compareTo }
    : previousSpan(current, grain);

  const chooseGrain = (next: Grain) => {
    if (next === "custom" && grain !== "custom") {
      const selected = catalog[grain].find((item) => item.id === periodId) ?? current;
      const prior = previousSpan(selected, grain);
      setPeriodFrom(clampDate(selected.from, fileBounds.min, fileBounds.max));
      setPeriodTo(clampDate(selected.to, fileBounds.min, fileBounds.max));
      setCompareFrom(clampDate(prior.from, fileBounds.min, fileBounds.max));
      setCompareTo(clampDate(prior.to, fileBounds.min, fileBounds.max));
    }
    if (next !== "custom" && !catalog[next].some((item) => item.id === periodId)) {
      setPeriodId(catalog[next][catalog[next].length - 1].id);
    }
    setGrain(next);
  };

  useEffect(() => {
    let cancel = false;
    listBudgetState(clientId).then((state) => {
      if (!cancel) {
        setLines(state.lines);
        setHidden(state.hidden);
      }
    });
    return () => {
      cancel = true;
    };
  }, [clientId]);

  useEffect(() => {
    setStageChoice(readStoredStages(clientId));
    setLifecycleDays([]);
    if (clientId !== "pq") return;
    let cancel = false;
    listLifecycleDays(clientId).then((rows) => {
      if (!cancel) setLifecycleDays(rows);
    }).catch(() => {
      if (!cancel) setLifecycleDays([]);
    });
    return () => {
      cancel = true;
    };
  }, [clientId]);

  const lifecycle = warehouse
    ? [...new Set(lifecycleDays.map((row) => row.stage))].sort((a, b) => {
        const left = stageOrder.indexOf(a);
        const right = stageOrder.indexOf(b);
        return (left < 0 ? stageOrder.length : left) - (right < 0 ? stageOrder.length : right);
      })
    : [];

  const chooseStage = (row: FunnelRow, stage: string) => {
    setStageChoice((currentStages) => {
      const next = { ...currentStages, [row]: stage };
      try {
        sessionStorage.setItem(stageStorageKey(clientId), JSON.stringify(next));
      } catch {
        // The choice still stays in this view when the date filter changes.
      }
      return next;
    });
  };

  const stageTitle = (row: FunnelRow) => (lifecycle.includes(stageChoice[row]) ? stageChoice[row] : "Choose a stage");
  const openBudget = (add: boolean, button: HTMLButtonElement) => {
    budgetOpener.current = button;
    setCompose(add);
    setEditing(true);
  };
  const closeBudget = () => {
    setEditing(false);
    const opener = budgetOpener.current;
    window.setTimeout(() => opener?.focus(), 0);
  };

  const activeLines = lines.filter((line) => line.from <= current.to && line.to >= current.from);
  const budgetTotal = activeLines.reduce((sum, line) => sum + line.amount, 0);
  const budgetItems = [...activeLines].sort((left, right) => right.amount - left.amount || left.name.localeCompare(right.name));
  const applyBudget = (state: BudgetState) => {
    setLines(state.lines);
    setHidden(state.hidden);
  };

  const fileNote = coverageNote(current);
  const compareNote = coverage(previous) === "none"
    ? `${previous.label} is not in the file.`
    : coverageNote(previous);

  return (
    <>
      <div className="paid-filters exec-filters" role="group" aria-label="Executive Overview Filters">
        <label>
          Comparison
          <select value={grain} onChange={(event) => chooseGrain(event.target.value as Grain)}>
            {(["week", "month", "biweekly", "quarter", "year", "custom"] as const).map((item) => (
              <option key={item} value={item}>{grainLabel[item]}</option>
            ))}
          </select>
        </label>
        {grain === "custom" ? (
          <>
            <div className="exec-dates">
              <p className="exec-filter-name">Period</p>
              <label>
                From
                <input type="date" min={fileBounds.min} max={periodTo} value={periodFrom} onChange={(event) => setPeriodFrom(clampDate(event.target.value, fileBounds.min, periodTo))} />
              </label>
              <label>
                To
                <input type="date" min={periodFrom} max={fileBounds.max} value={periodTo} onChange={(event) => setPeriodTo(clampDate(event.target.value, periodFrom, fileBounds.max))} />
              </label>
            </div>
            <div className="exec-dates">
              <p className="exec-filter-name">Compared to</p>
              <label>
                From
                <input type="date" min={fileBounds.min} max={compareTo} value={compareFrom} onChange={(event) => setCompareFrom(clampDate(event.target.value, fileBounds.min, compareTo))} />
              </label>
              <label>
                To
                <input type="date" min={compareFrom} max={fileBounds.max} value={compareTo} onChange={(event) => setCompareTo(clampDate(event.target.value, compareFrom, fileBounds.max))} />
              </label>
            </div>
          </>
        ) : (
          <label>
            {periodLabel[grain]}
            <select value={current.id} onChange={(event) => setPeriodId(event.target.value)}>
              {catalog[grain].map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="lede">
        {current.label} compared with {previous.label}.
        {fileNote ? ` ${fileNote}` : ""}
        {compareNote ? ` ${compareNote}` : ""}
      </p>

      <section aria-label={`What ${client.name} invested`}>
        <h2>What {client.name} invested</h2>
        <BudgetCard
          items={budgetItems}
          total={budgetTotal}
          span={current}
          canEdit={role === "wgi"}
          onEdit={(button) => openBudget(false, button)}
          onAdd={(button) => openBudget(true, button)}
        />
        {role === "wgi" ? (
          <BudgetDialog
            open={editing}
            compose={compose}
            clientId={clientId}
            lines={lines}
            current={current}
            onClose={closeBudget}
            onChange={applyBudget}
          />
        ) : null}
      </section>

      <section aria-label="Demand it created">
        <h2>Demand it created</h2>
        <p className="demand-note">{demandSectionNote(current)}</p>
        <div className="exec-demand">
          {demandCards.map((name) => (
            <DemandCard
              key={name}
              title={stageTitle(name)}
              chosen={lifecycle.includes(stageChoice[name]) ? stageChoice[name] : ""}
              stages={lifecycle}
              days={lifecycleDays}
              span={current}
              previous={previous}
              onChoose={(stage) => chooseStage(name, stage)}
            />
          ))}
        </div>
        <FunnelChart label={current.label} stages={lifecycle} choice={stageChoice} days={lifecycleDays} span={current} onChoose={chooseStage} />
      </section>

      <section aria-label="Pipeline it produced">
        <h2>Pipeline it produced</h2>
        <PipelineChart ready={warehouse} />
      </section>

      <section aria-label="Revenue it closed">
        <h2>Revenue it closed</h2>
        <ClosedWonCard key={clientId} clientId={clientId} />
      </section>

      <section aria-label="Return on the investment">
        <h2>Return on the investment</h2>
        <div className="exec-stack">
          <Figure
            name="Marketing ROI"
            value={missing}
            window={current.label}
            note="Marketing-sourced SAL revenue potential ÷ FY2026 budget."
          />
        </div>
      </section>
    </>
  );
}

function sameName(left: string, right: string) {
  return left.toLowerCase() === right.toLowerCase();
}

function budgetDisplay(lines: BudgetLine[], hidden: string[]) {
  const rows: { key: string; name: string; amount: number | null; period: string }[] = [];
  const used = new Set<string>();
  for (const preset of budgetLines) {
    const matches = lines.filter((line) => sameName(line.name, preset));
    if (!matches.length) {
      if (hidden.some((name) => sameName(name, preset))) continue;
      rows.push({ key: preset, name: preset, amount: null, period: "" });
      continue;
    }
    for (const line of matches) {
      used.add(line.id);
      rows.push({ key: line.id, name: line.name, amount: line.amount, period: rangeLabel(line.from, line.to) });
    }
  }
  for (const line of lines) {
    if (used.has(line.id)) continue;
    rows.push({ key: line.id, name: line.name, amount: line.amount, period: rangeLabel(line.from, line.to) });
  }
  return rows;
}

const budgetRamp = [color.teal600, color.teal500, color.teal400, color.teal300, color.teal200];

function BudgetCard({
  items,
  total,
  span,
  canEdit,
  onEdit,
  onAdd,
}: {
  items: BudgetLine[];
  total: number;
  span: Span;
  canEdit: boolean;
  onEdit: (button: HTMLButtonElement) => void;
  onAdd: (button: HTMLButtonElement) => void;
}) {
  const [hot, setHot] = useState<string | null>(null);
  const tipId = useId();
  const note = `Sum of the line items for ${span.label}. Each amount is the budget entered for its own dates, and categories still marked not on file are not in the sum.`;
  return (
    <figure className="chart exec-budget" onMouseLeave={() => setHot(null)}>
      <div className="alloc-head">
        <div>
          <p className="alloc-kicker">Marketing budget</p>
          <div className="alloc-total-row">
            <p className={items.length ? "alloc-total" : "alloc-missing"}>{items.length ? pipelineMoney(total) : missing}</p>
            <span className="alloc-info">
              <button type="button" aria-label="About this total" aria-describedby={tipId}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 7.2v4.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="8" cy="5" r="0.75" fill="currentColor" /></svg>
              </button>
              <span className="alloc-tip" id={tipId} role="tooltip">{note}</span>
            </span>
            <span className="alloc-pill">{periodPill(span.from, span.to)}</span>
          </div>
        </div>
        {canEdit ? (
          <button type="button" className="alloc-edit" onClick={(event) => onEdit(event.currentTarget)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 3.2 12.8 6.8M3 13l.7-2.8L10.6 3.3a1.2 1.2 0 0 1 1.7 0l.4.4a1.2 1.2 0 0 1 0 1.7L5.8 12.3 3 13Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
            Edit
          </button>
        ) : null}
      </div>
      {items.length ? (
        <>
          <div className={hot ? "alloc-bar dim" : "alloc-bar"} aria-hidden="true">
            {items.map((line, index) => (
              <span
                key={line.id}
                className={hot === line.id ? "alloc-seg on" : "alloc-seg"}
                style={{ flexGrow: line.amount, background: budgetRamp[index % budgetRamp.length] }}
                onMouseEnter={() => setHot(line.id)}
              />
            ))}
          </div>
          <ul className="alloc-list">
            {items.map((line, index) => {
              const share = total ? (line.amount / total) * 100 : 0;
              const ownDates = line.from !== span.from || line.to !== span.to;
              return (
                <li key={line.id} className={hot === line.id ? "on" : hot ? "dim" : ""} onMouseEnter={() => setHot(line.id)}>
                  <i style={{ background: budgetRamp[index % budgetRamp.length] }} />
                  <span className="alloc-copy">
                    <span className="alloc-name" title={line.name}>{line.name}</span>
                    {ownDates ? <span className="alloc-dates">{periodPill(line.from, line.to)}</span> : null}
                  </span>
                  <span className="alloc-pct">{shareText(share)}</span>
                  <span className="alloc-amount">{pipelineMoney(line.amount)}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className="alloc-empty">
          <p>No budget entered for this month</p>
          {canEdit ? (
            <button type="button" className="alloc-add" onClick={(event) => onAdd(event.currentTarget)}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              Add line item
            </button>
          ) : null}
        </div>
      )}
    </figure>
  );
}

function DemandCard({
  title,
  chosen,
  stages,
  days,
  span,
  previous,
  onChoose,
}: {
  title: string;
  chosen: string;
  stages: string[];
  days: LifecycleDay[];
  span: Span;
  previous: Span;
  onChoose: (stage: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const prior = demandPrior(span, previous);
  const now = chosen ? entered(days, chosen, span) : null;
  const then = chosen ? entered(days, chosen, prior.span) : null;
  const spark = sparkMonths(span).map((month) => ({
    ...month,
    value: chosen ? monthEntered(days, chosen, month.year, month.month) : 0,
  }));

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  let pill: { text: string; tone: "up" | "down" | "flat" } | null = null;
  if (now !== null && then !== null) {
    if (!then && now > 0) pill = { text: "New", tone: "flat" };
    else if (!then) pill = { text: "—", tone: "flat" };
    else {
      const pct = ((now - then) / then) * 100;
      pill = { text: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`, tone: pct < 0 ? "down" : pct > 0 ? "up" : "flat" };
    }
  }

  return (
    <article className="chart demand-card">
      <div className="demand-pick" ref={menuRef}>
        <button type="button" className="demand-stage" aria-haspopup="listbox" aria-expanded={open} disabled={!stages.length} onClick={() => setOpen((value) => !value)}>
          <span>{stages.length ? title : "No lifecycle stages are on file"}</span>
          <Chevron />
        </button>
        {open ? (
          <div className="pipe-menu demand-menu" role="listbox" aria-label={`Lifecycle stage for ${title}`}>
            <button type="button" role="option" aria-selected={chosen === ""} className="pipe-option" onClick={() => { onChoose(""); setOpen(false); }}>Choose a stage</button>
            {stages.map((stage) => (
              <button key={stage} type="button" role="option" aria-selected={chosen === stage} className="pipe-option" onClick={() => { onChoose(stage); setOpen(false); }}>{stage}</button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="demand-main">
        <p className={now === null ? "demand-count missing" : "demand-count"}>{now === null ? missing : now.toLocaleString("en-US")}</p>
        {chosen ? <DemandSpark values={spark.map((month) => month.value)} partial={spark[spark.length - 1]?.partial ?? false} /> : null}
      </div>
      {pill ? (
        <span className="demand-move">
          <span className={`mom-pill ${pill.tone}`}>{pill.tone === "flat" ? null : <TrendArrow down={pill.tone === "down"} />}{pill.text}</span>
          <span className="mom-vs">{prior.label}</span>
        </span>
      ) : null}
    </article>
  );
}

function DemandSpark({ values, partial }: { values: number[]; partial: boolean }) {
  const width = 96;
  const height = 32;
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => ({
    x: values.length === 1 ? width / 2 : (index / (values.length - 1)) * width,
    y: height - 3 - (value / max) * (height - 8),
  }));
  const path = (rows: { x: number; y: number }[]) => rows.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const solid = partial && points.length > 1 ? points.slice(0, -1) : points;
  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  return (
    <svg className="demand-spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path(solid)} fill="none" stroke={color.teal500} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      {partial && prev && last ? <path d={`M${prev.x.toFixed(1)} ${prev.y.toFixed(1)} L${last.x.toFixed(1)} ${last.y.toFixed(1)}`} fill="none" stroke={color.teal500} strokeWidth="1.75" strokeLinecap="round" strokeDasharray="3 3" /> : null}
      {last ? <circle cx={last.x} cy={last.y} r="2.5" fill={color.teal500} /> : null}
    </svg>
  );
}

function TrendArrow({ down }: { down?: boolean }) {
  return <svg className={down ? "trend down" : "trend"} viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2.2v7.2M6 2.2 3.4 4.8M6 2.2l2.6 2.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function demandPrior(span: Span, previous: Span) {
  if (!/^\d{4}-\d{2}$/.test(span.id) || coverage(span) !== "partial") {
    if (/^\d{4}-\d{2}$/.test(previous.id)) return { span: previous, label: `vs ${monthName(Number(previous.id.slice(5, 7))).slice(0, 3)}` };
    return { span: previous, label: `vs ${previous.label}` };
  }
  const year = Number(span.id.slice(0, 4));
  const month = Number(span.id.slice(5, 7));
  const window = clippedMonth(year, month);
  const prior = priorWindow(window, year, month);
  return { span: { id: prior.from, label: versusLabel(prior.from, prior.to, true), from: prior.from, to: prior.to }, label: versusLabel(prior.from, prior.to, true) };
}

function sparkMonths(span: Span) {
  const end = parse(span.to > fileBounds.max ? fileBounds.max : span.to);
  let year = end.getFullYear();
  let month = end.getMonth() + 1;
  const rows: { year: number; month: number; partial: boolean }[] = [];
  for (let index = 0; index < 6; index += 1) {
    rows.unshift({ year, month, partial: false });
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  const last = rows[rows.length - 1];
  if (last) last.partial = clippedMonth(last.year, last.month).partial;
  return rows;
}

function monthEntered(days: LifecycleDay[], stage: string, year: number, month: number) {
  const key = `${year}-${pad(month)}`;
  return days.reduce((sum, row) => sum + (row.stage === stage && row.day.startsWith(key) ? row.contacts : 0), 0);
}

function demandSectionNote(span: Span) {
  const base = "People who entered each HubSpot lifecycle stage.";
  if (coverage(span) !== "partial") return base;
  if (span.to > fileBounds.max) {
    const end = parse(fileBounds.max);
    const month = monthName(end.getMonth() + 1);
    return `${base} ${month} runs through ${month.slice(0, 3)} ${end.getDate()}.`;
  }
  if (span.from < fileBounds.min) {
    const start = parse(fileBounds.min);
    const month = monthName(start.getMonth() + 1);
    return `${base} ${month} starts ${month.slice(0, 3)} ${start.getDate()}.`;
  }
  return base;
}

function BudgetDialog({
  open,
  compose,
  clientId,
  lines,
  current,
  onClose,
  onChange,
}: {
  open: boolean;
  compose: boolean;
  clientId: string;
  lines: BudgetLine[];
  current: Span;
  onClose: () => void;
  onChange: (state: BudgetState) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [when, setWhen] = useState<"current" | "past">("current");
  const [mode, setMode] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState(current.from);
  const [to, setTo] = useState(current.to);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setWhen("current");
      setMode(compose ? "add" : null);
      setConfirmId(null);
      setName("");
      setAmount("");
      setFrom(current.from);
      setTo(current.to);
      setError("");
      setNotice("");
      setCalendarOpen(false);
    }
    wasOpen.current = open;
  }, [open, compose, current.from, current.to]);

  const clearForm = () => {
    setMode(null);
    setName("");
    setAmount("");
    setFrom(current.from);
    setTo(current.to);
    setError("");
    setCalendarOpen(false);
  };

  const currentLines = [...lines.filter((line) => line.from <= current.to && line.to >= current.from)].sort((left, right) => right.amount - left.amount || left.name.localeCompare(right.name));
  const pastLines = [...lines.filter((line) => line.to < current.from || line.from > current.to)].sort((left, right) => right.amount - left.amount || left.name.localeCompare(right.name));
  const shown = when === "current" ? currentLines : pastLines;
  const fieldErrors = budgetFieldErrors(name, amount, from, to);
  const formReady = !fieldErrors.name && !fieldErrors.amount && !fieldErrors.dates;

  const save = async () => {
    if (!formReady) return;
    setPending(true);
    const result = await saveBudgetLine({ clientId, id: mode && mode !== "add" ? mode : undefined, name, amount: amount.replace(/[$,\s]/g, ""), from, to });
    setPending(false);
    if (result.error) {
      setError(result.error);
      onChange(result);
      return;
    }
    onChange(result);
    setNotice(mode === "add" ? "Line item added" : "Line item saved");
    clearForm();
  };

  const startAdd = () => {
    setConfirmId(null);
    setMode("add");
    setName("");
    setAmount("");
    setFrom(current.from);
    setTo(current.to);
    setError("");
    setCalendarOpen(false);
  };

  const startEdit = (line: BudgetLine) => {
    setConfirmId(null);
    setMode(line.id);
    setName(line.name);
    setAmount(formatAmountInput(String(line.amount)));
    setFrom(line.from);
    setTo(line.to);
    setError("");
    setCalendarOpen(false);
  };

  const remove = async (id: string) => {
    setPending(true);
    const next = await deleteBudgetLine(clientId, id);
    setPending(false);
    onChange(next);
    setConfirmId(null);
    if (mode === id) clearForm();
    setNotice("Line item deleted");
  };

  const showWhen = (next: "current" | "past") => {
    setWhen(next);
    setConfirmId(null);
    clearForm();
  };

  const form = (
    <BudgetEditor
      name={name}
      amount={amount}
      from={from}
      to={to}
      errors={fieldErrors}
      serverError={error}
      pending={pending}
      ready={formReady}
      calendarOpen={calendarOpen}
      setCalendarOpen={setCalendarOpen}
      setName={setName}
      setAmount={(value) => setAmount(formatAmountInput(value))}
      setRange={(nextFrom, nextTo) => { setFrom(nextFrom); setTo(nextTo); }}
      onCancel={clearForm}
      onSave={() => void save()}
    />
  );

  return (
    <dialog
      ref={dialog}
      className="budget-dialog"
      aria-labelledby="budget-dialog-title"
      onCancel={(event) => {
        if (!calendarOpen) return;
        event.preventDefault();
        setCalendarOpen(false);
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="budget-sheet">
        <div className="budget-sheet-head">
          <h2 id="budget-dialog-title">Marketing budget</h2>
          <button type="button" className="budget-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4 4 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="budget-switch" role="group" aria-label="Current or past line items">
          <button type="button" aria-pressed={when === "current"} onClick={() => showWhen("current")}>Current</button>
          <button type="button" aria-pressed={when === "past"} onClick={() => showWhen("past")}>Past</button>
        </div>
        <ul className="budget-lines">
          {shown.map((line) => (
            mode === line.id ? <li key={line.id}>{form}</li> : (
              <li key={line.id} className="budget-row">
                {confirmId === line.id ? (
                  <div className="budget-confirm">
                    <p>Delete {line.name}?</p>
                    <button type="button" disabled={pending} onClick={() => setConfirmId(null)}>Cancel</button>
                    <button type="button" className="danger" disabled={pending} onClick={() => void remove(line.id)}>Delete</button>
                  </div>
                ) : (
                  <>
                    <span className="budget-row-copy">
                      <strong title={line.name}>{line.name}</strong>
                      <span>{periodPill(line.from, line.to)}</span>
                    </span>
                    <span className="budget-row-amount">{pipelineMoney(line.amount)}</span>
                    <span className="budget-row-actions">
                      <button type="button" aria-label={`Edit ${line.name}`} disabled={pending} onClick={() => startEdit(line)}>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 3.2 12.8 6.8M3 13l.7-2.8L10.6 3.3a1.2 1.2 0 0 1 1.7 0l.4.4a1.2 1.2 0 0 1 0 1.7L5.8 12.3 3 13Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
                      </button>
                      <button type="button" aria-label={`Delete ${line.name}`} disabled={pending} onClick={() => setConfirmId(line.id)}>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3.2h3V4.5M5 4.5l.4 8h5.2l.4-8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button>
                    </span>
                  </>
                )}
              </li>
            )
          ))}
          {mode === "add" ? <li>{form}</li> : null}
        </ul>
        {!shown.length && mode !== "add" ? <p className="budget-empty">{when === "current" ? "No line items in this period." : "No past line items."}</p> : null}
        {mode === "add" ? null : (
          <button type="button" className="alloc-add" onClick={startAdd}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            Add line item
          </button>
        )}
        {notice ? <p className="budget-toast" role="status">{notice}</p> : null}
      </div>
    </dialog>
  );
}

function BudgetEditor({
  name,
  amount,
  from,
  to,
  errors,
  serverError,
  pending,
  ready,
  calendarOpen,
  setCalendarOpen,
  setName,
  setAmount,
  setRange,
  onCancel,
  onSave,
}: {
  name: string;
  amount: string;
  from: string;
  to: string;
  errors: { name?: string; amount?: string; dates?: string };
  serverError: string;
  pending: boolean;
  ready: boolean;
  calendarOpen: boolean;
  setCalendarOpen: (open: boolean) => void;
  setName: (value: string) => void;
  setAmount: (value: string) => void;
  setRange: (from: string, to: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [touched, setTouched] = useState({ name: false, amount: false, dates: false });
  const nameId = useId();
  const amountId = useId();
  const dateId = useId();
  return (
    <form
      className="budget-editor"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched({ name: true, amount: true, dates: true });
        if (ready) onSave();
      }}
    >
      <label>
        Line item name
        <input value={name} maxLength={80} aria-invalid={Boolean(touched.name && errors.name)} aria-describedby={touched.name && errors.name ? nameId : undefined} onBlur={() => setTouched((current) => ({ ...current, name: true }))} onChange={(event) => setName(event.target.value)} />
        {touched.name && errors.name ? <span className="budget-error" id={nameId}>{errors.name}</span> : null}
      </label>
      <label>
        Budget
        <span className="budget-money">
          <span aria-hidden="true">$</span>
          <input value={amount} inputMode="decimal" aria-invalid={Boolean(touched.amount && errors.amount)} aria-describedby={touched.amount && errors.amount ? amountId : undefined} onBlur={() => setTouched((current) => ({ ...current, amount: true }))} onChange={(event) => setAmount(event.target.value)} />
        </span>
        {touched.amount && errors.amount ? <span className="budget-error" id={amountId}>{errors.amount}</span> : null}
      </label>
      <DateRangeField from={from} to={to} open={calendarOpen} setOpen={setCalendarOpen} error={touched.dates ? errors.dates : ""} errorId={dateId} onBlur={() => setTouched((current) => ({ ...current, dates: true }))} onChange={setRange} />
      {serverError ? <p className="budget-error">{serverError}</p> : null}
      <div className="budget-editor-actions">
        <button type="submit" disabled={pending || !ready}>Save</button>
        <button type="button" disabled={pending} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function DateRangeField({
  from,
  to,
  open,
  setOpen,
  error,
  errorId,
  onBlur,
  onChange,
}: {
  from: string;
  to: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  error?: string;
  errorId: string;
  onBlur: () => void;
  onChange: (from: string, to: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(() => parse(from || to));
  const [anchor, setAnchor] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, setOpen]);

  const pick = (day: string) => {
    onBlur();
    if (!anchor) {
      setAnchor(day);
      onChange(day, day);
      return;
    }
    onChange(anchor < day ? anchor : day, anchor < day ? day : anchor);
    setAnchor(null);
    setOpen(false);
  };

  const year = cursor.getFullYear();
  const month = cursor.getMonth() + 1;
  const cells = monthCells(year, month);

  return (
    <div className="budget-range" ref={ref}>
      <span className="budget-range-label">Date range</span>
      <button type="button" className="budget-range-button" aria-expanded={open} aria-describedby={error ? errorId : undefined} onClick={() => { setCursor(parse(from || to)); setOpen(!open); }}>
        {from && to ? `${periodPill(from, to).replace("–", " – ")}` : "Choose dates"}
      </button>
      {open ? (
        <div className="budget-cal" role="dialog" aria-label="Choose a date range">
          <div className="budget-cal-head">
            <button type="button" className="prev" aria-label="Previous month" onClick={() => setCursor(new Date(year, month - 2, 1))}><Chevron /></button>
            <strong>{monthName(month)} {year}</strong>
            <button type="button" className="next" aria-label="Next month" onClick={() => setCursor(new Date(year, month, 1))}><Chevron /></button>
          </div>
          <div className="budget-cal-week" aria-hidden="true">{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="budget-cal-grid">
            {cells.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const selected = day === from || day === to;
              const inside = Boolean(from && to && day > from && day < to);
              return <button key={day} type="button" className={selected ? "selected" : inside ? "inside" : ""} onClick={() => pick(day)}>{Number(day.slice(8))}</button>;
            })}
          </div>
          <p>{anchor ? "Choose an end date." : "Choose a start date, then an end date."}</p>
        </div>
      ) : null}
      {error ? <span className="budget-error" id={errorId}>{error}</span> : null}
    </div>
  );
}

function budgetFieldErrors(name: string, amount: string, from: string, to: string) {
  const errors: { name?: string; amount?: string; dates?: string } = {};
  if (!name.trim()) errors.name = "Enter a name";
  const value = Number(amount.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(value) || value <= 0) errors.amount = "Budget must be greater than 0";
  if (!from || !to || to < from) errors.dates = "End date must be after start date";
  return errors;
}

function formatAmountInput(value: string) {
  const cleaned = value.replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const [whole, fraction] = cleaned.split(".");
  const digits = whole.replace(/^0+(?=\d)/, "");
  const grouped = (digits || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction.slice(0, 2)}`;
}

function monthCells(year: number, month: number) {
  const first = new Date(year, month - 1, 1);
  const padCount = (first.getDay() + 6) % 7;
  const days = new Date(year, month, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: padCount }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(iso(new Date(year, month - 1, day)));
  return cells;
}

function periodPill(from: string, to: string) {
  const start = parse(from);
  const end = parse(to);
  const mon = (date: Date) => monthName(date.getMonth() + 1).slice(0, 3);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) return `${mon(start)} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
  if (start.getFullYear() === end.getFullYear()) return `${mon(start)} ${start.getDate()} – ${mon(end)} ${end.getDate()}, ${end.getFullYear()}`;
  return rangeLabel(from, to);
}

function funnelPill(label: string) {
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const short = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [first, ...rest] = label.split(" ");
  const index = months.indexOf(first);
  if (index >= 0 && rest.length === 1) return `${short[index]} ${rest[0]}`;
  return label;
}

function funnelTip(title: string, count: number | null, top: number | null) {
  if (count === null) return `${title}. Not on file.`;
  const shown = count.toLocaleString("en-US");
  if (top === null || top === 0) return `${title}. ${shown}.`;
  const pct = (count / top) * 100;
  const share = Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  return `${title}. ${shown}. ${share} of the top level.`;
}

function mixWhite(hex: string, amount: number) {
  const value = Number.parseInt(hex.slice(1), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  const red = mix((value >> 16) & 255);
  const green = mix((value >> 8) & 255);
  const blue = mix(value & 255);
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function slabGeometry(index: number, count: number, width: number) {
  const neck = 0.36;
  const step = (1 - neck) / count;
  const topFrac = 1 - index * step;
  const bottomFrac = 1 - (index + 1) * step;
  const topInset = ((1 - topFrac) / 2) * width;
  const bottomInset = ((1 - bottomFrac) / 2) * width;
  const body = 52;
  const last = index === count - 1;
  const height = last ? 68 : body;
  const d = last ? neckPath(width, topInset, bottomInset, body) : roundedPoly([
    { x: topInset, y: 0 },
    { x: width - topInset, y: 0 },
    { x: width - bottomInset, y: body },
    { x: bottomInset, y: body },
  ], 6);
  return { d, height, edge: ((topFrac + bottomFrac) / 4) * 100, mid: bottomFrac * 100 };
}

function roundedPoly(points: { x: number; y: number }[], radius: number) {
  const total = points.length;
  let path = "";
  for (let index = 0; index < total; index += 1) {
    const prev = points[(index + total - 1) % total];
    const curr = points[index];
    const next = points[(index + 1) % total];
    const inX = curr.x - prev.x;
    const inY = curr.y - prev.y;
    const outX = next.x - curr.x;
    const outY = next.y - curr.y;
    const inLen = Math.hypot(inX, inY) || 1;
    const outLen = Math.hypot(outX, outY) || 1;
    const curve = Math.min(radius, inLen / 2, outLen / 2);
    const startX = curr.x - (inX / inLen) * curve;
    const startY = curr.y - (inY / inLen) * curve;
    const endX = curr.x + (outX / outLen) * curve;
    const endY = curr.y + (outY / outLen) * curve;
    path += index === 0 ? `M ${startX} ${startY}` : ` L ${startX} ${startY}`;
    path += ` Q ${curr.x} ${curr.y} ${endX} ${endY}`;
  }
  return `${path} Z`;
}

function neckPath(width: number, topInset: number, bottomInset: number, body: number) {
  const radius = 6;
  const tip = body + 16;
  const shoulder = body - 8;
  const leftTop = topInset;
  const rightTop = width - topInset;
  const leftBottom = bottomInset;
  const rightBottom = width - bottomInset;
  const mid = width / 2;
  const rightShoulder = rightTop + (rightBottom - rightTop) * (shoulder / body);
  const leftShoulder = leftTop + (leftBottom - leftTop) * (shoulder / body);
  return [
    `M ${leftTop + radius} 0`,
    `L ${rightTop - radius} 0`,
    `Q ${rightTop} 0 ${rightTop + (rightShoulder - rightTop) * (radius / shoulder)} ${radius}`,
    `L ${rightShoulder} ${shoulder}`,
    `C ${rightBottom} ${body - 2} ${mid + (rightBottom - mid) * 0.55} ${tip} ${mid} ${tip}`,
    `C ${mid - (mid - leftBottom) * 0.55} ${tip} ${leftBottom} ${body - 2} ${leftShoulder} ${shoulder}`,
    `L ${leftTop + (leftShoulder - leftTop) * (radius / shoulder)} ${radius}`,
    `Q ${leftTop} 0 ${leftTop + radius} 0`,
    "Z",
  ].join(" ");
}

const funnelColors = [color.teal100, color.teal200, color.teal300, color.teal400, color.teal500];
const funnelInk = [color.teal700, color.teal700, color.teal700, color.teal700, color.bgCard];

function FunnelChart({
  label,
  stages,
  choice,
  days,
  span,
  onChoose,
}: {
  label: string;
  stages: string[];
  choice: Record<FunnelRow, string>;
  days: LifecycleDay[];
  span: Span;
  onChoose: (row: FunnelRow, stage: string) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const slab = listRef.current?.querySelector(".funnel-slab");
    if (!slab) return;
    const measure = () => setWidth(Math.round(slab.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slab);
    return () => observer.disconnect();
  }, [label]);

  const rows = funnel.map((name) => {
    const stage = stages.includes(choice[name]) ? choice[name] : "";
    const count = stage ? entered(days, stage, span) : null;
    return { name, stage, count, title: stage || "Choose a stage" };
  });
  const topCount = rows[0]?.count ?? null;

  return (
    <figure className="chart exec-funnel" aria-label={`Funnel, ${label}`}>
      <div className="funnel-head">
        <h3>Funnel</h3>
        <p className="funnel-pill">{funnelPill(label)}</p>
      </div>
      <ol className="funnel-levels" key={label} ref={listRef}>
        {rows.map((row, index) => {
          const shape = slabGeometry(index, funnel.length, Math.max(width, 1));
          const countLabel = row.count === null ? missing : row.count.toLocaleString("en-US");
          const tipId = `funnel-tip-${index}`;
          return (
            <li key={row.name} className="funnel-level" style={{ ["--i" as string]: String(index), ["--edge" as string]: `${shape.edge}%`, ["--mid" as string]: `${shape.mid}%`, ["--ink" as string]: funnelInk[index], ["--dot" as string]: funnelColors[index] }}>
              <div className="funnel-slab">
                <svg viewBox={`0 0 ${Math.max(width, 1)} ${shape.height}`} width="100%" height={shape.height} role="img" aria-label={`Level ${index + 1}, ${row.title}: ${countLabel}`}>
                  <defs>
                    <linearGradient id={`funnel-fill-${index}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor={mixWhite(funnelColors[index], 0.05)} />
                      <stop offset="1" stopColor={funnelColors[index]} />
                    </linearGradient>
                  </defs>
                  <path d={shape.d} fill={`url(#funnel-fill-${index})`} />
                </svg>
                <span className="funnel-name" aria-hidden="true">{row.title}</span>
                <span className="funnel-leader" aria-hidden="true" />
                <span className="funnel-tip" id={tipId} role="tooltip">{funnelTip(row.title, row.count, topCount)}</span>
              </div>
              <div className="funnel-meter" aria-hidden="true">
                <span className={row.count === null ? "funnel-count is-missing" : row.count === 0 ? "funnel-count is-zero" : "funnel-count"}>{countLabel}</span>
              </div>
              <label className="funnel-pick">
                <span className="funnel-dot" aria-hidden="true" />
                <select
                  className="funnel-select"
                  aria-label={`Lifecycle stage for level ${index + 1}, ${row.title}`}
                  aria-describedby={tipId}
                  value={stages.includes(choice[row.name]) ? choice[row.name] : ""}
                  disabled={!stages.length}
                  onChange={(event) => onChoose(row.name, event.target.value)}
                >
                  <option value="">{stages.length ? "Choose a stage" : "No lifecycle stages are on file"}</option>
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>{stage}</option>
                  ))}
                </select>
              </label>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

const sourceOrder = ["PAID_SEARCH", "ORGANIC_SEARCH", "DIRECT_TRAFFIC", "REFERRALS", "AI_REFERRALS", "OFFLINE", ""];

const dealSources = [...new Set(pipelineDeals.map((row) => row.source))].sort((left, right) => {
  const leftOrder = sourceOrder.indexOf(left);
  const rightOrder = sourceOrder.indexOf(right);
  return (leftOrder < 0 ? sourceOrder.length : leftOrder) - (rightOrder < 0 ? sourceOrder.length : rightOrder);
});

const pipelineIds = pipelineChoices.filter((item) => item.id !== "all").map((item) => item.id);

const dealStageGroups = pipelineChoices.filter((item) => item.id !== "all").map((item) => ({
  id: item.id,
  label: item.label,
  stages: [...new Set(pipelineDeals.filter((row) => row.pipeline === item.id).map((row) => row.stage))]
    .sort((left, right) => dealStageOrder(item.id, left) - dealStageOrder(item.id, right)),
}));

function PipelineChart({ ready }: { ready: boolean }) {
  const [year, setYear] = useState(defaultPipelineYear);
  const [picked, setPicked] = useState<string | null>(null);
  const [stage, setStage] = useState("");
  const [pipelines, setPipelines] = useState<string[]>(pipelineIds);
  const [sources, setSources] = useState<string[]>(dealSources);
  const [menu, setMenu] = useState<"year" | "pipeline" | "stage" | "source" | null>(null);
  const [stageQuery, setStageQuery] = useState("");
  const [about, setAbout] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const months = fileMonths().filter((month) => month.year === year);
  const allSources = sources.length === dealSources.length;
  const allPipelines = pipelines.length === pipelineIds.length;
  const pipelineSet = new Set(pipelines);
  const filterKey = `${year}|${[...pipelines].sort().join(",")}|${stage}|${[...sources].sort().join(",")}`;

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

  const pickedMonth = months.find((month) => month.key === picked) ?? null;
  const focusWindow = pickedMonth ? clippedMonth(pickedMonth.year, pickedMonth.month) : clippedYear(year);
  const prior = pickedMonth ? priorWindow(focusWindow, pickedMonth.year, pickedMonth.month) : priorYearWindow(focusWindow);
  const everyone = new Set(dealSources);
  const chosen = new Set(sources);
  const totalNow = ready && focusWindow ? spanDealAmount(focusWindow, stage, everyone, pipelineSet) : null;
  const totalThen = ready && prior ? spanDealAmount(prior, stage, everyone, pipelineSet) : null;
  const selectedNow = ready && focusWindow ? spanDealAmount(focusWindow, stage, chosen, pipelineSet) : null;
  const selectedThen = ready && prior ? spanDealAmount(prior, stage, chosen, pipelineSet) : null;
  const share = totalNow ? ((selectedNow ?? 0) / totalNow) * 100 : null;
  const versus = prior ? (pickedMonth ? versusLabel(prior.from, prior.to, focusWindow.partial) : yearVersusLabel(prior)) : "";
  const rows = months.map((month) => {
    const total = monthDealAmount(month.key, stage, everyone, pipelineSet);
    const selected = monthDealAmount(month.key, stage, chosen, pipelineSet);
    const sourceLines = sourceBreakdown(month.key, stage, sources, pipelineSet).filter((item) => item.amount > 0);
    const clipped = clippedMonth(month.year, month.month);
    return {
      ...month,
      total,
      selected,
      partial: clipped.partial,
      flag: clipped.partial ? partialLabel(clipped, month.year, month.month) : "",
      share: total ? (selected / total) * 100 : 0,
      sourceLines,
    };
  });
  const scale = niceTop(Math.max(...rows.map((row) => row.total), 0));
  const ticks = axisTicks(scale);
  const query = stageQuery.trim().toLowerCase();
  const stageGroups = dealStageGroups.filter((group) => pipelines.includes(group.id)).map((group) => ({
    ...group,
    stages: group.stages.filter((item) => !query || stageLabel(group.id, item).toLowerCase().includes(query) || group.label.toLowerCase().includes(query)),
  })).filter((group) => group.stages.length);

  const applyPipelines = (next: string[]) => {
    setPipelines(next);
    setStage((current) => {
      if (!current) return current;
      const id = current.slice(0, current.indexOf(":"));
      return next.includes(id) ? current : "";
    });
  };
  const togglePipeline = (value: string) => {
    applyPipelines(pipelines.includes(value) ? pipelines.filter((item) => item !== value) : [...pipelines, value]);
  };
  const toggleSource = (value: string) => {
    setSources((currentSources) => currentSources.includes(value) ? currentSources.filter((item) => item !== value) : [...currentSources, value]);
  };
  const chooseYear = (next: number) => {
    setYear(next);
    setPicked(null);
    setMenu(null);
  };
  const chooseMonth = (key: string) => {
    setPicked((currentKey) => currentKey === key ? null : key);
  };

  return (
    <figure className="chart exec-pipeline">
      <div className="exec-pipeline-head">
        <h3>Pipeline created</h3>
        <div className="exec-pipeline-filters" ref={filterRef}>
          <div className="pipe-filter">
            <button type="button" className="pipe-button year" aria-label={`Year, ${year}`} aria-haspopup="listbox" aria-expanded={menu === "year"} disabled={!ready} onClick={() => setMenu(menu === "year" ? null : "year")}>
              <span>{year}</span>
              <Chevron />
            </button>
            {menu === "year" ? (
              <div className="pipe-menu years" role="listbox" aria-label="Year">
                {pipelineYears.map((item) => (
                  <button key={item} type="button" role="option" aria-selected={year === item} className="pipe-option" onClick={() => chooseYear(item)}>{item}</button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="pipe-filter">
            <button type="button" className="pipe-button" aria-label={`Pipeline, ${pipelineFilterLabel(pipelines)}`} aria-haspopup="dialog" aria-expanded={menu === "pipeline"} disabled={!ready} onClick={() => setMenu(menu === "pipeline" ? null : "pipeline")}>
              <span>{pipelineFilterLabel(pipelines)}</span>
              <Chevron />
            </button>
            {menu === "pipeline" ? (
              <div className="pipe-menu" role="group" aria-label="Pipelines">
                <label>
                  <input
                    type="checkbox"
                    checked={allPipelines}
                    ref={(node) => { if (node) node.indeterminate = pipelines.length > 0 && !allPipelines; }}
                    onChange={() => applyPipelines(allPipelines ? [] : [...pipelineIds])}
                  />
                  All pipelines
                </label>
                {pipelineChoices.filter((item) => item.id !== "all").map((item) => (
                  <label key={item.id}>
                    <input type="checkbox" checked={pipelines.includes(item.id)} onChange={() => togglePipeline(item.id)} />
                    {item.label}
                  </label>
                ))}
              </div>
            ) : null}
          </div>
          <div className="pipe-filter">
            <button type="button" className="pipe-button" title={stageButtonLabel(stage)} aria-label={`Deal stage, ${stageButtonLabel(stage)}`} aria-haspopup="listbox" aria-expanded={menu === "stage"} disabled={!ready} onClick={() => { setMenu(menu === "stage" ? null : "stage"); setStageQuery(""); }}>
              <span>{stageButtonLabel(stage)}</span>
              <Chevron />
            </button>
            {menu === "stage" ? (
              <div className="pipe-menu" role="listbox" aria-label="Deal stage">
                <div className="pipe-search">
                  <input autoFocus value={stageQuery} placeholder="Search stages" aria-label="Search stages" onChange={(event) => setStageQuery(event.target.value)} />
                </div>
                {!query || "all stages".includes(query) ? (
                  <button type="button" role="option" aria-selected={stage === ""} className="pipe-option" onClick={() => { setStage(""); setMenu(null); }}>All stages</button>
                ) : null}
                {stageGroups.map((group) => (
                  <div key={group.id}>
                    <div className="pipe-group">{group.label}</div>
                    {group.stages.map((item) => {
                      const value = `${group.id}:${item}`;
                      return (
                        <button key={value} type="button" role="option" aria-selected={stage === value} className="pipe-option" onClick={() => { setStage(value); setMenu(null); }}>
                          {stageLabel(group.id, item)}
                        </button>
                      );
                    })}
                  </div>
                ))}
                {query && !stageGroups.length ? <p className="pipe-empty">No stages match.</p> : null}
              </div>
            ) : null}
          </div>
          <div className="pipe-filter">
            <button type="button" className="pipe-button" aria-label={`Original source, ${sourceButtonLabel(sources)}`} aria-haspopup="dialog" aria-expanded={menu === "source"} disabled={!ready} onClick={() => setMenu(menu === "source" ? null : "source")}>
              <span>{sourceButtonLabel(sources)}</span>
              <Chevron />
            </button>
            {menu === "source" ? (
              <div className="pipe-menu" role="group" aria-label="Original traffic sources">
                <label>
                  <input
                    type="checkbox"
                    checked={allSources}
                    ref={(node) => { if (node) node.indeterminate = sources.length > 0 && !allSources; }}
                    onChange={() => setSources(allSources ? [] : [...dealSources])}
                  />
                  All sources
                </label>
                {dealSources.map((item) => (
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
      {ready ? <p className="mom-period">{pickedMonth ? `${monthName(pickedMonth.month)} ${pickedMonth.year}` : String(year)}</p> : null}
      {ready ? (
        <div className={allSources ? "mom-kpis one" : "mom-kpis"}>
          <PipelineStat label="Total pipeline" amount={totalNow ?? 0} before={totalThen ?? 0} versus={versus} compare={Boolean(prior)} />
          {allSources ? null : (
            <>
              <PipelineStat label={sourceStatLabel(sources)} amount={selectedNow ?? 0} before={selectedThen ?? 0} versus={versus} compare={Boolean(prior)} />
              <div className="mom-stat">
                <span className="mom-stat-label">Share of total</span>
                <span className="mom-stat-value">{share === null ? "—" : shareText(share)}</span>
              </div>
            </>
          )}
        </div>
      ) : <p className="exec-missing">{missing}</p>}
      {ready ? (
        <div className="mom-board">
          <div className="mom-legend">
            <span><i className={allSources ? "swatch front" : "swatch back"} />Total pipeline</span>
            {allSources ? null : <span><i className="swatch front" />Selected sources</span>}
          </div>
          <div className="mom-y" aria-hidden="true">
            {ticks.map((tick, index) => <span key={`${tick}-${index}`} className={ticks.length > 1 && index === 0 ? "top" : index === ticks.length - 1 ? "base" : ""} style={{ bottom: `${scale ? (tick / scale) * 100 : 0}%` }}>{compactMoney(tick)}</span>)}
          </div>
          <div className={hover ? "mom-area dim" : "mom-area"}>
            <div className="mom-plot" aria-hidden="true">
              {ticks.map((tick, index) => <span key={`${tick}-${index}`} className="mom-grid" style={{ bottom: `${scale ? (tick / scale) * 100 : 0}%` }} />)}
            </div>
            <div className="mom-cols">
              {rows.map((row, index) => (
                <div
                  key={row.key}
                  className={["mom-col", hover === row.key ? "hot" : "", picked === row.key ? "picked" : ""].filter(Boolean).join(" ")}
                  tabIndex={0}
                  role="button"
                  aria-pressed={picked === row.key}
                  aria-label={columnLabel(row, allSources)}
                  aria-describedby={`pipe-tip-${row.key}`}
                  onClick={() => chooseMonth(row.key)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      chooseMonth(row.key);
                    }
                  }}
                  onMouseEnter={() => setHover(row.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(row.key)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mom-slot">
                    {row.flag ? <span className="mom-flag">{row.flag}</span> : null}
                    <span key={`${filterKey}-back-${row.key}`} className={allSources ? `mom-fill only${row.partial ? " partial" : ""}` : `mom-fill back${row.partial ? " partial" : ""}`} style={{ height: `${barHeight(row.total, scale)}%` }} />
                    {allSources ? null : <span key={`${filterKey}-front-${row.key}`} className="mom-fill front" style={{ height: `${barHeight(row.selected, scale)}%` }} />}
                    <div className={index < 2 ? "mom-pop start" : index > rows.length * 0.72 ? "mom-pop end" : "mom-pop"} role="tooltip" id={`pipe-tip-${row.key}`} style={{ bottom: `calc(${barHeight(row.total, scale)}% + 10px)` }}>
                      <strong>{monthName(row.month)} {row.year}</strong>
                      <span>Total pipeline <b>{pipelineMoney(row.total)}</b></span>
                      {allSources ? null : <span>Selected sources <b>{pipelineMoney(row.selected)}</b> ({shareText(row.share)} of total)</span>}
                      {row.sourceLines.length ? (
                        <ul>
                          {row.sourceLines.map((item) => (
                            <li key={item.source || "none"}><i />{item.label}<b>{pipelineMoney(item.amount)}</b></li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                  <span className="mom-label">{row.month === 1 || index === 0 ? `${monthName(row.month).slice(0, 3)} '${String(row.year).slice(2)}` : monthName(row.month).slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <p className="chart-note">No HubSpot deals are on file for this client.</p>}
      {ready ? (
        <div className="mom-about">
          <button type="button" aria-expanded={about} onClick={() => setAbout((open) => !open)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 7.2v4.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="8" cy="5" r="0.75" fill="currentColor" /></svg>
            About this data
          </button>
          {about ? <p>HubSpot deal amount for deals created in the selected year and pipelines. Choosing a month shows that month. Original source is the deal’s analytics source. The stage is the deal’s current stage, not the stage it held in that month. A month the file does not cover completely is compared with the same days of the prior month. The year is compared with the same dates of the prior year when those dates are in the file.{fileCoverageLine(year) ? ` ${fileCoverageLine(year)}` : ""}</p> : null}
        </div>
      ) : null}
    </figure>
  );
}

function PipelineStat({ label, amount, before, versus, compare = true }: { label: string; amount: number; before: number; versus: string; compare?: boolean }) {
  const change = before ? ((amount - before) / before) * 100 : amount === 0 ? 0 : null;
  return (
    <div className="mom-stat">
      <span className="mom-stat-label">{label}</span>
      <span className="mom-stat-value" tabIndex={0} aria-label={pipelineMoney(amount)} title={pipelineMoney(amount)}>
        {compactMoney(amount)}
        <span className="mom-exact" role="tooltip">{pipelineMoney(amount)}</span>
      </span>
      {compare ? (
        <span className="mom-move">
          {change === null ? <span className="mom-pill flat">—</span> : <span className={change < 0 ? "mom-pill down" : change > 0 ? "mom-pill up" : "mom-pill flat"}>{`${change > 0 ? "+" : ""}${change.toFixed(1)}%`}</span>}
          {versus ? <span className="mom-vs">{versus}</span> : null}
        </span>
      ) : null}
    </div>
  );
}

function Chevron() {
  return <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const pipelineYears = [...new Set(fileMonths().map((month) => month.year))];

function defaultPipelineYear() {
  const today = new Date().getFullYear();
  if (pipelineYears.includes(today)) return today;
  return pipelineYears[pipelineYears.length - 1] ?? today;
}

function fileMonths() {
  const months: { key: string; year: number; month: number; from: string; to: string }[] = [];
  let year = Number(fileBounds.min.slice(0, 4));
  let month = Number(fileBounds.min.slice(5, 7));
  const endYear = Number(fileBounds.max.slice(0, 4));
  const endMonth = Number(fileBounds.max.slice(5, 7));
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push({
      key: `${year}-${pad(month)}`,
      year,
      month,
      from: `${year}-${pad(month)}-01`,
      to: iso(new Date(year, month, 0)),
    });
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function monthDealAmount(key: string, stage: string, sources: Set<string>, pipelines: Set<string>) {
  return roundDealAmount(pipelineDeals.filter((row) => row.created.startsWith(key) && dealMatches(row, stage, sources, pipelines)));
}

function spanDealAmount(span: { from: string; to: string }, stage: string, sources: Set<string>, pipelines: Set<string>) {
  return roundDealAmount(pipelineDeals.filter((row) => inSpan(row.created, span) && dealMatches(row, stage, sources, pipelines)));
}

function dealMatches(row: PipelineDeal, stage: string, sources: Set<string>, pipelines: Set<string>) {
  if (!pipelines.has(row.pipeline)) return false;
  if (!sources.has(row.source)) return false;
  if (!stage) return true;
  return `${row.pipeline}:${row.stage}` === stage;
}

function roundDealAmount(rows: PipelineDeal[]) {
  return Math.round(rows.reduce((sum, row) => sum + row.amount, 0) * 100) / 100;
}

function clippedYear(year: number) {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const start = from < fileBounds.min ? fileBounds.min : from;
  const end = to > fileBounds.max ? fileBounds.max : to;
  return { from: start, to: end, partial: start !== from || end !== to };
}

function priorYearWindow(current: { from: string; to: string }) {
  const from = shiftYear(current.from, -1);
  const to = shiftYear(current.to, -1);
  if (from < fileBounds.min || to > fileBounds.max) return null;
  return { from, to };
}

function shiftYear(value: string, delta: number) {
  const date = parse(value);
  const day = date.getDate();
  const moved = new Date(date.getFullYear() + delta, date.getMonth(), 1);
  const last = new Date(moved.getFullYear(), moved.getMonth() + 1, 0).getDate();
  moved.setDate(Math.min(day, last));
  return iso(moved);
}

function yearVersusLabel(prior: { from: string; to: string }) {
  const start = parse(prior.from);
  const end = parse(prior.to);
  if (prior.from.endsWith("-01-01") && prior.to.endsWith("-12-31")) return `vs ${start.getFullYear()}`;
  if (prior.from.endsWith("-01-01")) return `vs ${start.getFullYear()} through ${monthName(end.getMonth() + 1).slice(0, 3)} ${end.getDate()}`;
  return `vs ${rangeLabel(prior.from, prior.to)}`;
}

function fileCoverageLine(year: number) {
  const window = clippedYear(year);
  if (!window.partial) return "";
  const start = window.from !== `${year}-01-01` ? `starts ${longDate(window.from)}` : "";
  const end = window.to !== `${year}-12-31` ? `runs through ${longDate(window.to)}` : "";
  return `${year} ${[start, end].filter(Boolean).join(" and ")} in the file.`;
}

function clippedMonth(year: number, month: number) {
  const from = `${year}-${pad(month)}-01`;
  const to = iso(new Date(year, month, 0));
  const start = from < fileBounds.min ? fileBounds.min : from;
  const end = to > fileBounds.max ? fileBounds.max : to;
  return { from: start, to: end, partial: start !== from || end !== to };
}

function priorWindow(current: { from: string; to: string; partial: boolean }, year: number, month: number) {
  if (current.partial) return { from: shiftMonthDate(current.from, -1), to: shiftMonthDate(current.to, -1) };
  const date = new Date(year, month - 2, 1);
  return { from: iso(date), to: iso(new Date(date.getFullYear(), date.getMonth() + 1, 0)) };
}

function shiftMonthDate(value: string, delta: number) {
  const date = parse(value);
  const day = date.getDate();
  const moved = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const last = new Date(moved.getFullYear(), moved.getMonth() + 1, 0).getDate();
  moved.setDate(Math.min(day, last));
  return iso(moved);
}

function versusLabel(from: string, to: string, partial: boolean) {
  const start = parse(from);
  const end = parse(to);
  const mon = monthName(start.getMonth() + 1).slice(0, 3);
  if (!partial || (start.getDate() === 1 && end.getDate() === new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate())) return `vs ${mon}`;
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) return `vs ${mon} ${start.getDate()}–${end.getDate()}`;
  return `vs ${rangeLabel(from, to)}`;
}

function partialLabel(clipped: { from: string; to: string }, year: number, month: number) {
  const calendarTo = iso(new Date(year, month, 0));
  const end = parse(clipped.to);
  if (clipped.to !== calendarTo) return `Partial · thru ${monthName(end.getMonth() + 1).slice(0, 3)} ${end.getDate()}`;
  const start = parse(clipped.from);
  return `Partial · from ${monthName(start.getMonth() + 1).slice(0, 3)} ${start.getDate()}`;
}

function compactMoney(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const scaled = abs >= 1_000_000 ? abs / 1_000_000 : abs >= 1_000 ? abs / 1_000 : abs;
  const suffix = abs >= 1_000_000 ? "M" : abs >= 1_000 ? "K" : "";
  if (!suffix) return `${sign}$${Math.round(scaled).toLocaleString("en-US")}`;
  const digits = Math.round(scaled * 10) % 10 === 0 ? 0 : 1;
  return `${sign}$${scaled.toFixed(digits)}${suffix}`;
}

function niceTop(value: number) {
  if (value <= 0) return 0;
  const rough = value / 3;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow * 3;
}

function axisTicks(scale: number) {
  if (scale <= 0) return [0];
  return [3, 2, 1, 0].map((step) => Math.round((scale * step) / 3));
}

function barHeight(amount: number, scale: number) {
  if (!scale || amount <= 0) return 0;
  return (amount / scale) * 100;
}

function shareText(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)}%`;
}

function stageButtonLabel(value: string) {
  if (!value) return "All stages";
  const index = value.indexOf(":");
  return stageLabel(value.slice(0, index), value.slice(index + 1));
}

const shortSources: Record<string, string> = {
  PAID_SEARCH: "Paid Search",
  ORGANIC_SEARCH: "Organic",
  DIRECT_TRAFFIC: "Direct",
  AI_REFERRALS: "AI",
  REFERRALS: "Referrals",
  OFFLINE: "Offline",
  "": "No source",
};

function shortSource(source: string) {
  return shortSources[source] ?? sourceLabel(source);
}

function orderedSources(sources: string[]) {
  return [...sources].sort((left, right) => sourceOrder.indexOf(left) - sourceOrder.indexOf(right));
}

function pipelineFilterLabel(selected: string[]) {
  if (selected.length === pipelineIds.length) return "All pipelines";
  if (selected.length === 0) return "No pipelines";
  if (selected.length === 1) return pipelineChoices.find((item) => item.id === selected[0])?.label ?? "Pipeline";
  return `${selected.length} pipelines`;
}

function sourceButtonLabel(sources: string[]) {
  if (sources.length === dealSources.length) return "All sources";
  if (sources.length === 0) return "No sources";
  if (sources.length === 1) return sourceLabel(sources[0]);
  return `${sources.length} sources`;
}

function sourceStatLabel(sources: string[]) {
  const ordered = orderedSources(sources);
  if (ordered.length === 0) return "No sources";
  if (ordered.length === 1) return shortSource(ordered[0]);
  if (ordered.length === 2) return ordered.map(shortSource).join(" + ");
  return `${ordered.length} sources`;
}

function sourceBreakdown(key: string, stage: string, sources: string[], pipelines: Set<string>) {
  return orderedSources(sources)
    .map((source) => ({ source, label: sourceLabel(source), amount: monthDealAmount(key, stage, new Set([source]), pipelines) }))
    .sort((left, right) => right.amount - left.amount || sourceOrder.indexOf(left.source) - sourceOrder.indexOf(right.source));
}

function columnLabel(row: { month: number; year: number; total: number; selected: number; share: number; flag: string; sourceLines: { label: string; amount: number }[] }, allSources: boolean) {
  const when = `${monthName(row.month)} ${row.year}${row.flag ? `, ${row.flag}` : ""}`;
  const sources = row.sourceLines.map((item) => `${item.label} ${pipelineMoney(item.amount)}`).join(", ");
  const total = allSources
    ? `${when}. Total pipeline ${pipelineMoney(row.total)}.`
    : `${when}. Total pipeline ${pipelineMoney(row.total)}. Selected sources ${pipelineMoney(row.selected)}, ${shareText(row.share)} of total.`;
  return sources ? `${total} Sources: ${sources}.` : total;
}

function Figure({ name, value, window, note, compare, goal, filter }: { name: string; value: string; window: string; note?: string; compare?: { text: string; down?: boolean }; goal?: boolean; filter?: ReactNode }) {
  const empty = value === missing;
  return (
    <article className="kpi exec-kpi">
      <h3>{name}</h3>
      {filter}
      <p className={empty ? "exec-missing" : "exec-value"}>{value}</p>
      {note ? <p className="exec-meta">{note}</p> : null}
      {compare ? <p className={compare.down === undefined ? "exec-meta" : `exec-prior ${compare.down ? "down" : "up"}`}>{compare.text}</p> : null}
      {goal ? <p className="exec-meta">No goal is on file.</p> : null}
      <p className="exec-meta">{window}</p>
    </article>
  );
}

function StageSelect({ label, value, stages, onChange }: { label: string; value: string; stages: string[]; onChange: (stage: string) => void }) {
  return (
    <select aria-label={label} value={stages.includes(value) ? value : ""} disabled={!stages.length} onChange={(event) => onChange(event.target.value)}>
      <option value="">{stages.length ? "Choose a stage" : "No lifecycle stages are on file"}</option>
      {stages.map((stage) => (
        <option key={stage} value={stage}>{stage}</option>
      ))}
    </select>
  );
}

function entered(days: LifecycleDay[], stage: string, span: Span) {
  return days.reduce((sum, row) => sum + (row.stage === stage && row.day >= span.from && row.day <= span.to ? row.contacts : 0), 0);
}

function countMove(current: number, previous: number, span: Span) {
  if (coverage(span) === "none") return { text: `${span.label} is not in the file.` };
  if (!previous) return { text: `None in ${span.label}.` };
  const pct = ((current - previous) / previous) * 100;
  const text = `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs ${span.label}`;
  return { text, down: pct < 0 ? true : pct > 0 ? false : undefined };
}

function move(current: number, previous: number, span: Span) {
  if (coverage(span) === "none") return { text: `${span.label} is not in the file.` };
  if (!previous) return { text: `No amount in ${span.label}.` };
  const pct = ((current - previous) / previous) * 100;
  const text = `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs ${span.label}`;
  return { text, down: pct < 0 ? true : pct > 0 ? false : undefined };
}

function coverage(span: Span): "full" | "partial" | "none" {
  if (span.to < fileBounds.min || span.from > fileBounds.max) return "none";
  if (span.from < fileBounds.min || span.to > fileBounds.max) return "partial";
  return "full";
}

function coverageNote(span: Span) {
  if (coverage(span) !== "partial") return "";
  const start = span.from < fileBounds.min ? `starts ${longDate(fileBounds.min)}` : "";
  const end = span.to > fileBounds.max ? `runs through ${longDate(fileBounds.max)}` : "";
  const detail = [start, end].filter(Boolean).join(" and ");
  return `${span.label} ${detail} in the file.`;
}

function inSpan(date: string, span: { from: string; to: string }) {
  return Boolean(date) && date >= span.from && date <= span.to;
}

function previousSpan(span: Span, grain: Exclude<Grain, "custom">): Span {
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
    spans.push({ id: cursor, label: rangeLabel(cursor, to), from: cursor, to });
    cursor = addDays(cursor, 7);
  }
  return spans;
}

function biweeks() {
  const spans: Span[] = [];
  let cursor = mondayOnOrBefore(fileBounds.min);
  while (cursor <= fileBounds.max) {
    const to = addDays(cursor, 13);
    spans.push({ id: cursor, label: rangeLabel(cursor, to), from: cursor, to });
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
    spans.push(monthSpan(year, month));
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
      if (span.to >= fileBounds.min && span.from <= fileBounds.max) spans.push(span);
    }
  }
  return spans;
}

function years() {
  const spans: Span[] = [];
  for (let year = Number(fileBounds.min.slice(0, 4)); year <= Number(fileBounds.max.slice(0, 4)); year += 1) {
    const span = yearSpan(year);
    if (span.to >= fileBounds.min && span.from <= fileBounds.max) spans.push(span);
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

function addDays(value: string, days: number) {
  const date = parse(value);
  date.setDate(date.getDate() + days);
  return iso(date);
}

function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function iso(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function rangeLabel(from: string, to: string) {
  const start = parse(from);
  const end = parse(to);
  const left = `${monthName(start.getMonth() + 1).slice(0, 3)} ${start.getDate()}`;
  const right = `${monthName(end.getMonth() + 1).slice(0, 3)} ${end.getDate()}`;
  if (start.getFullYear() === end.getFullYear()) return `${left}–${right}, ${start.getFullYear()}`;
  return `${left}, ${start.getFullYear()}–${right}, ${end.getFullYear()}`;
}

function longDate(value: string) {
  const date = parse(value);
  return `${monthName(date.getMonth() + 1)} ${date.getDate()}, ${date.getFullYear()}`;
}

function clampDate(value: string, min: string, max: string) {
  if (!value) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
