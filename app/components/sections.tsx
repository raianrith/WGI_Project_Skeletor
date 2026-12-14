"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useAudience } from "@/lib/audience";
import { centsChange, change, countChange, divide, formatCents, formatPercent, organicNewContacts, percentChange, slice, windowMeta } from "@/lib/history";
import { formatPoint, organicMetrics, organicSeries, seriesHeadline, weekInScope, weekLabel, type OrganicMetric } from "@/lib/organic-history";
import { pipelineCount, pipelineMoney, pipelineView, tally } from "@/lib/pipeline";
import { novemberFunnels, type FunnelCampaign } from "@/lib/paid-funnel";
import { pageRows } from "@/lib/organic-pages";
import { queryRows, type QueryRow } from "@/lib/organic-queries";
import { usePeriod } from "@/lib/period";
import { color } from "@/styles/tokens";
import {
  deliveredProjects,
  openProjects,
  productiveHours,
  productiveMoney,
  productivePulled,
  type ProductiveProject,
} from "@/lib/productive";
import { SourceLogo, SourceMark } from "./source-logo";
import {
  monthName,
  paidBounds,
  paidCampaignRows,
  paidChart,
  paidCustomDefault,
  paidMoney,
  paidMonths,
  paidPlatforms,
  paidView,
  paidYears,
  platformColor,
  platformLabel,
  type CompareMode,
  type PaidChoice,
  type PaidPeriod,
  type PaidPlatformId,
} from "@/lib/paid";
import {
  money,
  posts,
  sourcesFor,
  clients,
  type ClientId,
} from "@/lib/sample";
import { ClientSplit, standInSentence } from "./client-split";
import { ExecutiveOverview } from "./executive-overview";
import { PipelineBoard } from "./pipeline-view";

function count(value: number) {
  return value.toLocaleString("en-US");
}

function scopeLabel(year: PaidPeriod, month: PaidPeriod) {
  if (month === "all" && year === "all") return "All Months";
  if (month === "all") return `All Months In ${year}`;
  if (year === "all") return monthName(month);
  return `${monthName(month)} ${year}`;
}

function versus(current: number, previous: number, label: string, lowerIsBetter = false) {
  if (!previous) return null;
  const pct = ((current - previous) / previous) * 100;
  if (pct === 0) return null;
  return {
    text: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs ${label}`,
    down: lowerIsBetter ? pct > 0 : pct < 0,
  };
}

function SourceBadge({ name }: { name: string }) {
  return (
    <span className="kpi-from">
      <SourceLogo name={name} />
      <span className="sr">{name}</span>
    </span>
  );
}

function StoryKpis({ items, even }: { even?: boolean; items: { name: string; value: string; move?: string | null; down?: boolean; icon?: string; source?: string; about?: string }[] }) {
  return (
    <section className="kpis" aria-label="Summary">
      {items.map((item, index) => (
        <article className="kpi" key={item.name}>
          <div className="kpi-top">
            <p className="kpi-name">{item.name}</p>
            <span className="kpi-tools">
              {item.about ? <InfoTip label={item.name} text={item.about} align={index % 4 >= 2 ? "end" : "start"} /> : null}
              {item.source ? <SourceBadge name={item.source} /> : <KpiIcon name={item.icon ?? item.name} />}
            </span>
          </div>
          <p className="kpi-value">{item.value}</p>
          {item.move ? <p className={item.down ? "kpi-move down" : "kpi-move"}>{item.move}</p> : even ? <p className="kpi-move reserve" aria-hidden="true" /> : null}
        </article>
      ))}
    </section>
  );
}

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

function Mix({
  title,
  note,
  rows,
  format,
}: {
  title: string;
  note?: string;
  rows: { label: string; value: number; hint?: string; hold?: boolean; logo?: boolean }[];
  format: (value: number) => string;
}) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      {note ? <p className="chart-note">{note}</p> : null}
      <ul className="mix">
        {rows.map((row) => (
          <li key={row.label} className={row.hold ? "held" : undefined}>
            <span>
              <span className="source-name">
                {row.logo ? <SourceLogo name={row.label} /> : null}
                {row.label}
              </span>
              {row.hint ? <span className="field">{row.hint}</span> : null}
            </span>
            <span className="mix-track" aria-hidden="true">
              <span style={{ width: `${row.value > 0 ? (row.value / max) * 100 : 0}%` }} />
            </span>
            <strong>{row.value > 0 ? format(row.value) : "—"}</strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function HoursCompare({ title, projects, completed }: { title: string; projects: ProductiveProject[]; completed?: boolean }) {
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <div className="table-scroll">
      <table className="plain hours-table">
        <thead>
          <tr>
            <th>Project</th>
            {completed ? <th className="num">Completed</th> : null}
            <th className="num">Budget Hours</th>
            <th className="num">Actual Hours</th>
            <th className="compare"><span className="sr">Actual Against Budget</span></th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => {
            const over = project.budgetedMinutes > 0 && project.workedMinutes > project.budgetedMinutes;
            const width = project.budgetedMinutes ? Math.min(project.workedMinutes / project.budgetedMinutes, 1) * 100 : 0;
            return (
              <tr key={project.name}>
                <td>{project.name}</td>
                {completed ? <td className="num">{project.completed ?? "—"}</td> : null}
                <td className="num">{project.budgetedMinutes ? productiveHours(project.budgetedMinutes) : "—"}</td>
                <td className="num">{productiveHours(project.workedMinutes)}</td>
                <td className="compare">
                  {project.budgetedMinutes ? (
                    <span className="meter-track" aria-hidden="true">
                      <span className={over ? "meter-fill over" : "meter-fill"} style={{ width: `${width}%` }} />
                    </span>
                  ) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <p className="rank-key meter-key">
        <span><i className="logged" />Actual</span>
        <span><i className="budget" />Budget</span>
      </p>
    </figure>
  );
}

export function ProjectManagement() {
  const { client, scope, allowed } = useAudience();
  const viewingAll = scope === "all";
  const open = openProjects();
  const delivered = deliveredProjects();
  const hours = open.reduce((sum, project) => sum + project.workedMinutes, 0);
  const fixed = open.reduce((sum, project) => sum + project.budgetCents, 0);
  const pending = open.reduce((sum, project) => sum + project.pendingCents, 0);

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no projects here.</p>;
  }

  const detail = viewingAll ? " · Precision Quincy" : "";

  return (
    <>
      <div className="score">
        <StoryKpis
          items={[
            { name: "Open Projects", value: String(open.length), icon: "Projects", about: viewingAll ? "Projects named for Precision Quincy that are not archived in Productive. Stand-in clients have no project file, so they are not in this total." : "Projects named for Precision Quincy that are not archived in Productive." },
            { name: "Hours Logged", value: productiveHours(hours), icon: "Hours", about: "Time entered on the open projects. Productive stores time in minutes." },
            { name: "Fixed Budget", value: productiveMoney(fixed), icon: "Cost", about: "The working budget on open projects that have a cap. Time and materials has no cap, so it is not in this number." },
            { name: "Still To Invoice", value: productiveMoney(pending), icon: "Invoice", about: "The part of the open budgets that Productive has not marked invoiced." },
          ]}
        />
      </div>
      {viewingAll ? (
        <ClientSplit
          title="By Client"
          note={`The cards above are this total. Productive snapshot from ${productivePulled}. ${standInSentence(allowed)}`}
          heads={["Open Projects", "Hours Logged", "Fixed Budget", "Still To Invoice"]}
          rows={allowed.map((id) => {
            const record = clients[id];
            if (record.standIn || id !== "pq") {
              return { id, name: record.name, standIn: record.standIn, values: ["—", "—", "—", "—"] };
            }
            return {
              id,
              name: record.name,
              standIn: false,
              values: [String(open.length), productiveHours(hours), productiveMoney(fixed), productiveMoney(pending)],
            };
          })}
        />
      ) : null}
      <HoursCompare title={`Open Projects${detail}`} projects={open} />
      <HoursCompare title={`Recently Completed${detail}`} projects={delivered} completed />
    </>
  );
}

function AllClients({ allowed, onOpen }: { allowed: ClientId[]; onOpen: (id: ClientId) => void }) {
  const rows = allowed.map((id) => {
    const record = clients[id];
    if (record.standIn) return { id, name: record.name, standIn: true, projects: null, cost: null, deals: null, open: null };
    const years = paidYears(id);
    const year = years[years.length - 1];
    const months = year ? paidMonths(id, year, "all") : [];
    const month = months[months.length - 1];
    const paid = year && month ? paidView(id, year, month, "all") : null;
    const created = tally(pipelineView(2026, 11, "all", "month").created);
    return {
      id,
      name: record.name,
      standIn: false,
      projects: openProjects().length,
      cost: paid ? paid.current.cost : null,
      deals: created.count,
      open: created.open,
    };
  });
  const real = rows.filter((row) => !row.standIn).map((row) => row.name);
  const standIns = rows.filter((row) => row.standIn).map((row) => row.name);
  const show = (value: number | null) => (value === null ? "—" : count(value));

  return (
    <>
      <div className="client-directory-bar">
        <Link className="setup-save" href="/clients?add=1">Add a client</Link>
      </div>
      <p className="lede">
        {real.length ? `${real.join(" and ")} ${real.length === 1 ? "has" : "have"} warehouse rows.` : "None of these clients have warehouse rows."}
        {standIns.length ? ` ${standIns.join(" and ")} ${standIns.length === 1 ? "is a stand-in" : "are stand-ins"}, so those cells are empty.` : ""}
      </p>
      <figure className="chart pipeline-table">
        <figcaption>Clients</figcaption>
        <p className="chart-note">
          Open projects are the Productive snapshot from {productivePulled}. Paid cost is Google Ads for December 1–7. Deals created and still open are HubSpot deals created in November. Still open means those November deals are not closed in the December 7 file. The columns are not added together.
        </p>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                <th>Client</th>
                <th className="num">Open Projects</th>
                <th className="num">Paid Cost</th>
                <th className="num">Deals Created</th>
                <th className="num">Still Open</th>
                <th><span className="sr">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}{row.standIn ? " · Stand-in" : ""}</td>
                  <td className="num">{show(row.projects)}</td>
                  <td className="num">{row.cost === null ? "—" : paidMoney(row.cost)}</td>
                  <td className="num">{show(row.deals)}</td>
                  <td className="num">{show(row.open)}</td>
                  <td><button type="button" className="row-open" onClick={() => onOpen(row.id)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}

export function Overview() {
  const { scope, allowed, setScope } = useAudience();
  if (scope === "all") return <AllClients allowed={allowed} onOpen={setScope} />;
  return <ExecutiveOverview />;
}

function KpiIcon({ name, compact }: { name: string; compact?: boolean }) {
  const tone =
    name === "Cost" || name === "Average CPC" || name === "Cost / conversion" || name === "Deal value"
      ? "teal"
      : name === "Clicks" || name === "CTR" || name === "Search clicks" || name === "Sessions" || name === "Active users" || name === "Followers" || name === "Follower gain" || name === "New contacts" || name === "Organic traffic" || name === "Hours"
        ? "blue"
        : name === "Impressions" || name === "Page impressions" || name === "Open deals" || name === "Quiet deals" || name === "Avg. position" || name === "Organic keywords" || name === "Projects"
          ? "violet"
          : "green";
  return (
    <span className={`kpi-chip ${tone}${compact ? " compact" : ""}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <MetricGlyph name={name} />
      </svg>
    </span>
  );
}

