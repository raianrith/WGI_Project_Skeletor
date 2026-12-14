"use client";

import Link from "next/link";
import {
  clientBars,
  monthLabels,
  paidMonthRows,
  sourceBars,
  summarySections,
  type BarPoint,
  type SectionId,
} from "@/lib/categories";
import { useAudience } from "@/lib/audience";
import { centsChange, change, countChange, divide, formatCents, formatPercent, percentChange, slice, windowMeta } from "@/lib/history";
import { usePeriod } from "@/lib/period";
import { money, type ClientId } from "@/lib/sample";
import { color } from "@/styles/tokens";
import { SourceLogo } from "./source-logo";

export function Home() {
  const { audience, client, clientId } = useAudience();
  const { window } = usePeriod();
  const strategist = audience === "strategist";
  const meta = windowMeta(window, strategist ? undefined : clientId);

  return (
    <>
      <h2>{strategist ? "The Book, In Five Parts" : `${client.name}, In Five Parts`}</h2>
      <p className="lede">
        {strategist
          ? `${meta.current} against ${meta.previous}. Each part is a chart. Ice is this period, quiet is the previous one. Apex Heat Systems and Northline Composites are stand-ins.`
          : `${meta.current} against ${meta.previous}. Paid media is from the warehouse. The other sections are still sample figures.`}
      </p>
      <nav className="filters section-jump" aria-label="Summary sections">
        {summarySections.map((section) => (
          <a key={section.id} href={`#${section.id}`}>
            {section.title}
          </a>
        ))}
      </nav>
      {summarySections.map((section) => (
        <section key={section.id} id={section.id} className="summary-section">
          <h2>{section.title}</h2>
          <p className="lede">
            {section.lede} <Link href={section.href}>{section.link}</Link>
          </p>
          <SectionChart section={section.id} />
        </section>
      ))}
    </>
  );
}

function SectionChart({ section }: { section: SectionId }) {
  const { audience, client, clientId } = useAudience();
  const { window } = usePeriod();
  const strategist = audience === "strategist";
  const meta = windowMeta(window, strategist ? undefined : clientId);
  const trend = section === "paid" && window === "half";

  return (
    <figure className="chart">
      {trend && !strategist ? null : <PeriodKey current={meta.current} previous={meta.previous} />}
      {strategist ? (
        <>
          <p className="chart-title">Every Sample Client</p>
          <Bars rows={clientBars(window, section)} scale="shared" />
        </>
      ) : null}
      {trend ? (
        <>
          <p className="chart-title">{client.name}, June Through November</p>
          <MonthLines clientId={clientId} />
        </>
      ) : (
        <>
          <p className="chart-title">{strategist ? `${client.name}, By Source` : "By Source"}</p>
          <Bars rows={sourceBars(clientId, window, section)} scale={section === "paid" ? "shared" : "own"} />
        </>
      )}
    </figure>
  );
}

function PeriodKey({ current, previous }: { current: string; previous: string }) {
  return (
    <ul className="legend">
      <li>
        <span className="swatch" style={{ background: color.teal300 }} />
        {current}
      </li>
      <li>
        <span className="swatch" style={{ background: color.textMuted }} />
        {previous}
      </li>
    </ul>
  );
}

