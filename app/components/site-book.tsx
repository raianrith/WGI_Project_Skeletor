"use client";

import { useMemo, useState } from "react";
import { useAudience } from "@/lib/audience";
import { organicNewContacts } from "@/lib/history";
import { formatPoint, organicSeries, weekInScope, weekLabel, type OrganicMetric } from "@/lib/organic-history";
import { pageRows } from "@/lib/organic-pages";
import { queryRows } from "@/lib/organic-queries";
import { pipelineCount, pipelineView, tally } from "@/lib/pipeline";
import { color } from "@/styles/tokens";
import { Select } from "./ui/select";
import { AnalyticsNav, WireHead } from "./wire-chrome";

const demandMetrics: { id: OrganicMetric; label: string }[] = [
  { id: "contacts", label: "Organic contacts" },
  { id: "sessions", label: "Organic sessions" },
  { id: "clicks", label: "Search clicks" },
  { id: "impressions", label: "Search impressions" },
  { id: "position", label: "Avg. position" },
];

export function SiteBook() {
  const { client, clientId, scope } = useAudience();
  const [metric, setMetric] = useState<OrganicMetric>("contacts");
  const [query, setQuery] = useState("");
  const viewingAll = scope === "all";
  const contacts = organicNewContacts.month;
  const created = tally(pipelineView(2026, 11, "all", "month").created);
  const createdPrior = tally(pipelineView(2026, 11, "all", "month").previousCreated);
  const sessions = organicSeries("sessions").filter((point) => weekInScope(point.week, 2026, 11)).reduce((sum, point) => sum + point.value, 0);
  const sessionsPrior = organicSeries("sessions").filter((point) => weekInScope(point.week, 2026, 10)).reduce((sum, point) => sum + point.value, 0);
  const points = organicSeries(metric).filter((point) => weekInScope(point.week, 2026, "all"));
  const queries = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return queryRows(2026, 11)
      .filter((row) => !needle || row.query.includes(needle))
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 12);
  }, [query]);
  const pages = useMemo(
    () => pageRows(2026, 11).sort((a, b) => b.clicks - a.clicks || b.views - a.views).slice(0, 12),
    [],
  );

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }
  if (clientId !== "pq" && !viewingAll) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }

  return (
    <div className="wire">
      <AnalyticsNav>
        <Select label="Year" value="2026" onChange={() => undefined} options={[{ value: "2026", label: "Year: 2026" }]} />
        <Select label="Month" value="11" onChange={() => undefined} options={[{ value: "11", label: "Month: November" }]} />
        <Select label="Channel" value="all" onChange={() => undefined} options={[{ value: "all", label: "Channel: All" }]} />
        <Select label="Hostname" value="property" onChange={() => undefined} options={[{ value: "property", label: "Hostname: whole property" }]} />
        <Select label="Compare" value="prior" onChange={() => undefined} options={[{ value: "prior", label: "vs prior month" }]} />
      </AnalyticsNav>
      <p className="wire-banner">Data quality: November overlaps a flagged GA4 window. The session report has no hostname, so totals stay the whole property. A direct flood from another host is inside that total. Search figures are precisionquincy.com.</p>
      <WireHead kicker="The site's earned demand" title="Website" />
      <section aria-label="The site's earned demand">
        <p className="wire-group">Demand</p>
        <div className="score">
          <section className="kpis">
            <article className="kpi"><p className="kpi-name">Organic new contacts</p><p className="kpi-value">{contacts.current.toLocaleString("en-US")}</p><p className="kpi-move">HubSpot · {signed(contacts.current, contacts.previous)}</p></article>
            <article className="kpi"><p className="kpi-name">Deals created</p><p className="kpi-value">{pipelineCount(created.count)}</p><p className="kpi-move">HubSpot · {signed(created.count, createdPrior.count)}</p></article>
            <article className="kpi"><p className="kpi-name">Organic sessions</p><p className="kpi-value">{sessions.toLocaleString("en-US")}</p><p className="kpi-move">GA4 · {signed(sessions, sessionsPrior)}</p></article>
            <article className="kpi"><p className="kpi-name">All sessions</p><p className="kpi-value">{(235579).toLocaleString("en-US")}</p><p className="kpi-move">GA4, whole property · {signed(235579, 24978)}</p></article>
          </section>
        </div>
        <p className="wire-group">Search</p>
        <div className="score">
          <section className="kpis">
            <article className="kpi"><p className="kpi-name">Search clicks</p><p className="kpi-value">158</p><p className="kpi-move">Search Console · prior window is a partial file</p></article>
            <article className="kpi"><p className="kpi-name">Impressions</p><p className="kpi-value">{(19228).toLocaleString("en-US")}</p><p className="kpi-move">Search Console · prior window is a partial file</p></article>
            <article className="kpi"><p className="kpi-name">Click-through rate</p><p className="kpi-value">{((158 / 19228) * 100).toFixed(2)}%</p><p className="kpi-move">Search Console</p></article>
            <article className="kpi"><p className="kpi-name">Avg. position</p><p className="kpi-value">24.9</p><p className="kpi-move">Lower is better · prior 44.9</p></article>
          </section>
        </div>
      </section>

      <div className="wire-split">
      <section className="chart" aria-label="By source">
        <figcaption>By source</figcaption>
        <SourceBars title="Sessions" rows={[
          ["Direct", 233360], ["CPC", 1537], ["Organic search", 352], ["Referral", 80], ["AI assistant", 40], ["Social", 8],
        ]} />
        <SourceBars title="New contacts" rows={[
          ["Paid search", 44], ["Direct", 26], ["Organic search", 10], ["Referrals", 1],
        ]} />
        <SourceBars title="New deals" rows={[
          ["No source", 43], ["Offline", 31], ["Paid search", 29], ["Organic search", 16], ["Direct", 14],
        ]} />
      </section>

      <figure className="chart">
        <figcaption>Weekly trend</figcaption>
        <div className="metric-switch" aria-label="Weekly metric">
          {demandMetrics.map((item) => (
            <button key={item.id} type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{item.label}</button>
          ))}
        </div>
        <p className="chart-note">One series at a time. Position is plotted with a lower number toward the top. A second series and flagged-week marks are not in the file.</p>
        <WeekLine points={points} metric={metric} />
      </figure>
      </div>

      <div className="wire-split">
        <figure className="chart"><figcaption>Branded vs. non-branded clicks</figcaption><div className="wire-slot">Branded and non-branded clicks are not split in the file. Google also withholds some queries.</div></figure>
        <figure className="chart"><figcaption>AI referrals</figcaption><div className="wire-slot">Sessions are not split by ChatGPT, Perplexity, Gemini, Copilot, or Claude. AI assistant is one row in the source chart.</div></figure>
      </div>

      <figure className="chart pipeline-table">
        <figcaption>Search queries</figcaption>
        <p className="chart-note">Google withholds some queries, so this list is not the site total. The site total stays on the summary cards.</p>
        <div className="query-tools">
          <label>Search queries
            <input type="search" value={query} placeholder="curing oven" onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="table-scroll">
          <table className="plain">
            <thead><tr><th>Query</th><th className="num">Clicks</th><th className="num">Impressions</th><th className="num">CTR</th><th className="num">Position</th></tr></thead>
            <tbody>
              {queries.map((row) => (
                <tr key={row.query}>
                  <td>{row.query}</td>
                  <td className="num">{row.clicks.toLocaleString("en-US")}</td>
                  <td className="num">{row.impressions.toLocaleString("en-US")}</td>
                  <td className="num">{(row.ctr * 100).toFixed(2)}%</td>
                  <td className="num">{row.position.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>

      <figure className="chart pipeline-table">
        <figcaption>Pages</figcaption>
        <p className="chart-note">Page views are GA4 for precisionquincy.com, every channel. Clicks, impressions, and position are Search Console. A per-page trend is not in the file yet.</p>
        <div className="table-scroll">
          <table className="plain">
            <thead><tr><th>URL</th><th className="num">Page views</th><th className="num">Search clicks</th><th className="num">Impressions</th><th className="num">CTR</th><th className="num">Position</th><th>Trend</th></tr></thead>
            <tbody>
              {pages.map((row) => (
                <tr key={row.path}>
                  <td>{row.path}</td>
                  <td className="num">{row.views.toLocaleString("en-US")}</td>
                  <td className="num">{row.clicks.toLocaleString("en-US")}</td>
                  <td className="num">{row.impressions.toLocaleString("en-US")}</td>
                  <td className="num">{row.impressions ? `${(row.ctr * 100).toFixed(2)}%` : "—"}</td>
                  <td className="num">{row.impressions ? row.position.toFixed(1) : "—"}</td>
                  <td>—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </div>
  );
}

function signed(current: number, previous: number) {
  if (!previous) return "";
  const pct = ((current - previous) / previous) * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs prior`;
}

function SourceBars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(...rows.map((row) => row[1]), 1);
  return (
    <div>
      <p className="wire-group">{title}</p>
      <ul className="mix">
        {rows.map(([label, value]) => (
          <li key={label}>
            <span className="source-name">{label}</span>
            <span className="mix-track" aria-hidden="true"><span style={{ width: `${(value / max) * 100}%` }} /></span>
            <strong>{value.toLocaleString("en-US")}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WeekLine({ points, metric }: { points: { week: string; value: number }[]; metric: OrganicMetric }) {
  if (points.length < 2) return null;
  const width = 720;
  const height = 180;
  const pad = 28;
  const values = points.map((point) => point.value);
  const min = metric === "position" ? Math.min(...values) : 0;
  const max = Math.max(...values, min + 1);
  const x = (index: number) => pad + (index * (width - pad * 2)) / (points.length - 1);
  const y = (value: number) => pad + ((metric === "position" ? value - min : max - value) / (max - min)) * (height - pad * 2);
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)} ${y(point.value)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <>
      <p className="chart-figure">{formatPoint(metric, last.value)} <span className="chart-unit">week of {weekLabel(last.week)}</span></p>
      <svg className="spend-line" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Weekly trend">
        <path d={path} fill="none" stroke={color.teal700} strokeWidth="2" />
      </svg>
    </>
  );
}