function MetricGlyph({ name }: { name: string }) {
  if (name === "Sessions" || name === "Active users" || name === "Followers" || name === "Follower gain" || name === "New contacts") {
    return <path d="M12 12a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM6.2 19.2c.5-2.6 2.8-4.2 5.8-4.2s5.3 1.6 5.8 4.2" />;
  }
  if (name === "Search clicks") return <path d="M8 11 5 8v8l3-3h7l-7-7z" />;
  if (name === "Organic traffic") return <path d="M4 16.5 9 11l3.5 3L20 7M4 19h16" />;
  if (name === "Organic keywords") return <path d="M9 5v14M15 5v14M5 9h14M5 15h14" />;
  if (name === "Positions improved") return <path d="M5 16l4.5-4.5 3 3L19 7M14 7h5v5" />;
  if (name === "Avg. position") return <path d="M7 6h10M7 12h10M7 18h6" />;
  if (name === "Open deals" || name === "Quiet deals") return <path d="M4 5h16l-6 7v6l-4 2V12L4 5z" />;
  if (name === "Projects") return <path d="M5 6h5v12H5zM12 6h7v5h-7zM12 13h7v5h-7z" />;
  if (name === "Hours") {
    return (
      <>
        <circle cx="12" cy="12" r="7" />
        <path d="M12 8.5V12l2.5 1.5" />
      </>
    );
  }
  if (name === "Invoice") return <path d="M7 4.5h10v15l-2.5-1.5L12 19l-2.5-1.5L7 19.5zM9 8h6M9 11.5h6" />;
  if (name === "Page impressions") return <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />;
  if (name === "Engagement") return <path d="M12 18.5s-6.2-3.8-6.2-7.4A3.2 3.2 0 0 1 12 8.2a3.2 3.2 0 0 1 6.2 2.9c0 3.6-6.2 7.4-6.2 7.4z" />;
  if (name === "Deal value") return <path d="M12 4v16M16 7.5c0-1.5-1.6-2.5-4-2.5s-4 1-4 2.5 1.6 2.5 4 2.5 4 1 4 2.5-1.6 2.5-4 2.5-4-1-4-2.5" />;
  if (name === "CTR") {
    return (
      <>
        <path d="M7 17 17 7" />
        <circle cx="8.2" cy="8.2" r="1.7" />
        <circle cx="15.8" cy="15.8" r="1.7" />
      </>
    );
  }
  if (name === "Average CPC") {
    return (
      <>
        <path d="M4 12 9.5 6.5h8v8L12 20.5 4 12z" />
        <circle cx="15" cy="9.5" r="1.1" fill="currentColor" stroke="none" />
      </>
    );
  }
  if (name === "Conversion rate") return <path d="M4 16.5 9 11l3.5 3L19 7.5M14 7.5h5v5" />;
  if (name === "Cost / conversion") return <path d="M12 4.5v15M15.5 8c0-1.4-1.4-2.3-3.5-2.3S8.5 6.6 8.5 8s1.4 2.2 3.5 2.2 3.5.9 3.5 2.3-1.4 2.3-3.5 2.3-3.5-.9-3.5-2.3" />;
  const d =
    name === "Cost"
      ? "M12 4v16M16 7.5c0-1.5-1.6-2.5-4-2.5s-4 1-4 2.5 1.6 2.5 4 2.5 4 1 4 2.5-1.6 2.5-4 2.5-4-1-4-2.5"
      : name === "Clicks"
        ? "M8 11 5 8v8l3-3h7l-7-7z"
        : name === "Impressions"
          ? "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"
          : "M5 13l4 4L19 7";
  return <path d={d} />;
}

function unionNumbers(groups: number[][]) {
  return [...new Set(groups.flat())].sort((a, b) => a - b);
}

function mergeViews(views: ReturnType<typeof paidView>[]): ReturnType<typeof paidView> {
  const current = views.reduce(
    (sum, view) => ({
      cost: sum.cost + view.current.cost,
      clicks: sum.clicks + view.current.clicks,
      impressions: sum.impressions + view.current.impressions,
      conversions: sum.conversions + view.current.conversions,
    }),
    { cost: 0, clicks: 0, impressions: 0, conversions: 0 },
  );
  const hasPrevious = views.some((view) => view.previous);
  const previous = hasPrevious
    ? views.reduce(
        (sum, view) => ({
          cost: sum.cost + (view.previous?.cost ?? 0),
          clicks: sum.clicks + (view.previous?.clicks ?? 0),
          impressions: sum.impressions + (view.previous?.impressions ?? 0),
          conversions: sum.conversions + (view.previous?.conversions ?? 0),
        }),
        { cost: 0, clicks: 0, impressions: 0, conversions: 0 },
      )
    : null;
  const order: PaidPlatformId[] = ["google", "linkedin", "microsoft"];
  const platforms = new Map<PaidPlatformId, ReturnType<typeof paidView>["platforms"][number]>();
  for (const view of views) {
    for (const item of view.platforms) {
      const existing = platforms.get(item.id);
      if (!existing) {
        platforms.set(item.id, { ...item });
        continue;
      }
      existing.cost += item.cost;
      existing.hold = existing.hold || item.hold;
      if (item.previous != null) existing.previous = (existing.previous ?? 0) + item.previous;
    }
  }
  const notes = [...new Set(views.flatMap((view) => view.notes))];
  const labels = [...new Set(views.map((view) => view.compareLabel).filter(Boolean))];
  return {
    current,
    previous,
    platforms: order.flatMap((id) => {
      const row = platforms.get(id);
      return row ? [row] : [];
    }),
    notes,
    compareLabel: labels.length === 1 ? labels[0] : "",
    compareNote: views.map((view) => view.compareNote).find(Boolean) ?? "",
  };
}

function mergeCharts(charts: ReturnType<typeof paidChart>[]): ReturnType<typeof paidChart> {
  const labels: string[] = [];
  for (const chart of charts) {
    for (const label of chart.labels) {
      if (!labels.includes(label)) labels.push(label);
    }
  }
  const series = new Map<string, { name: string; color: string; values: number[] }>();
  for (const chart of charts) {
    for (const item of chart.series) {
      const current = series.get(item.name) ?? { name: item.name, color: item.color, values: labels.map(() => 0) };
      item.values.forEach((value, index) => {
        const at = labels.indexOf(chart.labels[index] ?? "");
        if (at >= 0) current.values[at] += value;
      });
      series.set(item.name, current);
    }
  }
  return {
    labels,
    series: [...series.values()],
    weekNote: charts.map((chart) => chart.weekNote).find(Boolean) ?? "",
    coverage: [...new Set(charts.map((chart) => chart.coverage).filter(Boolean))].join(" "),
  };
}

function paidRows(view: ReturnType<typeof paidView>) {
  const now = view.current;
  const then = view.previous;
  const line = (name: string, current: string, previous: string, delta: string) => ({
    name,
    current,
    previous: then ? previous : "—",
    delta: then ? delta : "—",
  });
  const ctr = divide(now.clicks, now.impressions);
  const cpc = divide(now.cost, now.clicks);
  const conversionRate = divide(now.conversions, now.clicks);
  const costPerConversion = divide(now.cost, now.conversions);
  const ctrPrev = then ? divide(then.clicks, then.impressions) : null;
  const cpcPrev = then ? divide(then.cost, then.clicks) : null;
  const conversionRatePrev = then ? divide(then.conversions, then.clicks) : null;
  const costPerConversionPrev = then ? divide(then.cost, then.conversions) : null;
  return [
    line("Cost", paidMoney(now.cost), then ? paidMoney(then.cost) : "—", then ? change(now.cost, then.cost) : "—"),
    line("Clicks", count(now.clicks), then ? count(then.clicks) : "—", then ? countChange(now.clicks, then.clicks) : "—"),
    line("Impressions", count(now.impressions), then ? count(then.impressions) : "—", then ? countChange(now.impressions, then.impressions) : "—"),
    line("Conversions", count(now.conversions), then ? count(then.conversions) : "—", then ? countChange(now.conversions, then.conversions) : "—"),
    line("CTR", formatPercent(ctr), formatPercent(ctrPrev), percentChange(ctr, ctrPrev)),
    line("Average CPC", formatCents(cpc), formatCents(cpcPrev), centsChange(cpc, cpcPrev)),
    line("Conversion rate", formatPercent(conversionRate), formatPercent(conversionRatePrev), percentChange(conversionRate, conversionRatePrev)),
    line("Cost / conversion", formatCents(costPerConversion), formatCents(costPerConversionPrev), centsChange(costPerConversion, costPerConversionPrev)),
  ];
}