function Bars({ rows, scale }: { rows: BarPoint[]; scale: "shared" | "own" }) {
  const sharedMax = Math.max(...rows.flatMap((row) => [row.current, row.previous]), 1);
  return (
    <ul className="bars">
      {rows.map((row) => {
        const max = scale === "shared" ? sharedMax : Math.max(row.current, row.previous, 1);
        const delta = row.money ? change(row.current, row.previous) : countChange(row.current, row.previous);
        const format = row.money ? money : (value: number) => value.toLocaleString("en-US");
        return (
          <li key={row.label} className={row.hold ? "held" : undefined}>
            <div className="bar-name">
              <span className="source-name">
                <SourceLogo name={row.label} />
                {row.label}
              </span>
              {row.note ? <span className="field">{row.note}</span> : null}
            </div>
            <div className="bar-track" aria-hidden="true">
              <span className="bar now" style={{ width: `${(row.current / max) * 100}%` }} />
              <span className="bar prev" style={{ width: `${(row.previous / max) * 100}%` }} />
            </div>
            <div className="bar-value">
              <strong>{format(row.current)}</strong>
              <span>{format(row.previous)}</span>
              <span>{delta}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MonthLines({ clientId }: { clientId: ClientId }) {
  const rows = paidMonthRows(clientId);
  const series = rows.map((row, index) => ({
    name: row.source.split(" · ")[0],
    values: row.values,
    color: [color.teal500, color.teal700, color.teal300][index] ?? color.teal500,
  }));
  const width = 720;
  const height = 220;
  const pad = 36;
  const max = Math.max(...series.flatMap((item) => item.values), 1);
  const x = (index: number) => pad + (index * (width - pad * 2)) / (monthLabels.length - 1);
  const y = (value: number) => height - pad - (value / max) * (height - pad * 2);
  return (
    <>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly Cost By Source, June Through November">
        {[0, max / 2, max].map((tick) => (
          <g key={tick}>
            <line x1={pad} x2={width - 8} y1={y(tick)} y2={y(tick)} stroke="var(--plot)" strokeOpacity="0.12" />
            <text x={0} y={y(tick) + 4} fontSize="12" fill="var(--quiet)">
              {tick === 0 ? "0" : `${Math.round(tick / 1000)}k`}
            </text>
          </g>
        ))}
        {series.map((item) => (
          <path
            key={item.name}
            d={item.values.map((value, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(value)}`).join(" ")}
            fill="none"
            stroke={item.color}
            strokeWidth="2.5"
          />
        ))}
        {monthLabels.map((label, index) => (
          <text key={label} x={x(index)} y={height - 8} fontSize="12" textAnchor="middle" fill="var(--quiet)">
            {label}
          </text>
        ))}
      </svg>
      <ul className="legend">
        {series.map((item) => (
          <li key={item.name}>
            <SourceLogo name={item.name} />
            <span className="swatch" style={{ background: item.color }} />
            {item.name}
          </li>
        ))}
      </ul>
    </>
  );
}

export function metricRows(client: ClientId, window: ReturnType<typeof usePeriod>["window"]) {
  const now = slice(client, window, "current");
  const then = slice(client, window, "previous");
  const held = client === "northline";
  return [
    line("Cost", "Google Ads · Cost, plus LinkedIn Ads and Microsoft Advertising", money(now.cost), money(then.cost), change(now.cost, then.cost)),
    line("Clicks", "Google Ads · Clicks, Plus LinkedIn Ads And Microsoft Advertising", now.clicks.toLocaleString("en-US"), then.clicks.toLocaleString("en-US"), countChange(now.clicks, then.clicks)),
    line("Impressions", "Google Ads · Impressions, Plus LinkedIn Ads And Microsoft Advertising", now.impressions.toLocaleString("en-US"), then.impressions.toLocaleString("en-US"), countChange(now.impressions, then.impressions)),
    line("Conversions", "Google Ads · Conversions, Plus LinkedIn Ads And Microsoft Advertising", String(now.conversions), String(then.conversions), countChange(now.conversions, then.conversions)),
    line("CTR", "Google Ads · CTR, Plus LinkedIn Ads And Microsoft Advertising", formatPercent(divide(now.clicks, now.impressions)), formatPercent(divide(then.clicks, then.impressions)), percentChange(divide(now.clicks, now.impressions), divide(then.clicks, then.impressions))),
    line("Average CPC", "Google Ads · Average CPC, Plus LinkedIn Ads And Microsoft Advertising", formatCents(divide(now.cost, now.clicks)), formatCents(divide(then.cost, then.clicks)), centsChange(divide(now.cost, now.clicks), divide(then.cost, then.clicks))),
    line("Conversion Rate", "Google Ads · Conversion Rate, Plus LinkedIn Ads And Microsoft Advertising", formatPercent(divide(now.conversions, now.clicks)), formatPercent(divide(then.conversions, then.clicks)), percentChange(divide(now.conversions, now.clicks), divide(then.conversions, then.clicks))),
    line("Cost / Conversion", "Google Ads · Cost Per Conversion, Plus LinkedIn Ads And Microsoft Advertising", formatCents(divide(now.cost, now.conversions)), formatCents(divide(then.cost, then.conversions)), centsChange(divide(now.cost, now.conversions), divide(then.cost, then.conversions))),
    line("Sessions", "Google Analytics 4 · Sessions", now.sessions.toLocaleString("en-US"), then.sessions.toLocaleString("en-US"), countChange(now.sessions, then.sessions)),
    line("Active Users", "Google Analytics 4 · Active Users", now.activeUsers.toLocaleString("en-US"), then.activeUsers.toLocaleString("en-US"), countChange(now.activeUsers, then.activeUsers)),
    line("Search Clicks", "Google Search Console · Clicks", now.gscClicks.toLocaleString("en-US"), then.gscClicks.toLocaleString("en-US"), countChange(now.gscClicks, then.gscClicks)),
    line("Average Position", "Google Search Console · Average Position", now.gscPosition, then.gscPosition, "—"),
    line("Impression Count", "LinkedIn Pages (organic) · Impression Count", now.impressionCount.toLocaleString("en-US"), then.impressionCount.toLocaleString("en-US"), countChange(now.impressionCount, then.impressionCount)),
    line("Organic Follower Count", "LinkedIn Pages (organic) · Organic Follower Count", now.followers.toLocaleString("en-US"), then.followers.toLocaleString("en-US"), countChange(now.followers, then.followers)),
    line("Number Of Open Deals", "HubSpot · Number Of Open Deals", String(now.openDeals), String(then.openDeals), countChange(now.openDeals, then.openDeals), held),
    line("Total Open Deal Value", "HubSpot · Total Open Deal Value", money(now.openDealValue), money(then.openDealValue), change(now.openDealValue, then.openDealValue), held),
    line("New Contacts First Touch", "HubSpot · New Contacts First Touch", String(now.newContacts), String(then.newContacts), countChange(now.newContacts, then.newContacts), held),
  ];
}

function line(
  name: string,
  source: string,
  current: string,
  previous: string,
  delta: string,
  hold?: boolean,
) {
  return { name, source, current, previous, delta, hold };
}
