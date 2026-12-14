"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAudience } from "@/lib/audience";
import { color } from "@/styles/tokens";
import { divide, formatCents, formatPercent } from "@/lib/history";
import { novemberFunnels } from "@/lib/paid-funnel";
import {
  monthName,
  paidCampaignRows,
  paidChart,
  paidMoney,
  paidMonths,
  paidPlatforms,
  paidView,
  paidYears,
  platformLabel,
  type CompareMode,
  type PaidChoice,
  type PaidPeriod,
  type PaidPlatformId,
} from "@/lib/paid";
import { clients, type ClientId } from "@/lib/sample";
import { AnalyticsNav, WireHead } from "./wire-chrome";

function signedPct(current: number, previous: number | null | undefined) {
  if (previous == null || previous === 0) return "";
  const pct = ((current - previous) / previous) * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs prior`;
}

function sumViews(ids: ClientId[], year: PaidPeriod, month: PaidPeriod, platform: PaidChoice, compare: CompareMode) {
  const views = ids.map((id) => paidView(id, year, month, platform, { mode: compare }));
  const current = views.reduce(
    (sum, view) => ({
      cost: sum.cost + view.current.cost,
      clicks: sum.clicks + view.current.clicks,
      impressions: sum.impressions + view.current.impressions,
      conversions: sum.conversions + view.current.conversions,
    }),
    { cost: 0, clicks: 0, impressions: 0, conversions: 0 },
  );
  const comparable = views.every((view) => view.previous);
  const previous = comparable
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
  return { current, previous, label: views[0]?.compareLabel ?? "" };
}

export function MediaBook() {
  const { client, clientId, scope, allowed } = useAudience();
  const viewingAll = scope === "all";
  const ids = (viewingAll ? allowed.filter((id) => !clients[id].standIn) : [clientId]) as ClientId[];
  const [year, setYear] = useState<PaidPeriod | null>(null);
  const [month, setMonth] = useState<PaidPeriod | null>(null);
  const [platform, setPlatform] = useState<PaidChoice>("all");
  const [compare, setCompare] = useState<CompareMode>("month");
  const [campaignId, setCampaignId] = useState<string>("");
  const years = [...new Set(ids.flatMap((id) => paidYears(id)))].sort();
  const yearValue: PaidPeriod = year === "all" || (typeof year === "number" && years.includes(year)) ? year : years[years.length - 1] ?? "all";
  const months = [...new Set(ids.flatMap((id) => paidMonths(id, yearValue, platform)))].sort((a, b) => a - b);
  const monthValue: PaidPeriod = month === "all" || (typeof month === "number" && months.includes(month)) ? month : months[months.length - 1] ?? "all";
  const platformIds = (["google", "microsoft", "linkedin"] as PaidPlatformId[]).filter((id) =>
    ids.some((clientKey) => paidPlatforms(clientKey, yearValue, monthValue).includes(id)),
  );
  const platformValue = platform !== "all" && platformIds.includes(platform) ? platform : "all";
  const view = sumViews(ids, yearValue, monthValue, platformValue, compare);
  const charts = ids.map((id) => paidChart(id, yearValue, monthValue, platformValue));
  const labels = charts[0]?.labels ?? [];
  const series = (charts[0]?.series ?? []).map((item, index) => ({
    name: item.name,
    color: item.color,
    values: item.values.map((value, point) => value + charts.slice(1).reduce((sum, chart) => sum + (chart.series[index]?.values[point] ?? 0), 0)),
  }));
  const rows = useMemo(
    () => ids.flatMap((id) => paidCampaignRows(id, yearValue, monthValue, platformValue)),
    [ids, yearValue, monthValue, platformValue],
  );
  const campaigns = novemberFunnels.flatMap((group) => group.campaigns.map((item) => ({ ...item, platform: group.label })));
  const selected = campaigns.find((item) => item.id === campaignId) ?? campaigns[0];

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }
  if (!ids.length) {
    return <p className="lede">No paid rows are on file for this selection.</p>;
  }

  const rateRows = [...platformIds, "total" as const].map((id) => {
    const slice = id === "total" ? view : sumViews(ids, yearValue, monthValue, id, compare);
    const now = slice.current;
    return {
      name: id === "total" ? "Total" : platformLabel[id],
      ctr: formatPercent(divide(now.clicks, now.impressions)),
      cpc: formatCents(divide(now.cost, now.clicks)),
      rate: formatPercent(divide(now.conversions, now.clicks)),
      conv: formatCents(divide(now.cost, now.conversions)),
    };
  });
  const platformCost = platformIds.map((id) => sumViews(ids, yearValue, monthValue, id, compare).current.cost);
  const costTotal = platformCost.reduce((sum, value) => sum + value, 0) || 1;

  return (
    <div className="wire">
      <AnalyticsNav>
        <label>Year
          <select value={yearValue} onChange={(event) => setYear(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Years</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>Month
          <select value={monthValue} onChange={(event) => setMonth(event.target.value === "all" ? "all" : Number(event.target.value))}>
            <option value="all">All Months</option>
            {months.map((item) => <option key={item} value={item}>{monthName(item)}</option>)}
          </select>
        </label>
        <label>Platform
          <select value={platformValue} onChange={(event) => setPlatform(event.target.value as PaidChoice)}>
            <option value="all">All Platforms</option>
            {platformIds.map((item) => <option key={item} value={item}>{platformLabel[item]}</option>)}
          </select>
        </label>
        <label>Compare To
          <select value={compare} onChange={(event) => setCompare(event.target.value as CompareMode)}>
            <option value="month">Prior month</option>
            <option value="quarter">Last 3 Months</option>
            <option value="half">Last 6 Months</option>
            <option value="year">Last Year</option>
            <option value="same">Same Period Last Year</option>
          </select>
        </label>
        <button type="button" className="wire-btn" disabled>Export</button>
      </AnalyticsNav>
      <WireHead kicker="The media book" title="Paid Media" lede={`LinkedIn Ads is connected and has no analytics rows yet. It joins this tab when data arrives. ${charts.map((chart) => chart.coverage).filter(Boolean).join(" ")} Spend is weekly in the file, so the line is weeks, not days, and there is no ghost comparison series.`} />
      <section aria-label="The media book">
        <div className="score">
          <section className="kpis" aria-label="Paid totals">
            {([
              ["Cost", view.current.cost, view.previous?.cost, paidMoney],
              ["Clicks", view.current.clicks, view.previous?.clicks, (value: number) => value.toLocaleString("en-US")],
              ["Impressions", view.current.impressions, view.previous?.impressions, (value: number) => value.toLocaleString("en-US")],
              ["Conversions", view.current.conversions, view.previous?.conversions, (value: number) => value.toLocaleString("en-US")],
            ] as const).map(([name, current, previous, format]) => (
              <article className="kpi" key={name}>
                <p className="kpi-name">{name}</p>
                <p className="kpi-value">{format(current)}</p>
                <p className={signedPct(current, previous).startsWith("-") ? "kpi-move down" : "kpi-move"}>{signedPct(current, previous) || view.label}</p>
              </article>
            ))}
          </section>
        </div>
      </section>
      <div className="question-grid">
        <figure className="chart">
          <figcaption>Spend over time</figcaption>
          <p className="chart-note">{labels.length ? `Points in the file: ${labels.join(", ")}.` : "No weekly points in this selection."} A daily line is not in the file, so this uses the weeks that are.</p>
          <SpendLines labels={labels} series={series} />
        </figure>
        <figure className="chart">
          <figcaption>Platform mix</figcaption>
          <ul className="mix">
            {platformIds.map((id, index) => (
              <li key={id}>
                <span className="source-name">{platformLabel[id]}</span>
                <span className="mix-track" aria-hidden="true"><span style={{ width: `${(platformCost[index] / costTotal) * 100}%` }} /></span>
                <strong>{paidMoney(platformCost[index])} · {Math.round((platformCost[index] / costTotal) * 100)}%</strong>
              </li>
            ))}
          </ul>
        </figure>
      </div>
      <figure className="chart pipeline-table">
        <figcaption>Rates board</figcaption>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr><th>Platform</th><th className="num">CTR</th><th className="num">Avg. CPC</th><th className="num">Conv. rate</th><th className="num">Cost per conv.</th></tr>
            </thead>
            <tbody>
              {rateRows.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td className="num">{row.ctr}</td>
                  <td className="num">{row.cpc}</td>
                  <td className="num">{row.rate}</td>
                  <td className="num">{row.conv}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
      {monthValue === 11 && ids.includes("pq") && selected ? (
        <section className="chart" aria-label="Campaign to pipeline" style={{ borderLeft: `3px solid ${color.warning}` }}>
          <div className="wire-panel-head">
            <h3>Campaign to pipeline</h3>
            <div className="wire-filters">
              <label>Campaign
                <select value={selected.id} onChange={(event) => setCampaignId(event.target.value)}>
                  {campaigns.map((item) => <option key={item.id} value={item.id}>{item.platform} · {item.name}</option>)}
                </select>
              </label>
              <Link href="/wire/pipeline">Open in Pipeline</Link>
            </div>
          </div>
          <div className="wire-funnel">
            <article><p className="kpi-value">{selected.impressions.toLocaleString("en-US")}</p><p className="name">Impressions</p></article>
            <article><p className="kpi-value">{selected.clicks.toLocaleString("en-US")}</p><p className="name">Clicks{selected.impressions ? ` · ${((selected.clicks / selected.impressions) * 100).toFixed(1)}% of impressions` : ""}</p></article>
            <article><p className="kpi-value">{selected.contacts.toLocaleString("en-US")}</p><p className="name">HubSpot contacts on campaign</p></article>
            <article><p className="kpi-value">{selected.deals.toLocaleString("en-US")}</p><p className="name">Contacts with a deal</p></article>
          </div>
          <p className="wire-note">The click and the deal share a campaign. This does not claim the click created the deal. Shown when the month has a campaign-to-contact match.</p>
        </section>
      ) : (
        <p className="wire-note">Campaign to pipeline is shown when the month has a campaign-to-contact match. That match is on file for November.</p>
      )}
      <figure className="chart pipeline-table">
        <figcaption>Campaigns</figcaption>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                <th>Campaign</th><th>Platform</th><th className="num">Cost</th><th className="num">Share of platform</th><th className="num">Clicks</th><th className="num">CTR</th><th className="num">Conv.</th><th className="num">Cost / conv.</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const platformSpend = rows.filter((item) => item.platform === row.platform).reduce((sum, item) => sum + item.spend, 0);
                return (
                  <tr key={`${row.platform}-${row.name}`}>
                    <td>{row.name}</td>
                    <td>{platformLabel[row.platform]}</td>
                    <td className="num">{paidMoney(row.spend)}</td>
                    <td className="num">{platformSpend ? <><i className="share" style={{ width: `${Math.max(8, Math.round((row.spend / platformSpend) * 72))}px` }} />{Math.round((row.spend / platformSpend) * 100)}%</> : "—"}</td>
                    <td className="num">{row.clicks.toLocaleString("en-US")}</td>
                    <td className="num">{row.ctr}</td>
                    <td className="num">{row.quotes.toLocaleString("en-US")}</td>
                    <td className="num">{row.quotes ? paidMoney(row.costPerQuote) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </figure>
    </div>
  );
}

function SpendLines({ labels, series }: { labels: string[]; series: { name: string; color: string; values: number[] }[] }) {
  if (!labels.length) return null;
  const width = 640;
  const height = 180;
  const pad = 16;
  const peak = Math.max(1, ...series.flatMap((item) => item.values));
  const x = (index: number) => (labels.length === 1 ? width / 2 : pad + (index * (width - pad * 2)) / (labels.length - 1));
  const y = (value: number) => pad + (1 - value / peak) * (height - pad * 2);
  return (
    <svg className="spend-line" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Spend over time">
      {series.map((item, seriesIndex) => {
        const path = item.values.map((value, index) => `${index === 0 ? "M" : "L"}${x(index)} ${y(value)}`).join(" ");
        const ink = [color.teal700, color.teal400, color.warning][seriesIndex] ?? color.teal700;
        return <path key={item.name} d={path} fill="none" stroke={ink} strokeWidth="2" />;
      })}
    </svg>
  );
}