export function Paid() {
  const { client, clientId, scope, allowed } = useAudience();
  const viewingAll = scope === "all";
  const listed = viewingAll ? allowed.filter((id) => !clients[id].standIn) : [clientId];
  const dataIds = listed.length ? listed : [clientId];
  const [year, setYear] = useState<PaidPeriod | null>(null);
  const [month, setMonth] = useState<PaidPeriod | null>(null);
  const [platform, setPlatform] = useState<PaidChoice | null>(null);
  const [compare, setCompare] = useState<CompareMode>("month");
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: "spend" | "quotes"; dir: "desc" | "asc" }>({
    key: "spend",
    dir: "desc",
  });
  const years = unionNumbers(dataIds.map((id) => paidYears(id)));
  const yearValue: PaidPeriod = year === "all" || (typeof year === "number" && years.includes(year)) ? year : years[years.length - 1];
  const monthsFor = (nextYear: PaidPeriod, nextPlatform: PaidChoice) =>
    unionNumbers(dataIds.map((id) => paidMonths(id, nextYear, nextPlatform)));
  const platformsFor = (nextYear: PaidPeriod, nextMonth: PaidPeriod) => {
    const order: PaidPlatformId[] = ["google", "linkedin", "microsoft"];
    const present = new Set(dataIds.flatMap((id) => paidPlatforms(id, nextYear, nextMonth)));
    return order.filter((id) => present.has(id));
  };
  const months = monthsFor(yearValue, platform ?? "all");
  const monthValue: PaidPeriod = month === "all" || (typeof month === "number" && months.includes(month)) ? month : months[months.length - 1];
  const platformIds = platformsFor(yearValue, monthValue);
  const platformValue: PaidChoice = platform && platform !== "all" && platformIds.includes(platform) ? platform : "all";
  const boundList = dataIds.map((id) => paidBounds(id)).filter((item) => item.min);
  const bounds = boundList.length
    ? {
        min: boundList.reduce((min, item) => (item.min < min ? item.min : min), boundList[0].min),
        max: boundList.reduce((max, item) => (item.max > max ? item.max : max), boundList[0].max),
      }
    : paidBounds(clientId);
  const fromValue = clampDate(from ?? bounds.min, bounds.min, bounds.max);
  const toValue = clampDate(to ?? bounds.max, bounds.min, bounds.max);
  const compareQuery = { mode: compare, from: fromValue, to: toValue };
  const view = mergeViews(dataIds.map((id) => paidView(id, yearValue, monthValue, platformValue, compareQuery)));
  const chart = mergeCharts(dataIds.map((id) => paidChart(id, yearValue, monthValue, platformValue)));
  const dataKey = dataIds.join(",");
  const rows = useMemo(() => {
    const filtered = dataIds.flatMap((id) => paidCampaignRows(id, yearValue, monthValue, platformValue));
    return [...filtered].sort((a, b) => {
      const delta = a[sort.key] - b[sort.key];
      return sort.dir === "asc" ? delta : -delta;
    });
  }, [dataKey, yearValue, monthValue, platformValue, sort]);
  const versus = view.compareLabel;
  const periodLabel = scopeLabel(yearValue, monthValue);
  const caption = view.compareLabel ? `${periodLabel} against ${view.compareLabel}` : periodLabel;
  const metrics = [
    ["Cost", view.current.cost, view.previous?.cost ?? null, paidMoney],
    ["Clicks", view.current.clicks, view.previous?.clicks ?? null, count],
    ["Impressions", view.current.impressions, view.previous?.impressions ?? null, count],
    ["Conversions", view.current.conversions, view.previous?.conversions ?? null, count],
  ] as const;
  const chooseYear = (next: PaidPeriod) => {
    setYear(next);
    if (monthValue !== "all" && !monthsFor(next, platformValue).includes(monthValue as number)) setMonth("all");
  };
  const chooseMonth = (next: PaidPeriod) => {
    setMonth(next);
    if (platformValue !== "all" && !platformsFor(yearValue, next).includes(platformValue)) setPlatform("all");
  };
  const choosePlatform = (next: PaidChoice) => {
    setPlatform(next);
    if (monthValue !== "all" && !monthsFor(yearValue, next).includes(monthValue as number)) setMonth("all");
  };
  const chooseCompare = (next: CompareMode) => {
    setCompare(next);
    if (next === "custom" && (from === null || to === null)) {
      const preset = paidCustomDefault(dataIds[0], yearValue, monthValue, platformValue);
      setFrom(preset.from);
      setTo(preset.to);
    }
  };

  const chartNote = [...view.notes, chart.weekNote, chart.coverage].filter(Boolean).join(" ");
  const filterNote = [
    "LinkedIn Ads has an account and no analytics rows, so it is not listed.",
    view.compareNote,
  ].filter(Boolean).join(" ");

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }

  return (
    <>
      <div className="paid-filters" role="group" aria-label="Paid Media Filters">
        <label>
          Year
          <select value={yearValue} onChange={(event) => chooseYear(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Years</option>
            {years.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Month
          <select value={monthValue} onChange={(event) => chooseMonth(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Months</option>
            {months.map((item) => (
              <option key={item} value={item}>{monthName(item)}</option>
            ))}
          </select>
        </label>
        <label>
          Platform
          <select value={platformValue} onChange={(event) => choosePlatform(event.target.value as PaidChoice)}>
            <option value="all">All Platforms</option>
            {platformIds.map((item) => (
              <option key={item} value={item}>{platformLabel[item]}</option>
            ))}
          </select>
        </label>
        <label>
          Compare To
          <select value={compare} onChange={(event) => chooseCompare(event.target.value as CompareMode)}>
            <option value="month">Last Month</option>
            <option value="quarter">Last 3 Months</option>
            <option value="half">Last 6 Months</option>
            <option value="year">Last Year</option>
            <option value="same">Same Period Last Year</option>
            <option value="custom">Custom Dates</option>
          </select>
        </label>
        {compare === "custom" ? (
          <div className="paid-dates">
            <label>
              From
              <input
                type="date"
                min={bounds.min}
                max={toValue || bounds.max}
                value={fromValue}
                onChange={(event) => setFrom(clampDate(event.target.value, bounds.min, toValue || bounds.max))}
              />
            </label>
            <label>
              To
              <input
                type="date"
                min={fromValue || bounds.min}
                max={bounds.max}
                value={toValue}
                onChange={(event) => setTo(clampDate(event.target.value, fromValue || bounds.min, bounds.max))}
              />
            </label>
          </div>
        ) : null}
      </div>
      <p className="lede">{filterNote}</p>
      <div className="board">
      <section className="kpis" aria-label="Paid Media Totals">
        {metrics.map(([name, current, previous, format]) => {
          const pct = previous === null || previous === 0 ? "" : `${current - previous > 0 ? "+" : ""}${(((current - previous) / previous) * 100).toFixed(1)}%`;
          return (
            <article className="kpi" key={name}>
              <div className="kpi-top">
                <p className="kpi-name">{name}</p>
                <KpiIcon name={name} />
              </div>
              <p className="kpi-value">{format(current)}</p>
              {pct ? (
                <p className={pct.startsWith("-") ? "kpi-move down" : "kpi-move"}>
                  {pct} vs {versus}
                </p>
              ) : null}
            </article>
          );
        })}
      </section>
      <div className="stage">
        <SpendChart
          labels={chart.labels}
          series={chart.series}
          total={view.current.cost}
          previous={view.previous?.cost ?? null}
          versus={versus}
          note={chartNote}
        />
        <section className="panel" aria-label="By Platform">
          <h2>By Platform</h2>
          <ul className="platform-list">
            {view.platforms.map((item) => (
              <li key={item.label} className={item.hold ? "held" : undefined}>
                <span className="source-name">
                  <SourceLogo name={item.label} />
                  {item.label}
                </span>
                <span className="platform-num">
                  <strong>{paidMoney(item.cost)}</strong>
                  <span>vs {item.previous === null ? "—" : paidMoney(item.previous)}</span>
                </span>
              </li>
            ))}
          </ul>
          {view.notes.length ? <p className="lede">{view.notes.join(" ")}</p> : null}
        </section>
      </div>
      </div>
      {viewingAll ? (
        <ClientSplit
          title="By Client"
          note={`The cards above follow the Year, Month, and Platform filters. ${standInSentence(allowed)}`}
          heads={["Cost", "Clicks", "Impressions", "Conversions"]}
          rows={allowed.map((id) => {
            const record = clients[id];
            if (record.standIn) return { id, name: record.name, standIn: true, values: ["—", "—", "—", "—"] };
            const paid = paidView(id, yearValue, monthValue, platformValue, compareQuery);
            return {
              id,
              name: record.name,
              standIn: false,
              values: [paidMoney(paid.current.cost), count(paid.current.clicks), count(paid.current.impressions), count(paid.current.conversions)],
            };
          })}
        />
      ) : null}
      {dataIds.includes("pq") && monthValue === 11 ? <ContactFunnels platform={platformValue} /> : null}
      {client.standIn ? <StandIn /> : null}
      <PaidComparison
        caption={caption}
        columns={[
          ...view.platforms.map((item) => ({
            name: item.label,
            rows: paidRows(mergeViews(dataIds.map((id) => paidView(id, yearValue, monthValue, item.id, compareQuery)))),
          })),
          ...(view.platforms.length > 1
            ? [{ name: "Total", rows: paidRows(view) }]
            : []),
        ]}
      />
      <h2>Campaigns</h2>
      <p className="lede">
        {rows.length
          ? viewingAll
            ? "Each bar is that campaign’s share of its platform’s cost. Stand-in sample campaigns are not in this list."
            : clientId === "pq"
              ? "Each bar is that campaign’s share of its platform’s cost in the file."
              : `${client.name} is a stand-in. Each bar is that campaign’s share of its platform’s cost in the sample November set.`
          : `No campaign rows for ${periodLabel}.`}
      </p>
      <CampaignSets rows={rows} clientId={dataIds.length === 1 ? dataIds[0] : clientId} month={monthValue} sort={sort} setSort={setSort} />
    </>
  );
}

function ContactFunnels({ platform }: { platform: PaidChoice }) {
  const platforms = novemberFunnels.filter((item) => platform === "all" || item.id === platform);
  return (
    <section className="funnel-block" aria-label="November Ads To Deals">
      <h2>November Ads To Deals</h2>
      <p className="lede">
        Choose a campaign. Impressions and clicks are the ad account. Contacts are HubSpot people with a November ad interaction on that campaign. Stage Unknown means the person is not in the HubSpot contacts file, 450 people last modified October 4 through December 7. Open, closed won, and closed lost are counts on that contact. Status blank means the contact has a deal and those three counts are empty. The file does not say the deal started from the click.
      </p>
      <div className={platforms.length === 1 ? "funnel-pair one" : "funnel-pair"}>
        {platforms.map((item) => (
          <AdFunnel key={item.id} label={item.label} campaigns={item.campaigns} />
        ))}
      </div>
    </section>
  );
}

function AdFunnel({ label, campaigns }: { label: string; campaigns: FunnelCampaign[] }) {
  const [open, setOpen] = useState(true);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const campaign = campaigns.find((item) => item.id === campaignId) ?? null;

  return (
    <figure className="chart funnel">
      <figcaption>{label}</figcaption>
      <button
        type="button"
        className="funnel-platform"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          setCampaignId(null);
        }}
      >
        <span className="source-name">
          <SourceLogo name={label} />
          <strong>{label}</strong>
        </span>
        <span>{campaigns.length} campaigns</span>
        <Chevron open={open} />
      </button>
      {open ? (
        <ul className="funnel-campaigns">
          {campaigns.map((item) => {
            const selected = item.id === campaignId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-expanded={selected}
                  onClick={() => setCampaignId(selected ? null : item.id)}
                >
                  <span>{item.name}</span>
                  <Chevron open={selected} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {campaign ? <CampaignFunnel campaign={campaign} /> : null}
    </figure>
  );
}

function CampaignFunnel({ campaign }: { campaign: FunnelCampaign }) {
  const known = campaign.stages.filter((stage) => stage.label !== "Not In The Contacts File");
  const unknown = campaign.stages.find((stage) => stage.label === "Not In The Contacts File")?.contacts ?? 0;
  const clickShare = campaign.impressions ? (campaign.clicks / campaign.impressions) * 100 : 0;
  const contactShare = campaign.impressions ? (campaign.contacts / campaign.impressions) * 100 : campaign.contacts ? 100 : 0;
  const dealShare = campaign.contacts ? (campaign.deals / campaign.contacts) * 100 : 0;
  const clickRate = campaign.impressions ? `${clickShare.toFixed(1)}% of impressions` : "No November impressions";
  const people = known.length + (unknown ? 1 : 0);

  return (
    <div className="funnel-read">
      <Neck label="Impressions" value={campaign.impressions} width={campaign.impressions ? 100 : 0} />
      <p className="funnel-rate">{clickRate}</p>
      <Neck label="Clicks" value={campaign.clicks} width={clickShare} />
      <p className="funnel-rate">HubSpot contacts on this campaign</p>
      <Neck label="Contacts" value={campaign.contacts} width={contactShare} />
      <div className="funnel-people">
        <p>Lifecycle Stage</p>
        <div className="stack" aria-hidden="true">
          {known.map((stage) => (
            <span key={stage.label} className={stage.label === "Opportunity" ? "opportunity" : "qualified"} style={{ flex: stage.contacts }} />
          ))}
          {unknown ? <span className="unknown" style={{ flex: unknown }} /> : null}
        </div>
        <ul>
          {known.map((stage) => (
            <li key={stage.label}>
              <i className={stage.label === "Opportunity" ? "opportunity" : "qualified"} />
              <span>{stage.label}</span>
              <strong>{count(stage.contacts)}</strong>
            </li>
          ))}
          {unknown ? (
            <li>
              <i className="unknown" />
              <span>Stage Unknown</span>
              <strong>{count(unknown)}</strong>
            </li>
          ) : null}
          {people === 0 ? (
            <li>
              <span>Stage Unknown</span>
              <strong>0</strong>
            </li>
          ) : null}
        </ul>
        <Neck label="Contacts With A Deal" value={campaign.deals} width={dealShare} ofContacts />
        {campaign.deals > 0 ? <DealStatusRows status={campaign.dealStatus} /> : null}
      </div>
    </div>
  );
}

function DealStatusRows({ status }: { status: FunnelCampaign["dealStatus"] }) {
  const rows = [
    { key: "open", label: "Open", value: status.open },
    { key: "won", label: "Closed Won", value: status.won },
    { key: "lost", label: "Closed Lost", value: status.lost },
    ...(status.blank ? [{ key: "blank", label: "Status Blank", value: status.blank }] : []),
  ];
  return (
    <div className="deal-status">
      <div className="stack" aria-hidden="true">
        {rows.filter((row) => row.value > 0).map((row) => (
          <span key={row.key} className={row.key} style={{ flex: row.value }} />
        ))}
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            <i className={row.key} />
            <span>{row.label}</span>
            <strong>{count(row.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Neck({ label, value, width, ofContacts }: { label: string; value: number; width: number; ofContacts?: boolean }) {
  const shown = Math.max(0, Math.min(width, 100));
  return (
    <div className="neck">
      <span>{label}</span>
      <strong>{count(value)}</strong>
      <span className="neck-track">
        <span style={{ width: `${shown}%` }} />
      </span>
      {ofContacts ? <p className="funnel-rate">{width.toFixed(1)}% of contacts</p> : null}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={open ? "chevron open" : "chevron"} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 6.5 8 10.5 12 6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PaidComparison({
  caption,
  columns,
}: {
  caption: string;
  columns: { name: string; rows: { name: string; current: string; previous: string; delta: string }[] }[];
}) {
  const names = columns[0]?.rows.map((row) => row.name) ?? [];
  return (
    <section className="region compare-sheet" aria-label={caption} style={{ "--compare-cols": columns.length } as CSSProperties}>
      <div className="compare-head">
        <h2>{caption}</h2>
      </div>
      <div className="compare-board">
        <span className="compare-corner" />
        {columns.map((column) => (
          <h3 key={column.name}>
            {column.name === "Total" ? null : <SourceLogo name={column.name} />}
            {column.name.replace(" Advertising", "").replace(" Ads", "")}
          </h3>
        ))}
      {names.map((name) => (
        <div className={name === "CTR" ? "compare-metric rates" : "compare-metric"} key={name}>
          <span className="compare-name">
            <KpiIcon name={name} compact />
            {name}
          </span>
          {columns.map((column) => {
            const row = column.rows.find((item) => item.name === name);
            if (!row) return <span key={column.name} />;
            const parsed = splitDelta(row.delta);
            const lowerIsBetter = name === "Cost" || name === "Average CPC" || name === "Cost / conversion";
            const tone = parsed.percent === null || parsed.percent === 0 ? "" : (parsed.percent < 0) === lowerIsBetter ? "better" : "worse";
            const missing = row.previous === "—";
            return (
              <span className="compare-cell" key={column.name}>
                <span className="compare-now">{row.current}</span>
                {missing ? (
                  <span className="compare-then">—</span>
                ) : (
                  <span className="compare-move">
                    <span className={tone ? `compare-delta ${tone}` : "compare-delta"}>{parsed.percentLabel}</span>
                    <span className="compare-then">vs {row.previous}</span>
                  </span>
                )}
              </span>
            );
          })}
        </div>
      ))}
      </div>
    </section>
  );
}

function splitDelta(delta: string) {
  if (!delta || delta === "—") return { amount: "—", percent: null as number | null, percentLabel: "—" };
  const [amount, rest] = delta.split(" · ");
  if (!rest) return { amount: "", percent: null as number | null, percentLabel: amount || delta };
  const match = /([+-]?\d+(?:\.\d+)?)%/.exec(rest);
  return { amount, percent: match ? Number(match[1]) : null, percentLabel: rest };
}

function CampaignSets({
  rows,
  clientId,
  month,
  sort,
  setSort,
}: {
  rows: ReturnType<typeof paidCampaignRows>;
  clientId: string;
  month: PaidPeriod;
  sort: { key: "spend" | "quotes"; dir: "desc" | "asc" };
  setSort: (next: { key: "spend" | "quotes"; dir: "desc" | "asc" }) => void;
}) {
  const showContacts = rows.some((row) => typeof row.contacts === "number");
  const order: PaidPlatformId[] = ["google", "linkedin", "microsoft"];
  const groups = order
    .map((id) => ({ id, items: rows.filter((row) => row.platform === id) }))
    .filter((group) => group.items.length > 0);
  if (!groups.length) return null;
  return (
    <>
      {groups.map((group) => {
        const cost = group.items.reduce((sum, row) => sum + row.spend, 0);
        const conversions = group.items.reduce((sum, row) => sum + row.quotes, 0);
        const label = platformLabel[group.id];
        return (
          <div className="region campaign-set" key={group.id}>
            <div className="campaign-head">
              <span className="source-name">
                <SourceLogo name={label} />
                <strong>{label}</strong>
              </span>
              <p>{campaignFileNote(clientId, group.id, month)}</p>
              <p className="campaign-total">
                <strong>{paidMoney(cost)}</strong>
                <span>{conversions.toLocaleString("en-US")} conversions</span>
              </p>
            </div>
            <table>
              <caption className="sr">{label} campaigns</caption>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <SortHeader label="Cost" k="spend" sort={sort} setSort={setSort} />
                  <th className="num">Clicks</th>
                  <th className="num">Impressions</th>
                  <th className="num">CTR</th>
                  <th className="num">Average CPC</th>
                  <th className="num">Conversion rate</th>
                  <SortHeader label="Conversions" k="quotes" sort={sort} setSort={setSort} />
                  <th className="num">Cost / conversion</th>
                  {showContacts ? <th className="num">Contacts</th> : null}
                </tr>
              </thead>
              <tbody>
                {group.items.map((row) => {
                  const share = cost > 0 ? Math.round((row.spend / cost) * 100) : 0;
                  return (
                    <tr key={`${row.platform}-${row.name}`}>
                      <td>
                        <span className="campaign-name">{row.name}</span>
                        <span className="share-line">
                          <span className="share-track" aria-hidden="true">
                            <span className="share-fill" style={{ width: `${share}%`, background: platformColor[group.id] }} />
                          </span>
                          <span className="share-label">{share}% of cost</span>
                        </span>
                      </td>
                      <td className="num emph">{paidMoney(row.spend)}</td>
                      <td className="num">{row.clicks.toLocaleString("en-US")}</td>
                      <td className="num">{(row.impressions ?? impressions(row.clicks, row.ctr)).toLocaleString("en-US")}</td>
                      <td className="num">{row.ctr}</td>
                      <td className="num">{row.clicks ? paidMoney(row.cpc) : "—"}</td>
                      <td className="num">{formatPercent(divide(row.quotes, row.clicks))}</td>
                      <td className="num emph">{row.quotes.toLocaleString("en-US")}</td>
                      <td className="num">{row.quotes ? paidMoney(row.costPerQuote) : "—"}</td>
                      {showContacts ? <td className="num">{row.contacts?.toLocaleString("en-US") ?? "—"}</td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
      {showContacts ? (
        <p className="chart-note">HubSpot contacts in November, matched on campaign id. A person on more than one campaign is counted on each. 426 touched Google and 794 touched Microsoft.</p>
      ) : null}
    </>
  );
}

function campaignFileNote(clientId: string, platform: PaidPlatformId, month: PaidPeriod) {
  if (clientId !== "pq") return "Sample November set";
  if (platform === "google" && month === 12) return "Dec 1–7";
  if (platform === "google" && month === 11) return "Nov 2–30";
  if (platform === "google") return "Nov 2–30 and Dec 1–7";
  if (platform === "microsoft") return "Nov 1–30";
  return "Sample November set";
}

function impressions(clicks: number, ctr: string) {
  const rate = Number.parseFloat(ctr) / 100;
  if (!rate) return clicks;
  return Math.round(clicks / rate);
}

function SortHeader({
  label,
  k,
  sort,
  setSort,
}: {
  label: string;
  k: "spend" | "quotes";
  sort: { key: "spend" | "quotes"; dir: "asc" | "desc" };
  setSort: (next: { key: "spend" | "quotes"; dir: "asc" | "desc" }) => void;
}) {
  const active = sort.key === k;
  const next = active && sort.dir === "desc" ? "asc" : "desc";
  return (
    <th className="num" aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        className="sort"
        onClick={() => setSort({ key: k, dir: active ? next : "desc" })}
      >
        {label}
        {active ? (sort.dir === "desc" ? ", high" : ", low") : ""}
      </button>
    </th>
  );
}

function smooth(points: { x: number; y: number }[]) {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function clampDate(value: string, min: string, max: string) {
  if (!value) return min;
  if (min && value < min) return min;
  if (max && value > max) return max;
  return value;
}

function SpendChart({
  labels,
  series,
  total,
  previous,
  versus,
  note,
}: {
  labels: string[];
  series: { name: string; color: string; values: number[] }[];
  total: number;
  previous: number | null;
  versus: string;
  note: string;
}) {
  const latest = total;
  const prior = previous;
  const pct = prior === null || prior === 0 ? null : ((latest - prior) / prior) * 100;
  const width = 720;
  const height = 228;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const peak = Math.max(1, ...series.flatMap((item) => item.values));
  const step = peak > 3000 ? 2000 : 1000;
  const max = Math.ceil(peak / step) * step;
  const ticks = Array.from({ length: max / step + 1 }, (_, index) => index * step);
  const x = (index: number) =>
    labels.length === 1 ? padL + (width - padL - padR) / 2 : padL + (index * (width - padL - padR)) / (labels.length - 1);
  const y = (value: number) => padT + (1 - value / max) * (height - padT - padB);
  const lines = series.map((item) => {
    const points = item.values.map((value, index) => ({ x: x(index), y: y(value) }));
    return { ...item, points, path: points.length > 1 ? smooth(points) : "" };
  });

  return (
    <figure className="chart">
      <div className="chart-head">
        <div>
          <figcaption>Cost Overview</figcaption>
          <p className="chart-figure">
            {paidMoney(latest)}
            {pct === null ? null : (
              <span className={pct < 0 ? "kpi-move down" : "kpi-move"}>
                {pct > 0 ? "+" : ""}
                {pct.toFixed(1)}%{versus ? ` vs ${versus}` : ""}
              </span>
            )}
          </p>
          {note ? <p className="chart-note">{note}</p> : null}
        </div>
        <ul className="legend">
          {lines.map((item) => (
            <li key={item.name}>
              <span className="swatch" style={{ background: item.color }} />
              <SourceLogo name={item.name} />
              {item.name.replace(" Advertising", "").replace(" Ads", "")}
            </li>
          ))}
        </ul>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Paid cost by platform, ${labels[0]} to ${labels[labels.length - 1]}`}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={padL} x2={width - padR} y1={y(tick)} y2={y(tick)} stroke="var(--plot)" strokeOpacity="0.08" />
            <text x={0} y={y(tick) + 4} fontSize="12" fill="var(--quiet)">
              {tick === 0 ? "$0" : `$${Math.round(tick / 1000)}k`}
            </text>
          </g>
        ))}
        {lines.map((item) =>
          item.path ? (
            <path key={item.name} d={item.path} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          ) : null,
        )}
        {labels.map((label, index) => {
          const anchor = lines[0].points[index];
          const previous = lines[0].points[index - 1]?.x ?? padL;
          const next = lines[0].points[index + 1]?.x ?? width - padR;
          const left = index === 0 ? padL : (previous + anchor.x) / 2;
          const right = index === labels.length - 1 ? width - padR : (anchor.x + next) / 2;
          const top = Math.min(...lines.map((item) => item.points[index].y));
          const tipW = 168;
          const tipH = 24 + lines.length * 20;
          const tipX = anchor.x > width * 0.62
            ? Math.max(anchor.x - tipW - 14, 4)
            : Math.min(anchor.x + 14, width - tipW - 4);
          const tipY = Math.max(Math.min(top - 10, height - padB - tipH), 4);
          return (
            <g key={label} className="point">
              <line className="guide" x1={anchor.x} x2={anchor.x} y1={top} y2={y(0)} stroke="var(--plot)" strokeOpacity="0.18" />
              {lines.map((item) => (
                <circle
                  key={item.name}
                  className="mark"
                  cx={item.points[index].x}
                  cy={item.points[index].y}
                  r="4.5"
                  fill="var(--dot)"
                  stroke={item.color}
                  strokeWidth="3"
                />
              ))}
              <g className="tip" transform={`translate(${tipX}, ${tipY})`}>
                <rect width={tipW} height={tipH} rx="8" fill="var(--tip)" />
                <text x="12" y="16" fontSize="11" fill="var(--tip-muted)">
                  {label}
                </text>
                {lines.map((item, row) => (
                  <g key={item.name} transform={`translate(12, ${32 + row * 20})`}>
                    <svg x="0" y="-13" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                      <SourceMark name={item.name} />
                    </svg>
                    <text x="20" fontSize="12" fill="var(--dot)">
                      {item.name.replace(" Advertising", "").replace(" Ads", "")}
                    </text>
                    <text x={tipW - 24} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--dot)">
                      {paidMoney(item.values[index])}
                    </text>
                  </g>
                ))}
              </g>
              <rect
                x={left}
                y={padT}
                width={Math.max(right - left, 0)}
                height={y(0) - padT}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${label}, ${lines.map((item) => `${item.name} ${paidMoney(item.values[index])}`).join(", ")}`}
              />
            </g>
          );
        })}
        {labels.map((label, index) => (
          <text
            key={label}
            x={x(index)}
            y={height - 6}
            fontSize="12"
            textAnchor={index === 0 ? "start" : index === labels.length - 1 ? "end" : "middle"}
            fill="var(--quiet)"
          >
            {label}
          </text>
        ))}
      </svg>
      <table className="sr">
        <caption>Cost values</caption>
        <thead>
          <tr>
            <th>Period</th>
            {series.map((item) => (
              <th key={item.name} className="num">{item.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, index) => (
            <tr key={label}>
              <td>{label}</td>
              {series.map((item) => (
                <td key={item.name} className="num">{paidMoney(item.values[index])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

type QueryMetric = "clicks" | "impressions" | "ctr" | "position";
type QueryBand = "all" | "clicks" | "top" | "page2" | "deep";

const queryMetrics: { id: QueryMetric; label: string }[] = [
  { id: "impressions", label: "Impressions" },
  { id: "clicks", label: "Clicks" },
  { id: "ctr", label: "CTR" },
  { id: "position", label: "Position" },
];

const queryBands: { id: QueryBand; label: string }[] = [
  { id: "all", label: "All Queries" },
  { id: "clicks", label: "With Clicks" },
  { id: "top", label: "Top 10" },
  { id: "page2", label: "11–20" },
  { id: "deep", label: "21+" },
];

const rankBands = [
  { label: "Top 3", color: "var(--ice)", test: (position: number) => position <= 3 },
  { label: "4–10", color: color.teal400, test: (position: number) => position > 3 && position <= 10 },
  { label: "11–20", color: color.teal200, test: (position: number) => position > 10 && position <= 20 },
  { label: "21+", color: color.textMuted, test: (position: number) => position > 20 },
];

function queryValue(metric: QueryMetric, row: QueryRow) {
  if (metric === "ctr") return `${(row.ctr * 100).toFixed(2)}%`;
  if (metric === "position") return row.position.toFixed(1);
  return count(row[metric]);
}

function QueryExplorer({ year, month }: { year: "all" | number; month: "all" | number }) {
  const [search, setSearch] = useState("");
  const [metric, setMetric] = useState<QueryMetric>("impressions");
  const [band, setBand] = useState<QueryBand>("all");
  const [sort, setSort] = useState<{ key: "query" | QueryMetric; dir: "asc" | "desc" }>({ key: "impressions", dir: "desc" });
  const scopeKey = `${year}:${month}:${search}:${band}`;
  const [shownState, setShownState] = useState({ key: scopeKey, count: 8 });
  const shown = shownState.key === scopeKey ? shownState.count : 8;
  const rows = useMemo(() => queryRows(year, month), [year, month]);
  const needle = search.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    if (needle && !row.query.toLowerCase().includes(needle)) return false;
    if (band === "clicks") return row.clicks > 0;
    if (band === "top") return row.position > 0 && row.position <= 10;
    if (band === "page2") return row.position > 10 && row.position <= 20;
    if (band === "deep") return row.position > 20;
    return true;
  });
  const sorted = [...filtered].sort((a, b) => {
    const delta = sort.key === "query" ? a.query.localeCompare(b.query) : a[sort.key] - b[sort.key];
    return sort.dir === "asc" ? delta : -delta;
  });
  const chartRows = [...filtered]
    .filter((row) => (metric === "ctr" ? row.impressions >= 20 : metric === "position" ? row.impressions >= 10 : true))
    .sort((a, b) => (metric === "position" ? a.position - b.position : b[metric] - a[metric]))
    .slice(0, 6);
  const chartMax = Math.max(...chartRows.map((row) => row[metric]), 0);
  const clicks = filtered.reduce((sum, row) => sum + row.clicks, 0);
  const bands = rankBands.map((item) => ({ ...item, count: filtered.filter((row) => item.test(row.position)).length }));
  const windowLabel = month === 11 ? "Nov 1 through Nov 28" : "Oct 24 through Nov 28";
  const chartLead = metric === "position"
    ? "Closest to the top of Google. Queries need 10 impressions to be listed."
    : metric === "ctr"
      ? "Highest click-through rate among queries with at least 20 impressions."
      : metric === "clicks" && chartRows.every((row) => row.clicks === 0)
        ? "None of these queries have a click."
        : `Six queries with the most ${metric}.`;
  const toggle = (key: "query" | QueryMetric) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "query" || key === "position" ? "asc" : "desc" },
    );
  };

  return (
    <>
      <figure className="chart query-stage">
        <figcaption className="card-source"><span>Leading Queries</span><SourceBadge name="Google Search Console" /></figcaption>
        <div className="query-tools">
          <label>
            Search Queries
            <input
              type="search"
              value={search}
              placeholder="curing oven"
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <ul className="metric-switch" aria-label="Narrow The Queries">
            {queryBands.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={band === item.id} onClick={() => setBand(item.id)}>{item.label}</button>
              </li>
            ))}
          </ul>
        </div>
        <div className="query-head">
          <p className="chart-note">
              {count(filtered.length)} named {filtered.length === 1 ? "query" : "queries"}, {windowLabel}. {count(clicks)} clicks.
              Google withholds some queries, so this is not the site total. The summary card is the daily site total.
              {month === "all" ? " October starts Oct 24, and those rows have no clicks." : ""}
          </p>
          <ul className="metric-switch" aria-label="Chart Metric">
            {queryMetrics.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{item.label}</button>
              </li>
            ))}
          </ul>
        </div>
        {filtered.length === 0 ? (
          <p className="lede">No queries match that search. Clear the search or pick All queries.</p>
        ) : (
          <div className="query-layout">
            <div>
              <p className="chart-note">{chartLead}</p>
              {chartRows.length === 0 ? (
                <p className="lede">None of these queries have enough impressions to draw.</p>
              ) : (
                <>
                  {metric === "position" ? (
                    <ol className="places" aria-label={chartLead}>
                      {chartRows.map((row) => (
                        <li key={row.query}>
                          <strong>{row.position.toFixed(1)}</strong>
                          <span title={row.query}>{row.query}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <ul className="washes" aria-label={chartLead}>
                      {chartRows.map((row) => (
                        <li key={row.query}>
                          <span className="wash" style={{ width: `${chartMax ? (row[metric] / chartMax) * 100 : 0}%` }} />
                          <span className="query-name" title={row.query}>{row.query}</span>
                          <span className="query-value">{queryValue(metric, row)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            <ul className="query-ranks" aria-label="Where These Queries Rank">
              {bands.map((item) => (
                <li key={item.label}>
                  <span><i style={{ background: item.color }} />{item.label}</span>
                  <strong>{count(item.count)}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </figure>
      {filtered.length ? (
        <figure className="chart query-list">
          <figcaption className="card-source"><span>Named Queries</span><SourceBadge name="Google Search Console" /></figcaption>
          <table className="plain">
            <caption className="sr">Named Queries</caption>
            <thead>
              <tr>
                {([
                  ["query", "Query"],
                  ["position", "Position"],
                  ["impressions", "Impressions"],
                  ["clicks", "Clicks"],
                  ["ctr", "CTR"],
                ] as const).map(([key, label]) => (
                  <th key={key} className={key === "query" ? undefined : "num"} aria-sort={sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button className="sort" type="button" onClick={() => toggle(key)}>{label}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, shown).map((row) => (
                <tr key={row.query}>
                  <td>{row.query}</td>
                  <td className="num">{row.position.toFixed(1)}</td>
                  <td className="num">{count(row.impressions)}</td>
                  <td className="num">{count(row.clicks)}</td>
                  <td className="num">{queryValue("ctr", row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sorted.length > shown ? (
            <button className="query-more" type="button" onClick={() => setShownState({ key: scopeKey, count: shown + 25 })}>
              Show 25 more · {count(sorted.length - shown)} left
            </button>
          ) : null}
        </figure>
      ) : null}
    </>
  );
}

type PageMetric = "clicks" | "impressions" | "views" | "position";

function PageExplorer({ year, month }: { year: "all" | number; month: "all" | number }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: "path" | PageMetric | "ctr"; dir: "asc" | "desc" }>({ key: "clicks", dir: "desc" });
  const scopeKey = `${year}:${month}:${search}`;
  const [shownState, setShownState] = useState({ key: scopeKey, count: 8 });
  const shown = shownState.key === scopeKey ? shownState.count : 8;
  const rows = useMemo(() => pageRows(year, month), [year, month]);
  const needle = search.trim().toLowerCase();
  const filtered = rows.filter((row) => !needle || row.path.toLowerCase().includes(needle));
  const sorted = [...filtered].sort((a, b) => {
    const delta = sort.key === "path" ? a.path.localeCompare(b.path) : a[sort.key] - b[sort.key];
    return sort.dir === "asc" ? delta : -delta;
  });
  const clicks = rows.reduce((sum, row) => sum + row.clicks, 0);
  const views = rows.reduce((sum, row) => sum + row.views, 0);
  const home = rows.find((row) => row.path === "/");
  const windowLabel = month === 11 ? "November" : "Oct 24 through Nov 28";
  const toggle = (key: "path" | PageMetric | "ctr") => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "path" || key === "position" ? "asc" : "desc" },
    );
  };

  return (
    <figure className="chart query-list page-table">
      <figcaption className="card-source"><span>Pages</span><SourceBadge name="Google Search Console Google Analytics 4" /></figcaption>
      <p className="chart-note">
        {count(rows.length)} pages in {windowLabel}. {count(clicks)} search clicks{home ? `, ${count(home.clicks)} of them on home` : ""}. {count(views)} page views.
        Search clicks are Search Console for precisionquincy.com and add up to the site total. Page views are Google Analytics 4 for that host, every channel, not organic sessions. Quote starts are not in this file.
        {month === "all" ? " Page views start Sep 10. Search clicks start Oct 24." : ""}
      </p>
      <div className="query-tools">
        <label>
          Search Pages
          <input type="search" value={search} placeholder="/industrial-ovens" onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      {sorted.length === 0 ? (
        <p className="lede">{needle ? "No pages match that search." : "No pages in this window."}</p>
      ) : (
        <div className="table-scroll">
        <table className="plain">
          <caption className="sr">Pages</caption>
          <thead>
            <tr>
              {([
                ["path", "Page", "", ""],
                ["views", "Views", "Google Analytics 4", "Google Analytics 4 page views for precisionquincy.com. Every channel, not organic sessions, and not Search Console clicks."],
                ["clicks", "Clicks", "Search Console", "Search Console clicks for precisionquincy.com. These add up to the site total for the file."],
                ["impressions", "Impressions", "Search Console", "Search Console impressions for precisionquincy.com. How often the page appeared in web results."],
                ["ctr", "CTR", "Search Console", "Search Console clicks divided by Search Console impressions for that page."],
                ["position", "Position", "Search Console", "Search Console average position, weighted by impressions. 1 is the top of Google."],
              ] as const).map(([key, label, source, about]) => (
                <th key={key} className={key === "path" ? undefined : "num"} aria-sort={sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                  <span className="col-label">
                    <button className="sort" type="button" onClick={() => toggle(key)}>
                      {source ? <SourceLogo name={source} /> : null}
                      {source ? <span className="sr">{source}</span> : null}
                      {label}
                    </button>
                    {about ? <InfoTip label={label} text={about} align="end" /> : null}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, shown).map((row) => (
              <tr key={row.path}>
                <td>{row.path}</td>
                <td className="num">{count(row.views)}</td>
                <td className="num">{count(row.clicks)}</td>
                <td className="num">{count(row.impressions)}</td>
                <td className="num">{row.impressions ? `${(row.ctr * 100).toFixed(2)}%` : "—"}</td>
                <td className="num">{row.impressions ? row.position.toFixed(1) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
      {sorted.length > shown ? (
        <button className="query-more" type="button" onClick={() => setShownState({ key: scopeKey, count: shown + 25 })}>
          Show 25 more · {count(sorted.length - shown)} left
        </button>
      ) : null}
    </figure>
  );
}

type SourceSlice = { label: string; value: number; color: string; previous?: number };

function sourceReadout(row: SourceSlice | null, total: number, unit: string) {
  if (!row) return `${count(total)} ${unit} in November`;
  const october = row.previous !== undefined ? ` · ${count(row.previous)} in October` : "";
  return `${row.label} · ${count(row.value)} in November${october}`;
}

function SourceRank({ title, note, unit, source, rows }: { title: string; note: string; unit: string; source: string; rows: SourceSlice[] }) {
  const [active, setActive] = useState<string | null>(null);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const max = Math.max(...rows.map((row) => Math.max(row.value, row.previous ?? 0)), 1);
  const compared = rows.some((row) => row.previous !== undefined);
  const activeRow = rows.find((row) => row.label === active) ?? null;
  return (
    <figure className="chart source-card">
      <figcaption className="card-source"><span>{title}</span><SourceBadge name={source} /></figcaption>
      {compared ? (
        <p className="rank-key">
          <span><i className="solid" /> November</span>
          <span><i className="outline" /> October</span>
        </p>
      ) : null}
      <ul
        className={`rank${active ? " has-active" : ""}`}
        aria-label={title}
        onMouseLeave={(event) => {
          if (!event.currentTarget.contains(document.activeElement)) setActive(null);
        }}
      >
        {rows.map((row) => (
          <li key={row.label}>
            <button
              type="button"
              className={active === row.label ? "on" : ""}
              aria-pressed={active === row.label}
              onMouseEnter={() => setActive(row.label)}
              onFocus={() => setActive(row.label)}
              onBlur={() => setActive(null)}
            >
              <span className="rank-top">
                <i style={{ background: row.color }} />
                <span className="source-name">{row.label}</span>
                <strong>
                  {count(row.value)}
                  {total ? ` · ${Math.round((row.value / total) * 100)}%` : ""}
                </strong>
                {compared ? <em>{count(row.previous ?? 0)}</em> : null}
              </span>
              <span className="rank-tracks" aria-hidden="true">
                <span className="rank-track">
                  {row.value > 0 ? <span style={{ width: `${(row.value / max) * 100}%`, background: row.color }} /> : null}
                </span>
                {compared ? (
                  <span className="rank-track then">
                    {(row.previous ?? 0) > 0 ? <span style={{ width: `${((row.previous ?? 0) / max) * 100}%`, color: row.color }} /> : null}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="source-focus">{sourceReadout(activeRow, total, unit)}</p>
      <p className="chart-note">{note}{compared ? " The solid bar is November. The outline is October." : ""}</p>
    </figure>
  );
}

function SourceColumns({ title, note, unit, source, rows }: { title: string; note: string; unit: string; source: string; rows: SourceSlice[] }) {
  const [active, setActive] = useState<string | null>(null);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const max = Math.max(...rows.map((row) => Math.max(row.value, row.previous ?? 0)), 1);
  const compared = rows.some((row) => row.previous !== undefined);
  const activeRow = rows.find((row) => row.label === active) ?? null;
  return (
    <figure className="chart source-card source-columns">
      <figcaption className="card-source"><span>{title}</span><SourceBadge name={source} /></figcaption>
      <ul
        className={`vbars${active ? " has-active" : ""}`}
        aria-label={title}
        style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(4.75rem, 1fr))` }}
        onMouseLeave={(event) => {
          if (!event.currentTarget.contains(document.activeElement)) setActive(null);
        }}
      >
        {rows.map((row) => (
          <li key={row.label}>
            <button
              type="button"
              className={active === row.label ? "on" : ""}
              aria-pressed={active === row.label}
              onMouseEnter={() => setActive(row.label)}
              onFocus={() => setActive(row.label)}
              onBlur={() => setActive(null)}
            >
              <span className="vbar-nums">
                <strong>{count(row.value)}</strong>
                {compared ? <em>{count(row.previous ?? 0)}</em> : null}
              </span>
              <span className="vbar-plot">
                {row.value > 0 ? <span style={{ height: `${(row.value / max) * 100}%`, background: row.color }} /> : <span className="empty" />}
                {compared ? (
                  (row.previous ?? 0) > 0
                    ? <span className="then" style={{ height: `${((row.previous ?? 0) / max) * 100}%`, background: row.color }} />
                    : <span className="empty" />
                ) : null}
              </span>
              <span className="vbar-name">{row.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="source-focus">{sourceReadout(activeRow, total, unit)}</p>
      <p className="chart-note">{note}{compared ? " The bold number and the solid bar are November. The pale number and bar are October." : ""}</p>
    </figure>
  );
}

function HistoryChart({ year, month }: { year: "all" | number; month: "all" | number }) {
  const [metric, setMetric] = useState<OrganicMetric>("contacts");
  const spec = organicMetrics.find((item) => item.id === metric) ?? organicMetrics[0];
  const points = organicSeries(metric).filter((point) => weekInScope(point.week, year, month));
  const width = 720;
  const height = 228;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const rate = metric === "position";
  const values = points.map((point) => point.value);
  const peak = Math.max(...values, 0);
  const step = !rate
    ? peak <= 8 ? 2 : peak <= 50 ? 10 : peak <= 200 ? 20 : peak <= 1000 ? 100 : 1000
    : Math.max(1, Math.round((Math.max(...values) - Math.min(...values)) / 4) || 1);
  const floor = rate ? Math.max(0, Math.floor(Math.min(...values) - step)) : 0;
  const top = rate ? Math.ceil(Math.max(...values) + step) : Math.max(step, Math.ceil(Math.max(peak, 1) / step) * step);
  const span = Math.max(top - floor, 1);
  const ticks: number[] = [];
  for (let tick = floor; tick <= top + 0.001; tick += step) ticks.push(Math.round(tick * 100) / 100);
  const x = (index: number) =>
    points.length === 1 ? padL + (width - padL - padR) / 2 : padL + (index * (width - padL - padR)) / (points.length - 1);
  const y = (value: number) => padT + (1 - (value - floor) / span) * (height - padT - padB);
  const plotted = points.map((point, index) => ({ ...point, x: x(index), y: y(point.value) }));
  const path = plotted.length > 1 ? smooth(plotted) : "";
  const labelStep = Math.max(1, Math.ceil(points.length / 8));
  const headline = seriesHeadline(metric, points);
  const [tip, setTip] = useState<number | null>(null);
  const axisLabel = (tick: number) => metric === "ctr" ? `${Number(tick.toFixed(1))}%` : metric === "position" ? tick.toFixed(0) : tick >= 1000 ? `${Math.round(tick / 1000)}k` : String(Math.round(tick));
  const active = tip !== null ? plotted[tip] : null;

  return (
    <figure className="chart history">
      <div className="chart-head">
        <div>
          <figcaption className="card-source">
            <span>{spec.label} By Week</span>
            <SourceBadge name={metric === "contacts" ? "HubSpot" : metric === "sessions" ? "Google Analytics 4" : "Google Search Console"} />
          </figcaption>
          <p className="chart-figure">
            {points.length ? (
              <>
                {headline}
                <span className="chart-unit">
                  {metric === "contacts"
                    ? "organic contacts"
                    : metric === "sessions"
                      ? "organic sessions"
                      : metric === "clicks"
                        ? "search clicks"
                        : metric === "impressions"
                          ? "search impressions"
                          : metric === "ctr"
                            ? "click-through rate"
                            : "average position"}
                  {`, ${weekLabel(points[0].week)} through ${weekLabel(points[points.length - 1].week)}`}
                </span>
              </>
            ) : "—"}
          </p>
          <p className="chart-note">
            {spec.note} Deals created have no weekly series, so they are not on this chart.
            {points.length ? "" : " No weeks fall in this filter."}
          </p>
        </div>
      </div>
      <ul className="metric-switch">
        {organicMetrics.map((item) => (
          <li key={item.id}>
            <button type="button" aria-pressed={item.id === metric} onClick={() => setMetric(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      {plotted.length ? (
        <div className="plot">
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${spec.label} By Week`}>
            {ticks.map((tick) => (
              <line key={tick} x1={padL} x2={width - padR} y1={y(tick)} y2={y(tick)} stroke="var(--plot)" strokeOpacity="0.08" />
            ))}
            {path ? <path d={path} fill="none" stroke="var(--ice)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> : null}
            {plotted.map((point, index) => {
              const previous = plotted[index - 1]?.x ?? padL;
              const next = plotted[index + 1]?.x ?? width - padR;
              const left = index === 0 ? padL : (previous + point.x) / 2;
              const right = index === plotted.length - 1 ? width - padR : (point.x + next) / 2;
              return (
                <g key={point.week} className="point">
                  <line className="guide" x1={point.x} x2={point.x} y1={point.y} y2={y(floor)} stroke="var(--plot)" strokeOpacity="0.18" />
                  <circle className="mark" cx={point.x} cy={point.y} r="3.25" fill="var(--dot)" stroke="var(--ice)" strokeWidth="2" />
                  <rect
                    x={left}
                    y={padT}
                    width={Math.max(right - left, 0)}
                    height={y(floor) - padT}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${weekLabel(point.week)}, ${formatPoint(metric, point.value)}`}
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
              <span key={tick} style={{ top: `${(y(tick) / height) * 100}%` }}>{axisLabel(tick)}</span>
            ))}
          </div>
          <div className="x-axis" aria-hidden="true">
            {plotted.map((point, index) => (
              index % labelStep === 0 || index === plotted.length - 1 ? (
                <span key={point.week} className={index === 0 ? "start" : index === plotted.length - 1 ? "end" : undefined} style={{ left: `${(point.x / width) * 100}%` }}>
                  {weekLabel(point.week)}
                </span>
              ) : null
            ))}
          </div>
          {active ? (
            <p className={active.x > width * 0.62 ? "plot-tip end" : "plot-tip"} style={{ left: `${(active.x / width) * 100}%`, top: `${(active.y / height) * 100}%` }}>
              <span>{weekLabel(active.week)}</span>
              <strong>{formatPoint(metric, active.value)}</strong>
            </p>
          ) : null}
        </div>
      ) : null}
      <table className="sr">
        <caption>{spec.label} By Week</caption>
        <thead>
          <tr>
            <th>Week</th>
            <th className="num">{spec.label}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.week}>
              <td>Week of {weekLabel(point.week)}</td>
              <td className="num">{formatPoint(metric, point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

type OrganicCompare = "month" | "quarter" | "half" | "year" | "same" | "custom";

const organicCompareLabel: Record<OrganicCompare, string> = {
  month: "Last Month",
  quarter: "Last 3 Months",
  half: "Last 6 Months",
  year: "Last Year",
  same: "Same Period Last Year",
  custom: "Custom Dates",
};

export function Website() {
  const { clientId, client, scope, allowed } = useAudience();
  const viewingAll = scope === "all";
  const [year, setYear] = useState<"all" | number>(2026);
  const [month, setMonth] = useState<"all" | number>("all");
  const [compare, setCompare] = useState<OrganicCompare>("month");
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState("2026-11-30");
  const comparable = compare === "month";
  const now = slice(clientId, "month", "current");
  const then = slice(clientId, "month", "previous");
  const meta = windowMeta("month", clientId);
  const organic = organicNewContacts.month;
  const contactNow = clientId === "pq" ? organic.current : now.newContacts;
  const contactThen = clientId === "pq" ? organic.previous : then.newContacts;
  const move = (current: number, previous: number, lower = false) => comparable ? versus(current, previous, meta.previous, lower) : null;
  const contacts = move(contactNow, contactThen);
  const sessions = move(now.sessions, then.sessions);
  const searchNow = { clicks: 158, impressions: 19228, position: 24.88 };
  const searchThen = { clicks: 1, impressions: 1461, position: 44.9 };
  const clicks = move(searchNow.clicks, searchThen.clicks);
  const impressions = move(searchNow.impressions, searchThen.impressions);
  const position = move(searchNow.position, searchThen.position, true);
  const dealsCreatedNow = 133;
  const dealsCreatedThen = 194;
  const dealsMove = move(dealsCreatedNow, dealsCreatedThen);
  const ctrNow = divide(searchNow.clicks, searchNow.impressions);
  const ctrThen = divide(searchThen.clicks, searchThen.impressions);
  const ctr = comparable && ctrNow !== null && ctrThen !== null ? versus(ctrNow, ctrThen, meta.previous) : null;
  const fromValue = clampDate(from, "2026-11-01", to || "2026-11-30");
  const toValue = clampDate(to, fromValue || "2026-11-01", "2026-11-30");
  const organicSessionNow = organicSeries("sessions").filter((point) => weekInScope(point.week, 2026, 11)).reduce((sum, point) => sum + point.value, 0);
  const organicSessionThen = organicSeries("sessions").filter((point) => weekInScope(point.week, 2026, 10)).reduce((sum, point) => sum + point.value, 0);
  const organicSessionMove = move(organicSessionNow, organicSessionThen);
  const propertySessionNow = 235579;
  const propertySessionThen = 24978;
  const propertySessionMove = move(propertySessionNow, propertySessionThen);

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }

  return (
    <>
      <div className="paid-filters" role="group" aria-label="Website Filters">
        <label>
          Year
          <select value={year} onChange={(event) => setYear(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Years</option>
            <option value={2026}>2026</option>
          </select>
        </label>
        <label>
          Month
          <select value={month} onChange={(event) => setMonth(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Months</option>
            <option value={11}>November</option>
          </select>
        </label>
        <label>
          Platform
          <select value="all" onChange={() => undefined}>
            <option value="all">All Platforms</option>
          </select>
        </label>
        <label>
          Compare To
          <select value={compare} onChange={(event) => setCompare(event.target.value as OrganicCompare)}>
            <option value="month">Last Month</option>
            <option value="quarter">Last 3 Months</option>
            <option value="half">Last 6 Months</option>
            <option value="year">Last Year</option>
            <option value="same">Same Period Last Year</option>
            <option value="custom">Custom Dates</option>
          </select>
        </label>
        {compare === "custom" ? (
          <div className="paid-dates">
            <label>
              From
              <input type="date" min="2026-11-01" max={toValue} value={fromValue} onChange={(event) => setFrom(clampDate(event.target.value, "2026-11-01", toValue))} />
            </label>
            <label>
              To
              <input type="date" min={fromValue} max="2026-11-30" value={toValue} onChange={(event) => setTo(clampDate(event.target.value, fromValue, "2026-11-30"))} />
            </label>
          </div>
        ) : null}
      </div>
      {client.standIn ? <StandIn /> : null}
      <h2>Summary</h2>
      <div className="score">
        <StoryKpis
          even
          items={[
            clientId === "pq"
              ? { name: "Organic New Contacts", value: count(contactNow), move: contacts?.text, down: contacts?.down, icon: "New contacts", source: "HubSpot", about: "HubSpot contacts created in this window whose original traffic source is Organic Search. Paid, direct, offline, and referral contacts are not included. HubSpot has the source and does not have the keyword." }
              : { name: "All New Contacts", value: count(contactNow), move: contacts?.text, down: contacts?.down, source: "HubSpot", about: "Every HubSpot contact first touched in this window. This stand-in has no original-source split." },
            { name: "Deals Created", value: count(dealsCreatedNow), move: dealsMove?.text, down: dealsMove?.down, icon: "Open deals", source: "HubSpot", about: "HubSpot deals created that month. November is 133 and October is 194. December 1 through 7 created 58 more, and those are on the Pipeline tab. The file has 4 pipelines, so this is not a count of deals still open, and it has no dollar amount." },
            clientId === "pq"
              ? { name: "Organic Sessions", value: count(organicSessionNow), move: organicSessionMove?.text, down: organicSessionMove?.down, icon: "Organic traffic", source: "Google Analytics 4", about: "Google Analytics 4 sessions whose medium is organic. November is the weeks starting Nov 2, 9, 16, 23, and 30. The week of Nov 30 includes December 1 through 6. The week of Dec 7 is December 7 only, and it is on By Week. This is the same series as By Week. Sessions By Source is the calendar month for the whole property, not this card." }
              : { name: "Sessions", value: count(now.sessions), move: sessions?.text, down: sessions?.down, source: "Google Analytics 4", about: "Google Analytics 4 sessions. Not Search Console clicks." },
            ...(clientId === "pq"
              ? [{ name: "All Sessions", value: count(propertySessionNow), move: propertySessionMove?.text, down: propertySessionMove?.down, icon: "Sessions", source: "Google Analytics 4", about: "Every session in the Google Analytics 4 session-medium report for the calendar month. November is 235,579 and October is 24,978, the same totals as Sessions By Source. Direct is 233,360 of the November total. December 1 through 7 is 40,865 on the whole property, and it is not on this card. This report has no hostname, so it is the whole property, not precisionquincy.com alone." }]
              : []),
            { name: "Search Clicks", value: count(searchNow.clicks), move: clicks?.text, down: clicks?.down, source: "Google Search Console", about: "Search Console web clicks for precisionquincy.com. The file runs Oct 22 through Dec 5. November is Nov 1–30. October is only Oct 22–31. December 1–5 is on the weekly chart. pqovens.com is not included." },
            { name: "Search Impressions", value: count(searchNow.impressions), move: impressions?.text, down: impressions?.down, icon: "Impressions", source: "Google Search Console", about: "Search Console web impressions for precisionquincy.com over the same dates. October is a short file, Oct 22–31, not a full month. December 1–5 is on the weekly chart." },
            { name: "CTR", value: formatPercent(ctrNow), move: ctr?.text, down: ctr?.down, source: "Google Search Console", about: "Those Search Console clicks divided by those impressions." },
            { name: "Avg. Position", value: searchNow.position.toFixed(1), move: position?.text, down: position?.down, source: "Google Search Console", about: "Search Console average position, weighted by impressions, for precisionquincy.com web results. 1 is the top of Google. November is 24.9 and October is 44.9." },
          ]}
        />
      </div>
      {viewingAll ? (
        <ClientSplit
          title="By Client"
          note={`November 2026, the same window as the summary cards. Search clicks and impressions are precisionquincy.com. Sessions are the whole Google Analytics 4 property. ${standInSentence(allowed)}`}
          heads={["Organic New Contacts", "Deals Created", "Organic Sessions", "All Sessions", "Search Clicks", "Search Impressions"]}
          rows={allowed.map((id) => {
            const record = clients[id];
            if (record.standIn || id !== "pq") return { id, name: record.name, standIn: record.standIn, values: ["—", "—", "—", "—", "—", "—"] };
            return {
              id,
              name: record.name,
              standIn: false,
              values: [count(contactNow), count(dealsCreatedNow), count(organicSessionNow), count(propertySessionNow), count(searchNow.clicks), count(searchNow.impressions)],
            };
          })}
        />
      ) : null}
      <section className="source-row source-sessions" aria-label="Sessions By Source">
        {clientId === "pq" ? (
          <SourceColumns
            title="Sessions By Source"
            unit="sessions"
            source="Google Analytics 4"
            note="Google Analytics 4 session medium for every day in the month. November adds up to 235,579 and October adds up to 24,978. This report has no hostname, so it is the whole property, not precisionquincy.com alone. Organic search is 352 in November. The summary card counts Monday weeks, including the week of Nov 30, which runs into December 6."
            rows={[
              { label: "Direct", value: 233360, previous: 22605, color: color.teal700 },
              { label: "CPC", value: 1537, previous: 1664, color: color.teal500 },
              { label: "Organic Search", value: 352, previous: 438, color: "var(--ice)" },
              { label: "Not Set", value: 165, previous: 47, color: color.textMuted },
              { label: "Referral", value: 80, previous: 105, color: color.teal200 },
              { label: "AI Assistant", value: 40, previous: 32, color: "var(--series-ink)" },
              { label: "PPC", value: 30, previous: 75, color: color.teal400 },
              { label: "Social", value: 8, previous: 6, color: color.negative },
              { label: "Not Available", value: 5, previous: 4, color: "var(--quiet)" },
              { label: "ILz", value: 2, previous: 1, color: color.borderStrong },
              { label: "Paid", value: 0, previous: 1, color: color.teal600 },
            ]}
          />
        ) : (
          <SourceRank
            title="Sessions By Source"
            unit="sessions"
            source="Google Analytics 4"
            note="This stand-in has no channel split."
            rows={[{ label: "Sessions", value: now.sessions, color: "var(--ice)" }]}
          />
        )}
      </section>
      {clientId === "pq" ? (
      <section className="source-row source-pair" aria-label="Contacts And Deals By Source">
          <SourceRank
            title="New Contacts By Source"
            unit="contacts"
            source="HubSpot"
            note="HubSpot original traffic source for contacts created that month, America/Chicago. November adds up to 81, and 10 of those are organic search, the same figures as the summary."
            rows={[
              { label: "Paid Search", value: 44, previous: 52, color: color.teal500 },
              { label: "Direct", value: 26, previous: 31, color: color.teal700 },
              { label: "Organic Search", value: 10, previous: 16, color: "var(--ice)" },
              { label: "Referrals", value: 1, previous: 3, color: color.teal200 },
              { label: "AI Referrals", value: 0, previous: 2, color: "var(--series-ink)" },
              { label: "Offline", value: 0, previous: 2, color: "var(--quiet)" },
            ]}
          />
          <SourceRank
            title="Deals Created By Source"
            unit="deals"
            source="HubSpot"
            note="HubSpot original analytics source on deals created that month. November is 133 deals and October is 194, the same totals as the summary. This file has 4 pipelines. No source means HubSpot left the field blank."
            rows={[
              { label: "No Source", value: 43, previous: 44, color: color.textMuted },
              { label: "Offline", value: 31, previous: 58, color: "var(--quiet)" },
              { label: "Paid Search", value: 29, previous: 49, color: color.teal500 },
              { label: "Organic Search", value: 16, previous: 19, color: "var(--ice)" },
              { label: "Direct", value: 14, previous: 18, color: color.teal700 },
              { label: "AI Referrals", value: 0, previous: 3, color: "var(--series-ink)" },
              { label: "Referrals", value: 0, previous: 3, color: color.teal200 },
            ]}
          />
      </section>
      ) : null}
      <p className="lede">{comparable ? `Change is against ${meta.previous}.` : "This comparison is not in the file, so the cards show November with no change."} Last year and a 12-week trend are not in this file.</p>
      {clientId === "pq" ? <HistoryChart year={year} month={month} /> : null}

      <h2>Search Queries</h2>
      {clientId === "pq" ? <QueryExplorer year={year} month={month} /> : (
        <div className="board">
          <div className="stage">
            <figure className="chart">
              <figcaption>Impressions And Clicks</figcaption>
              <p className="chart-note">
                {comparable ? `${meta.current} against ${meta.previous}.` : `${meta.current}. ${organicCompareLabel[compare]} is not in the file.`} This stand-in has no named queries.
              </p>
              <ul className="legend" aria-hidden="true">
                <li><span className="swatch" style={{ background: "var(--ice)" }} />{meta.current}</li>
                {comparable ? <li><span className="swatch" style={{ background: "var(--quiet)" }} />{meta.previous}</li> : null}
              </ul>
              <ul className="bars">
                {[
                  ["Impressions", now.gscImpressions, comparable ? then.gscImpressions : null],
                  ["Clicks", now.gscClicks, comparable ? then.gscClicks : null],
                ].map(([label, current, previous]) => {
                  const max = Math.max(Number(current), Number(previous ?? 0), 1);
                  return (
                    <li key={String(label)}>
                      <span className="bar-name">{label}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span className="bar now" style={{ width: `${(Number(current) / max) * 100}%` }} />
                        {previous === null ? null : <span className="bar prev" style={{ width: `${(Number(previous) / max) * 100}%` }} />}
                      </span>
                      <span className="bar-value">
                        <strong>{count(Number(current))}</strong>
                        {previous === null ? null : <span>{count(Number(previous))}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </figure>
            <section className="panel" aria-label="Average Position">
              <p className="kpi-name">Average Position</p>
              <p className="chart-figure">{now.gscPosition}</p>
              <p className="lede">{comparable ? `From ${then.gscPosition} in ${meta.previous}. ` : "No comparison for this filter. "}Lower is closer to the top of Google.</p>
            </section>
          </div>
        </div>
      )}

      <h2>Pages</h2>
      {clientId === "pq" ? <PageExplorer year={year} month={month} /> : null}
    </>
  );
}

export function Pipeline() {
  const { client, scope } = useAudience();
  if (scope !== "all" && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }
  return <PipelineBoard />;
}

export function Social() {
  const { clientId, client } = useAudience();
  const { window } = usePeriod();
  const now = slice(clientId, window, "current");
  const then = slice(clientId, window, "previous");
  const meta = windowMeta(window, clientId);
  const followers = versus(now.followers, then.followers, meta.previous);
  const gain = versus(now.followerGain, then.followerGain, meta.previous);
  const impressions = versus(now.impressionCount, then.impressionCount, meta.previous);
  const ranked = [...posts].sort((a, b) => b.impressions - a.impressions);

  return (
    <>
      <p className="lede">
        {clientId === "pq"
          ? `The page gained ${count(now.followerGain)} followers. The last post was Nov 20, and it is also the one people saw. Sample figures.`
          : `${client.name} is a stand-in. This page is not a live account.`}
      </p>
      {client.standIn ? <StandIn /> : null}
      <div className="board">
        <StoryKpis
          items={[
            { name: "Followers", value: count(now.followers), move: followers?.text, down: followers?.down },
            { name: "Follower Gain", value: count(now.followerGain), move: gain?.text, down: gain?.down },
            { name: "Page Impressions", value: count(now.impressionCount), move: impressions?.text, down: impressions?.down },
            { name: "Engagement", value: now.engagement },
          ]}
        />
        {clientId === "pq" ? (
          <div className="stage">
            <Mix
              title="Posts By Impressions"
              note="Nov 20 leads. The two earlier posts are the same story, a step quieter."
              rows={ranked.map((row) => ({
                label: row.title,
                value: row.impressions,
                hint: `${row.date} · ${row.reactions} reactions`,
              }))}
              format={count}
            />
            <section className="panel" aria-label="Latest Post">
              <h2>Latest Post</h2>
              <ul className="story-list">
                <li>
                  <strong>Nov 20</strong>
                  <span>Heat treating a 40-foot batch oven. 2,140 impressions and 36 reactions. Nothing has been posted since.</span>
                </li>
                <li>
                  <strong>Engagement</strong>
                  <span>
                    {now.engagement} now, {then.engagement} in {meta.previous}. Follower count moved from {count(then.followers)} to {count(now.followers)}.
                  </span>
                </li>
              </ul>
            </section>
          </div>
        ) : null}
      </div>
    </>
  );
}

export function Programs() {
  const { clientId, client } = useAudience();
  const { window } = usePeriod();
  const now = slice(clientId, window, "current");
  const then = slice(clientId, window, "previous");
  const meta = windowMeta(window, clientId);
  if (clientId !== "pq") {
    return (
      <>
        <p className="lede">
          {client.name} is a stand-in.
          {clientId === "northline" ? " Do not join these quotes to pipeline until HubSpot is replaced." : " The sample goal was 10 quotes."}
        </p>
        <StandIn />
      </>
    );
  }
  const parts = [
    { label: "Google Ads", value: 22, hint: `${money(33800)} sample cost`, logo: true },
    { label: "LinkedIn Ads", value: 8, hint: `${money(8900)} sample cost`, logo: true },
    { label: "Microsoft Advertising", value: 3, hint: `${money(2380)} sample cost · held`, logo: true, hold: true },
  ];
  return (
    <>
      <p className="lede">
        Sample only. 33 paid conversions in the four weeks ending Nov 30, against a November goal of 24. The selected window shows {count(now.conversions)} conversions, {countChange(now.conversions, then.conversions)} vs {meta.previous}. These program dollars are not the warehouse totals on Paid media.
      </p>
      <div className="board">
        <StoryKpis
          items={[
            { name: "Program Conversions", value: "33", move: "Goal was 24", icon: "Conversions" },
            { name: "Program Cost", value: money(33800 + 8900 + 2380), move: "Sample, not the warehouse", icon: "Cost" },
            { name: "Google", value: "22", move: money(33800), icon: "Conversions" },
            { name: "Microsoft, Held", value: "3", move: money(2380), icon: "Quiet deals" },
          ]}
        />
        <div className="stage">
          <figure className="chart">
            <figcaption>Against The November Goal</figcaption>
            <p className="chart-figure">
              33 <span className="kpi-move">of a 24 goal</span>
            </p>
            <div className="goal-track" aria-hidden="true">
              <span style={{ width: "100%" }} />
              <i style={{ left: `${(24 / 33) * 100}%` }} />
            </div>
            <p className="chart-note">The mark is the goal. The bar is the sample result, nine conversions past it.</p>
          </figure>
          <section className="panel" aria-label="Contribution">
            <h2>Who Contributed</h2>
            <ul className="story-list">
              {parts.map((row) => (
                <li key={row.label}>
                  <strong className="source-name">
                    <SourceLogo name={row.label} />
                    {row.label}
                  </strong>
                  <span>
                    {row.value} conversions · {row.hint}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

export function Sources() {
  const { audience, client, clientId } = useAudience();
  const rows = sourcesFor(clientId);
  const attention = rows.filter((row) => row.hold || row.state !== "Current");
  const current = rows.filter((row) => !row.hold && row.state === "Current");
  return (
    <>
      <p className="lede">
        {clientId === "pq"
          ? "Microsoft Advertising is 7 days behind. LinkedIn Ads has an account and no analytics. The Nov 18 crawl is older than the weekly sources."
          : `${client.name} is a stand-in. These dates are invented.`}
      </p>
      {client.standIn ? <StandIn /> : null}
      <div className="board">
        <StoryKpis
          items={[
            { name: "Needs A Look", value: String(attention.length), icon: "Quiet deals" },
            { name: "Current", value: String(current.length), icon: "Conversions" },
            { name: "Sources", value: String(rows.length), icon: "Impressions" },
            { name: attention[0]?.source ?? "Nothing Held", value: attention[0]?.state ?? "Clear", icon: "Avg. position" },
          ]}
        />
      </div>
      <div className="split-panels">
        <section className="panel" aria-label="Needs A Look">
          <h2>Needs A Look</h2>
          <SourceList rows={attention} strategist={audience === "strategist"} empty="Nothing is held." />
        </section>
        <section className="panel" aria-label="Current">
          <h2>Current</h2>
          <SourceList rows={current} strategist={audience === "strategist"} empty="No current sources." />
        </section>
      </div>
    </>
  );
}

function SourceList({
  rows,
  strategist,
  empty,
}: {
  rows: ReturnType<typeof sourcesFor>;
  strategist: boolean;
  empty: string;
}) {
  if (!rows.length) return <p className="lede">{empty}</p>;
  return (
    <ul className="story-list">
      {rows.map((row) => (
        <li key={row.source}>
          <strong className="source-name">
            <SourceLogo name={row.source} />
            {row.source}
          </strong>
          <span>
            {row.state} · {row.loaded} · {row.window}
            {strategist ? ` · ${row.note}` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}

function StandIn() {
  return (
    <p className="notice">
      Stand-in account. It exists so the strategist view has more than one client. It is not a real
      Weidert account.
    </p>
  );
}
