"use client";

import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronDown, Lightbulb } from "lucide-react";
import { useAudience } from "@/lib/audience";
import { useDashboardPeriod } from "@/lib/dashboard-period";
import { novemberCampaignAttribution, novemberPlatformAttribution, octoberGoogleCrm, rollupAttribution } from "@/lib/paid/crm-money";
import { deltaTone, paidDeltaSense, percentDelta, type DeltaSense } from "@/lib/paid/delta";
import { paidInsights, type InsightFocus } from "@/lib/paid/insights";
import { pqIsoWeeks } from "@/lib/paid/iso-weeks";
import { novemberFunnels, type FunnelCampaign } from "@/lib/paid-funnel";
import {
  monthName,
  paidMoney,
  paidSpanReport,
  paidTrendWeeks,
  platformLabel,
  type PaidPlatformId,
  type PaidSpanMetric,
  type PaidSpanReport,
} from "@/lib/paid";
import { divide, formatCents, formatPercent } from "@/lib/history";
import { fileBounds } from "@/lib/file-bounds";
import { barStagger, duration, easeInOut, easeOut, stagger } from "@/lib/motion";
import { clients, type ClientId } from "@/lib/sample";
import { barSlot, compactCurrency, niceTicks } from "./ui/chart-axis";
import { Card } from "./ui/card";
import { DeltaPill } from "./ui/delta-pill";
import { SourceLogo } from "./source-logo";
import "./paid-demand.css";

const seriesColor: Record<PaidPlatformId, string> = {
  google: "#4285F4",
  linkedin: "#0A66C2",
  microsoft: "#2B8C82",
};

const stageColor: Record<string, string> = {
  Opportunity: "#17534D",
  "Sales Qualified Lead": "#55B3A7",
  "Stage unknown": "#D0D5DD",
};

type SortKey = "name" | "cost" | "clicks" | "ctr" | "cpc" | "conversions" | "rate" | "costPer" | "contacts" | "deals" | "pipeline" | "won";

type CampaignRow = {
  key: string;
  platform: PaidPlatformId;
  name: string;
  spend: number;
  clicks: number;
  impressions: number;
  conversions: number;
  contacts: number | null;
  deals: number | null;
  pipeline: number | null;
  won: number | null;
  funnel: FunnelCampaign | null;
};

export function PaidDemand() {
  const { client, clientId, scope, allowed } = useAudience();
  const period = useDashboardPeriod();
  const viewingAll = scope === "all";
  const listed = viewingAll ? allowed.filter((id) => !clients[id].standIn) : [clientId];
  const dataIds = (listed.length ? listed : [clientId]) as ClientId[];
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "cost", dir: "desc" });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [focus, setFocus] = useState<InsightFocus | null>(null);
  const [pulse, setPulse] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const titleId = useId();

  const reports = dataIds.map((id) => paidSpanReport(id, period.current, period.previous, period.platforms, period.grain));
  const report = combineReports(reports);
  const showCrm = dataIds.includes("pq") && period.current.from === "2026-11-01" && period.current.to === "2026-11-30";
  const funnels = showCrm ? novemberFunnels.filter((item) => period.platforms.includes(item.id)) : [];
  const rows = campaignRows(report, funnels);
  const visible = report.platforms.filter((item) => item.current.cost > 0 || item.previous != null || funnelTotals(funnels, item.id).contacts > 0);
  const fresh = visible.filter((item) => hasActivity(item.current) && !item.previousMetric);
  const comparable = visible.filter((item) => item.previousMetric);
  const moneyIds = period.platforms.filter((id): id is "google" | "microsoft" => id === "google" || id === "microsoft");
  const funnelCrm = sumFunnels(funnels);
  const attributed = rollupAttribution(showCrm ? moneyIds : []);
  const crm = { contacts: funnelCrm.contacts, deals: showCrm ? attributed.contactsWithDeal : funnelCrm.deals };
  const likeNow = sumSide(comparable, "current");
  const likeThen = sumSide(comparable, "previous");
  const insights = paidInsights(
    visible.map((item) => {
      const totals = funnelTotals(funnels, item.id);
      return {
        id: item.id,
        label: item.label,
        cost: item.current.cost,
        conversions: item.current.conversions ?? 0,
        contacts: totals.contacts,
        contactsWithDeal: showCrm && (item.id === "google" || item.id === "microsoft") ? novemberPlatformAttribution[item.id].contactsWithDeal : totals.deals,
      };
    }),
    rows.map((row) => ({ platform: row.platform, name: row.name, spend: row.spend, conversions: row.conversions })),
  );
  const weeks = trendWeeks(dataIds, period.platforms);
  const pickedRow = rows.find((row) => row.key === picked) ?? null;

  useEffect(() => {
    if (!picked) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPicked(null);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [picked]);

  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no figures here.</p>;
  }

  const now = report.current;
  const clicks = now.clicks;
  const impressions = now.impressions;
  const conversions = now.conversions;
  const ctr = clicks != null && impressions != null ? divide(clicks, impressions) : null;
  const convRate = clicks != null && conversions != null ? divide(conversions, clicks) : null;
  const dealRate = crm.contacts > 0 ? crm.deals / crm.contacts : null;
  const pipelineNow = showCrm ? attributed.open : null;
  const wonNow = showCrm ? attributed.won : null;
  const googleOn = showCrm && comparable.some((item) => item.id === "google");
  const googleCrm = funnelTotals(funnels, "google");
  const googleDeals = showCrm ? novemberPlatformAttribution.google.contactsWithDeal : googleCrm.deals;
  const contactDelta = googleOn ? percentDelta(googleCrm.contacts, octoberGoogleCrm.contacts) : null;
  const dealDelta = googleOn ? percentDelta(googleDeals, octoberGoogleCrm.deals) : null;
  const pipelineDelta = googleOn ? percentDelta(novemberPlatformAttribution.google.open, octoberGoogleCrm.open) : null;
  const wonDelta = googleOn ? percentDelta(novemberPlatformAttribution.google.won, octoberGoogleCrm.won) : null;
  const cpc = clicks ? now.cost / clicks : null;
  const avgDeal = showCrm && crm.deals && pipelineNow != null ? pipelineNow / crm.deals : null;
  const perConversion = conversions ? now.cost / conversions : null;
  const perDeal = showCrm && crm.deals ? now.cost / crm.deals : null;
  const pipelinePerDollar = pipelineNow != null && now.cost ? Math.round(pipelineNow / now.cost) : null;
  const added = freshNote(fresh.map((item) => item.label), addedWhen(period.current));

  return (
    <div className="paid-demand">
      <PaidSection index={0} label="What paid produced" title="What paid produced">
        <div className="paid-summary">
          <Card>
            <div className="paid-band">
              <p className="paid-band-label">In the ad platforms</p>
              <div className="paid-band-grid">
                <SummaryStat label="Spend" amount={now.cost} format={paidMoney} delta={percentDelta(likeNow.cost, likeThen.cost)} sense={paidDeltaSense.cost} band={0} />
                <SummaryStat label="Clicks" amount={clicks} format={(value) => count(Math.round(value))} delta={percentDelta(likeNow.clicks, likeThen.clicks)} sense={paidDeltaSense.clicks} rate={cpc == null ? "" : `${formatCents(cpc)} per click`} band={0} />
                <SummaryStat label="Conversions" amount={conversions} format={(value) => count(Math.round(value))} delta={percentDelta(likeNow.conversions, likeThen.conversions)} sense={paidDeltaSense.conversions} rate={convRate == null ? "" : `${(convRate * 100).toFixed(1)}% of clicks`} band={0} />
              </div>
            </div>
            <div className="paid-band">
              <p className="paid-band-label">In HubSpot</p>
              <div className="paid-band-grid">
                <SummaryStat label="Contacts" amount={showCrm ? crm.contacts : null} format={(value) => count(Math.round(value))} delta={contactDelta} sense={paidDeltaSense.contacts} band={1} />
                <SummaryStat label="With a deal" amount={showCrm ? crm.deals : null} format={(value) => count(Math.round(value))} delta={dealDelta} sense={paidDeltaSense.contactsWithDeal} rate={dealRate == null ? "" : `${(dealRate * 100).toFixed(1)}% of contacts`} band={1} />
                <SummaryStat label="Pipeline after click" amount={pipelineNow} format={summaryMoney} title={pipelineNow != null && Math.abs(pipelineNow) >= 100_000 ? paidMoney(pipelineNow) : undefined} delta={pipelineDelta} sense={paidDeltaSense.pipeline} rate={avgDeal == null ? "" : `${averageDeal(avgDeal)} avg per deal`} band={1} />
                <SummaryStat label="Closed-won" amount={wonNow} format={summaryMoney} title={wonNow != null && Math.abs(wonNow) >= 100_000 ? paidMoney(wonNow) : undefined} delta={wonDelta} sense={paidDeltaSense.won} band={1} />
              </div>
            </div>
            <div className="paid-band paid-efficiency">
              <p>
                <strong>{perConversion == null ? "—" : paidMoney(perConversion)}</strong> per conversion
                <span aria-hidden="true">·</span>
                <strong>{perDeal == null ? "—" : paidMoney(perDeal)}</strong> per contact with a deal
                <span aria-hidden="true">·</span>
                <strong>{pipelinePerDollar == null ? "—" : paidMoney(pipelinePerDollar)}</strong> pipeline per $1 spent
              </p>
            </div>
          </Card>
        </div>
        {added ? <p className="paid-change-note">{added}</p> : null}
      </PaidSection>

      {insights.length ? (
        <PaidSection index={1} label="Insights" title="" hold>
        <div className="paid-insights" aria-label="Insights">
          {insights.map((item) => (
            <Card key={item.id}>
              <button
                type="button"
                className="paid-insight"
                onMouseEnter={() => setFocus(item.focus)}
                onMouseLeave={() => setFocus(null)}
                onFocus={() => setFocus(item.focus)}
                onBlur={() => setFocus(null)}
                onClick={() => revealInsight(item.focus, setPulse)}
              >
                <Lightbulb size={16} aria-hidden="true" />
                <span>{item.text}</span>
              </button>
            </Card>
          ))}
        </div>
        </PaidSection>
      ) : null}

      <PaidSection index={2} label="Platform comparison" title="Platform comparison">
        <Card>
          <Comparison platforms={visible} showTotal={visible.length > 1} showCrm={showCrm} funnels={funnels} likeNow={likeNow} likeThen={likeThen} all={now} focus={focus} freshWhen={addedWhen(period.current)} />
        </Card>
      </PaidSection>

      <PaidSection index={3} label="Spend trend" title="Spend trend">
        <Card>
          <Trend weeks={weeks} platforms={visible.map((item) => item.id)} span={period.current} clients={dataIds} />
        </Card>
      </PaidSection>

      <PaidSection index={4} label="Campaigns" title="Campaigns">
        <Card footer={<p className="paid-foot">Contacts matched to campaigns by HubSpot ad interaction. A contact who interacted with multiple campaigns counts on each.</p>}>
          <CampaignTable
            rows={rows}
            sort={sort}
            openGroups={openGroups}
            onSort={(key) => setSort((current) => current.key === key ? { key, dir: current.dir === "desc" ? "asc" : "desc" } : { key, dir: key === "name" ? "asc" : "desc" })}
            onToggle={(id) => setOpenGroups((current) => ({ ...current, [id]: current[id] === false }))}
            onOpen={setPicked}
            focus={focus}
            pulse={pulse}
          />
        </Card>
      </PaidSection>

      <details className="paid-about">
        <summary>About this data</summary>
        <div>
          <p>Each week starts on Monday and runs through Sunday, including when that week crosses a month. The week of Sep 28 includes Oct 1–4. The week of Oct 26 includes Nov 1. The week of Nov 30 includes Dec 1–6. The cost-per-conversion line is that week’s spend divided by that week’s conversions. A week with no conversions has a gap in the line.</p>
          <p>Contacts are HubSpot people with an ad interaction that month, counted on every campaign they touched. Stage unknown means that person is not among the 450 HubSpot contacts synced for October 4 through December 7. Open, won, and lost are the deal counts on the contact. Status blank means the contact has a deal and those three counts are empty. This does not mean the deal started from the click.</p>
          <p>Pipeline after click is the sum of amount in home currency on associated deals that are still open. Closed-won is the same sum where the deal is won. A deal linked to more than one contact or campaign is counted once. $0 means the join succeeded and the sum is zero. Pipeline includes deals created after the contact's first ad interaction. Deals that already existed before the click are excluded.</p>
          <p>Change compares only platforms that have results in both periods. A platform showing up for the first time is marked New and left out of the total change. The total change is labeled with the platforms it includes.</p>
        </div>
      </details>

      <AnimatePresence>
        {pickedRow ? (
          <Fragment key={pickedRow.key}>
            <motion.button type="button" className="paid-backdrop" aria-label="Close campaign details" onClick={() => setPicked(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? duration.fast : duration.base }} />
            <motion.aside className="paid-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} initial={reduced ? { opacity: 0 } : { x: "100%" }} animate={reduced ? { opacity: 1 } : { x: 0 }} exit={reduced ? { opacity: 0 } : { x: "100%" }} transition={{ duration: reduced ? duration.fast : duration.base, ease: easeOut }}>
              <header>
                <div>
                  <h2 id={titleId}>{pickedRow.name}</h2>
                  <p className="paid-note">{platformLabel[pickedRow.platform]}</p>
                </div>
                <button type="button" className="paid-close" onClick={() => setPicked(null)}>Close</button>
              </header>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 0.08, duration: reduced ? duration.fast : duration.base }}>
                <CampaignDrawer row={pickedRow} />
              </motion.div>
            </motion.aside>
          </Fragment>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Comparison({
  platforms,
  showTotal,
  showCrm,
  funnels,
  likeNow,
  likeThen,
  all,
  focus,
  freshWhen,
}: {
  platforms: PaidSpanReport["platforms"];
  showTotal: boolean;
  showCrm: boolean;
  funnels: typeof novemberFunnels;
  likeNow: PaidSpanMetric;
  likeThen: PaidSpanMetric | null;
  all: PaidSpanMetric;
  focus: InsightFocus | null;
  freshWhen: string;
}) {
  const columns = platforms.map((item) => ({
    id: item.id,
    label: item.label,
    fresh: hasActivity(item.current) && !item.previousMetric,
    current: item.current,
    previous: item.previousMetric,
    crm: platformCrm(funnels, item.id, showCrm),
    prior: showCrm && item.id === "google" ? octoberPrior() : null,
  }));
  const summedCrm = sumCrm(columns.map((column) => column.crm));
  const rolled = rollupAttribution(columns.flatMap((column) => column.id === "google" || column.id === "microsoft" ? [column.id] : []));
  const totalCrm = showCrm ? { ...summedCrm, deals: rolled.contactsWithDeal, open: rolled.open, won: rolled.won } : summedCrm;
  const likeColumns = columns.filter((column) => !column.fresh);
  const likeCrm = sumCrm(likeColumns.map((column) => column.crm));
  const likePrior = sumCrm(likeColumns.map((column) => column.prior).filter((item): item is Crm => Boolean(item)));
  const scope = columns.some((column) => column.fresh) && likeColumns.length ? `${likeColumns.map((column) => shortPlatform(column.label)).join(" and ")} only` : "";
  const rows = metricRows(showCrm);
  let group = "";
  return (
    <table className="paid-compare">
      <colgroup>
        <col className="paid-metric-col" />
        {columns.map((column) => <col key={column.id} />)}
        {showTotal ? <col /> : null}
      </colgroup>
      <thead>
        <tr>
          <th scope="col" />
          {columns.map((column) => (
            <th key={column.id} scope="col" className={focus?.platforms.includes(column.id) ? "is-related" : undefined}>
              <span className="paid-head">
                <SourceLogo name={column.label} />
                {column.label}
                {column.fresh ? <span className="ui-delta neutral">New in {freshWhen}</span> : null}
              </span>
            </th>
          ))}
          {showTotal ? (
            <th scope="col">
              <span className="paid-head-stack">
                Total
                {scope ? <span className="paid-head-note">Change: {scope}</span> : null}
                {showCrm ? <span className="paid-head-note">Deals touched by both platforms counted once.</span> : null}
              </span>
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => {
          const header = row.group !== group;
          group = row.group;
          const platformValues = columns.map((column) => ({ id: column.id, value: row.pick(column.current, column.previous, column.crm) }));
          const best = row.efficiency ? bestId(platformValues, row.sense) : null;
          const totalCurrent = row.total(all, likeNow, totalCrm, "current");
          const totalPrevious = row.total(all, likeThen, likePrior, "previous");
          return (
            <Fragment key={row.id}>
              {header ? (
                <tr className="paid-group">
                  <td colSpan={columns.length + (showTotal ? 2 : 1)}>{row.group}</td>
                </tr>
              ) : null}
              <tr>
                <th className="paid-label" scope="row">{row.label}</th>
                {columns.map((column) => {
                  const current = row.pick(column.current, column.previous, column.crm);
                  const previous = column.fresh ? null : row.pickPrevious(column.previous, column.prior);
                  return (
                    <td key={column.id} className={focus?.platforms.includes(column.id) ? "is-related" : undefined}>
                      <MetricCell
                        value={row.format(current)}
                        delta={column.fresh ? null : percentDelta(current, previous)}
                        sense={row.sense}
                        fresh={false}
                        versus={column.fresh || previous == null ? "" : `vs ${row.format(previous)}`}
                        best={best === column.id}
                        dotDelay={rowIndex * stagger}
                      />
                    </td>
                  );
                })}
                {showTotal ? (
                  <td>
                    <MetricCell
                      value={row.format(totalCurrent)}
                      delta={percentDelta(row.deltaCurrent(likeNow, likeCrm), row.deltaPrevious(likeThen, likePrior))}
                      sense={row.sense}
                      fresh={false}
                      versus={totalPrevious == null ? "" : `vs ${row.format(totalPrevious)}`}
                      best={false}
                    />
                  </td>
                ) : null}
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

function MetricCell({ value, delta, sense, versus, best, dotDelay = 0 }: { value: string; delta: number | null; sense: DeltaSense; fresh: boolean; versus: string; best: boolean; dotDelay?: number }) {
  const compared = delta != null;
  return (
    <div className="paid-cell">
      {best ? <motion.i className="paid-dot" aria-label="Better value" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: duration.base, delay: dotDelay, ease: easeOut }} style={{ transformOrigin: "center" }} /> : null}
      <strong>{value}</strong>
      {compared ? <DeltaPill value={delta} sense={sense} /> : null}
      {compared && versus ? <span className="paid-vs">{versus}</span> : null}
    </div>
  );
}

function Trend({ weeks, platforms, span }: { weeks: TrendWeek[]; platforms: PaidPlatformId[]; span: { from: string; to: string }; clients: ClientId[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const calm = reduced !== false;
  const firstPaint = useRef(true);
  const hatchId = `paid-hatch-${useId().replace(/:/g, "")}`;
  const order = (["google", "microsoft", "linkedin"] as PaidPlatformId[]).filter((id) => platforms.includes(id));
  const rates = weeks.map((week) => weekRate(week, order));
  const peak = Math.max(...weeks.map((week) => order.reduce((sum, id) => sum + (week.costs[id] ?? 0), 0)), 0);
  const ratePeak = Math.max(...rates.filter((value): value is number => value != null), 0);
  const { ticks, scale } = axisCeiling(peak);
  const { ticks: rateTicks, scale: rateScale } = axisCeiling(ratePeak || 1);
  const width = 920;
  const height = 280;
  const left = 48;
  const right = 56;
  const top = 16;
  const bottom = 36;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const opening = firstPaint.current && reduced === false;
  useEffect(() => { firstPaint.current = false; }, []);
  const active = hover != null ? weeks[hover] : null;
  const activeRate = hover != null ? rates[hover] : null;
  const slot = hover != null ? barSlot(hover, weeks.length, plotW) : null;

  return (
    <div className="paid-plot">
      <ul className="paid-legend">
        {order.map((id) => (
          <li key={id}><i className="paid-swatch" style={{ background: seriesColor[id] }} />{platformLabel[id]}</li>
        ))}
        <li><i className="paid-swatch line" />Cost per conversion</li>
      </ul>
      {weeks.length ? (
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Weekly spend, last 13 weeks">
          <defs>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
            </pattern>
          </defs>
          {ticks.map((tick) => {
            const y = top + plotH - (tick / scale) * plotH;
            return (
              <g key={tick}>
                <line x1={left} x2={width - right} y1={y} y2={y} stroke="#E6EAEE" />
                <text x={left - 8} y={y + 4} textAnchor="end">{compactCurrency(tick)}</text>
              </g>
            );
          })}
          {rateTicks.map((tick) => {
            const y = top + plotH - (tick / rateScale) * plotH;
            return <text key={`rate-${tick}`} x={width - right + 8} y={y + 4} textAnchor="start">{compactCurrency(tick)}</text>;
          })}
          {(() => {
            const flags = weeks.map((week) => week.from <= span.to && week.to >= span.from);
            const first = flags.indexOf(true);
            const last = flags.lastIndexOf(true);
            if (first < 0) return null;
            const start = barSlot(first, weeks.length, plotW);
            const end = barSlot(last, weeks.length, plotW);
            const shadeX = left + first * start.band;
            const shadeW = (last - first) * start.band + end.band;
            return (
              <motion.g initial={false} animate={{ x: shadeX }} transition={{ duration: reduced ? 0 : duration.base, ease: easeInOut }}>
                <motion.rect x={0} y={top} height={plotH} fill="rgba(16, 24, 40, 0.06)" initial={false} animate={{ width: shadeW }} transition={{ duration: reduced ? 0 : duration.base, ease: easeInOut }} />
              </motion.g>
            );
          })()}
          {weeks.map((week, index) => {
            const place = barSlot(index, weeks.length, plotW);
            let y = top + plotH;
            const dim = hover != null && hover !== index;
            return (
              <g key={week.from} opacity={dim ? 0.4 : 1} className={reduced ? undefined : "paid-week"}>
                {order.map((id) => {
                  const amount = week.costs[id] ?? 0;
                  const bar = (amount / scale) * plotH;
                  y -= bar;
                  const barY = y;
                  return (
                    <g key={id}>
                      {calm ? (
                        <rect x={left + place.x} y={barY} width={place.bar} height={bar} fill={seriesColor[id]} />
                      ) : (
                        <motion.rect
                          x={left + place.x}
                          width={place.bar}
                          fill={seriesColor[id]}
                          initial={opening ? { height: 0, y: top + plotH } : false}
                          animate={{ height: bar, y: barY }}
                          transition={{ duration: duration.base, delay: opening ? index * barStagger : 0, ease: easeOut }}
                        />
                      )}
                      {week.partial && bar > 0 ? <rect x={left + place.x} y={barY} width={place.bar} height={bar} fill={`url(#${hatchId})`} /> : null}
                    </g>
                  );
                })}
                <text x={left + place.labelX} y={height - 12} textAnchor="middle">{week.label}</text>
                <rect x={left + index * place.band} y={top} width={place.band} height={plotH} fill="transparent" onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)} />
              </g>
            );
          })}
          {rateSegments(rates).map((segment) => (
            <motion.polyline
              key={segment[0]}
              fill="none"
              stroke="#101828"
              strokeWidth="1.5"
              pathLength={1}
              strokeDasharray={1}
              initial={calm ? false : opening ? { strokeDashoffset: 1 } : false}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: calm ? 0 : duration.slow, delay: calm || !opening ? 0 : weeks.length * barStagger + duration.base, ease: easeInOut }}
              points={segment.map((index) => {
                const place = barSlot(index, weeks.length, plotW);
                const y = top + plotH - ((rates[index] ?? 0) / rateScale) * plotH;
                return `${left + place.labelX},${y}`;
              }).join(" ")}
            />
          ))}
          {rates.map((rate, index) => {
            if (rate == null) return null;
            const place = barSlot(index, weeks.length, plotW);
            const y = top + plotH - (rate / rateScale) * plotH;
            const partial = weeks[index].partial;
            const lineDelay = weeks.length * barStagger + duration.base;
            return (
              <motion.circle
                key={weeks[index].from}
                cx={left + place.labelX}
                cy={y}
                r="3.5"
                fill={partial ? "var(--bg-card)" : "#101828"}
                stroke="#101828"
                strokeWidth={partial ? 1.5 : 0}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                initial={calm ? false : opening ? { scale: 0 } : false}
                animate={{ scale: 1 }}
                transition={{ duration: calm ? 0 : duration.fast, delay: calm || !opening ? 0 : lineDelay + (index / Math.max(weeks.length - 1, 1)) * duration.slow, ease: easeOut }}
              />
            );
          })}
        </svg>
      ) : <p className="paid-note">No weekly spend in this range.</p>}
      {active && slot ? (
        <motion.div key={hover} className="paid-tip" style={{ left: `calc(${((left + slot.labelX) / width) * 100}% + 8px)`, top: 48 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: duration.fast }}>
          <strong>{active.note || `Week of ${active.label}`}</strong>
          {order.map((id) => <p key={id}>{platformLabel[id]} {paidMoney(active.costs[id] ?? 0)}</p>)}
          {activeRate != null ? <p>Cost per conversion {paidMoney(activeRate)}</p> : null}
        </motion.div>
      ) : null}
    </div>
  );
}

function CampaignTable({
  rows,
  sort,
  openGroups,
  onSort,
  onToggle,
  onOpen,
  focus,
  pulse,
}: {
  rows: CampaignRow[];
  sort: { key: SortKey; dir: "asc" | "desc" };
  openGroups: Record<string, boolean>;
  onSort: (key: SortKey) => void;
  onToggle: (id: string) => void;
  onOpen: (key: string) => void;
  focus: InsightFocus | null;
  pulse: string | null;
}) {
  const reduced = useReducedMotion();
  let rowIndex = 0;
  const headers: { key: SortKey; label: string }[] = [
    { key: "name", label: "Campaign" },
    { key: "cost", label: "Cost" },
    { key: "clicks", label: "Clicks" },
    { key: "ctr", label: "CTR" },
    { key: "cpc", label: "CPC" },
    { key: "conversions", label: "Conversions" },
    { key: "rate", label: "Conv. rate" },
    { key: "costPer", label: "Cost/conv" },
    { key: "contacts", label: "Contacts" },
    { key: "deals", label: "With a deal" },
    { key: "pipeline", label: "Pipeline after click" },
    { key: "won", label: "Won $" },
  ];
  const groups = (["google", "microsoft", "linkedin"] as PaidPlatformId[])
    .map((id) => ({ id, rows: rows.filter((row) => row.platform === id).sort((left, right) => compareRows(left, right, sort)) }))
    .filter((group) => group.rows.length);
  const best = new Set<string>();
  for (const group of groups) {
    const priced = group.rows.filter((row) => row.conversions > 0 && row.spend > 0);
    const winner = priced.reduce<CampaignRow | null>((low, row) => {
      const each = row.spend / row.conversions;
      if (!low) return row;
      return each < low.spend / low.conversions ? row : low;
    }, null);
    if (winner) best.add(winner.key);
  }
  if (!groups.length) return <p className="paid-note">No campaigns in this period.</p>;
  return (
    <div className="paid-table-wrap">
      <table className="paid-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header.key} scope="col" aria-sort={sort.key === header.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                <button type="button" className="paid-sort" onClick={() => onSort(header.key)}>
                  {header.label}
                  {sort.key === header.key ? sort.dir === "desc" ? <ArrowDown size={14} aria-hidden="true" /> : <ArrowUp size={14} aria-hidden="true" /> : null}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const open = openGroups[group.id] !== false;
            const spend = group.rows.reduce((sum, row) => sum + row.spend, 0);
            return (
              <Fragment key={group.id}>
                <tr className="paid-group-row">
                  <td>
                    <button type="button" className="paid-group-btn" aria-expanded={open} onClick={() => onToggle(group.id)}>
                      <motion.span animate={{ rotate: open ? 0 : -90 }} transition={{ duration: reduced ? 0 : duration.base, ease: easeOut }} style={{ display: "inline-flex" }}>
                        <ChevronDown size={16} aria-hidden="true" />
                      </motion.span>
                      <SourceLogo name={platformLabel[group.id]} />
                      {platformLabel[group.id]}
                    </button>
                  </td>
                  <td>{paidMoney(spend)}</td>
                  <td>{count(group.rows.reduce((sum, row) => sum + row.clicks, 0))}</td>
                  <td>{formatPercent(divide(group.rows.reduce((sum, row) => sum + row.clicks, 0), group.rows.reduce((sum, row) => sum + row.impressions, 0)))}</td>
                  <td>{formatCents(divide(spend, group.rows.reduce((sum, row) => sum + row.clicks, 0)))}</td>
                  <td>{count(group.rows.reduce((sum, row) => sum + row.conversions, 0))}</td>
                  <td>{formatPercent(divide(group.rows.reduce((sum, row) => sum + row.conversions, 0), group.rows.reduce((sum, row) => sum + row.clicks, 0)))}</td>
                  <td>{formatCents(divide(spend, group.rows.reduce((sum, row) => sum + row.conversions, 0)))}</td>
                  <td>{sumNullable(group.rows.map((row) => row.contacts))}</td>
                  <td>{platformSubtotal(group.id, group.rows, "deals")}</td>
                  <td>{platformSubtotal(group.id, group.rows, "pipeline")}</td>
                  <td>{platformSubtotal(group.id, group.rows, "won")}</td>
                </tr>
                {open ? group.rows.map((row) => {
                  const share = spend ? Math.round((row.spend / spend) * 100) : 0;
                  const index = rowIndex;
                  rowIndex += 1;
                  const rowKey = `${row.platform}:${row.name}`;
                  const classes = ["paid-campaign", rowRelated(focus, row.platform, row.name) ? "is-related" : "", pulse === rowKey ? "is-pulse" : ""].filter(Boolean).join(" ");
                  return (
                    <motion.tr layout key={row.key} className={classes} data-paid-row={rowKey} tabIndex={0} onClick={() => onOpen(row.key)} onKeyDown={(event) => { if (event.key === "Enter") onOpen(row.key); }} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ layout: { duration: reduced ? 0 : duration.base, ease: easeOut }, opacity: { duration: reduced ? duration.fast : duration.base, delay: reduced ? 0 : Math.min(index * stagger, 0.4) } }}>
                      <td>
                        <div className="paid-name">
                          <span className="paid-name-line">
                            {row.name}
                            {row.spend >= 200 && row.conversions === 0 ? <span className="paid-flag warn">No conversions</span> : null}
                            {best.has(row.key) ? <span className="paid-flag best">Top cost/conv</span> : null}
                          </span>
                          <span className="paid-share"><i><motion.span style={{ width: `${share}%`, background: seriesColor[row.platform], transformOrigin: "left center" }} initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduced ? 0 : duration.base, delay: reduced ? 0 : Math.min(index * stagger, 0.4) + duration.base, ease: easeOut }} /></i>{share}% of platform spend</span>
                        </div>
                      </td>
                      <td>{paidMoney(row.spend)}</td>
                      <td>{count(row.clicks)}</td>
                      <td>{formatPercent(divide(row.clicks, row.impressions))}</td>
                      <td>{row.clicks ? formatCents(row.spend / row.clicks) : "—"}</td>
                      <td>{count(row.conversions)}</td>
                      <td>{formatPercent(divide(row.conversions, row.clicks))}</td>
                      <td>{row.conversions ? formatCents(row.spend / row.conversions) : "—"}</td>
                      <td>{row.contacts == null ? "—" : count(row.contacts)}</td>
                      <td>{row.deals == null ? "—" : count(row.deals)}</td>
                      <td>{moneyOrDash(row.pipeline)}</td>
                      <td>{moneyOrDash(row.won)}</td>
                    </motion.tr>
                  );
                }) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CampaignDrawer({ row }: { row: CampaignRow }) {
  const funnel = row.funnel;
  if (!funnel) {
    return <p className="paid-note">No HubSpot matches for this period. Ad results for this campaign are in the table.</p>;
  }
  const stages = funnel.stages.map((stage) => ({
    label: stage.label === "Not In The Contacts File" ? "Stage unknown" : stage.label,
    contacts: stage.contacts,
  }));
  const stageTotal = stages.reduce((sum, stage) => sum + stage.contacts, 0) || 1;
  const statuses = [
    { key: "open", label: "Open", value: funnel.dealStatus.open, color: "#2B8C82" },
    { key: "won", label: "Won", value: funnel.dealStatus.won, color: "#1E7B3A" },
    { key: "lost", label: "Lost", value: funnel.dealStatus.lost, color: "#B42318" },
    ...(funnel.dealStatus.blank ? [{ key: "blank", label: "Status blank", value: funnel.dealStatus.blank, color: "#D0D5DD" }] : []),
  ];
  return (
    <>
      <section>
        <h3>Lifecycle stage</h3>
        <div className="paid-stack" aria-hidden="true">
          {stages.filter((stage) => stage.contacts > 0).map((stage) => (
            <span key={stage.label} style={{ width: `${(stage.contacts / stageTotal) * 100}%`, background: stageColor[stage.label] ?? "#98A2B3" }} />
          ))}
        </div>
        <ul className="paid-stage-list">
          {stages.map((stage) => (
            <li key={stage.label}><i style={{ background: stageColor[stage.label] ?? "#98A2B3" }} /><span>{stage.label}</span><strong>{count(stage.contacts)}</strong></li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Deal status</h3>
        {row.deals ? (
          <ul className="paid-status-list">
            {statuses.map((status) => (
              <li key={status.key}><i style={{ background: status.color }} /><span>{status.label}</span><strong>{count(status.value)}</strong></li>
            ))}
          </ul>
        ) : <p className="paid-note">No contacts on this campaign have a deal.</p>}
      </section>
      <section>
        <h3>Contacts with a deal</h3>
        <ul className="paid-people">
          <li>Names, deal titles, and HubSpot links are not in this sync. {count(row.deals ?? 0)} {row.deals === 1 ? "contact has" : "contacts have"} a deal on this campaign.</li>
        </ul>
      </section>
    </>
  );
}

function campaignRows(report: PaidSpanReport, funnels: typeof novemberFunnels): CampaignRow[] {
  const lookup = new Map<string, FunnelCampaign>();
  for (const group of funnels) {
    for (const item of group.campaigns) lookup.set(`${group.id}:${item.name}`, item);
  }
  return report.campaigns.map((row) => {
    const funnel = lookup.get(`${row.platform}:${row.name}`) ?? null;
    const money = funnel ? novemberCampaignAttribution[funnel.id] ?? { contactsWithDeal: 0, open: 0, won: 0 } : null;
    return {
      key: `${row.client}:${row.platform}:${row.name}`,
      platform: row.platform,
      name: row.name,
      spend: row.spend,
      clicks: row.clicks,
      impressions: row.impressions ?? 0,
      conversions: row.quotes,
      contacts: funnel ? funnel.contacts : null,
      deals: money ? money.contactsWithDeal : null,
      pipeline: money ? money.open : null,
      won: money ? money.won : null,
      funnel,
    };
  });
}

function combineReports(reports: PaidSpanReport[]): PaidSpanReport {
  if (reports.length <= 1) return reports[0] ?? emptyReport();
  const first = reports[0];
  const ids = first.platforms.map((item) => item.id);
  return {
    ...first,
    current: sumMetrics(reports.map((item) => item.current)),
    previous: reports.some((item) => item.previous) ? sumMetrics(reports.map((item) => item.previous ?? zeroMetric())) : null,
    platforms: ids.map((id) => {
      const rows = reports.flatMap((item) => item.platforms.filter((platform) => platform.id === id));
      const previousRows = rows.map((row) => row.previousMetric).filter((row): row is PaidSpanMetric => Boolean(row));
      return {
        id,
        label: platformLabel[id],
        hold: rows.some((row) => row.hold),
        cost: rows.reduce((sum, row) => sum + row.cost, 0),
        previous: previousRows.length ? previousRows.reduce((sum, row) => sum + row.cost, 0) : null,
        current: sumMetrics(rows.map((row) => row.current)),
        previousMetric: previousRows.length ? sumMetrics(previousRows) : null,
      };
    }),
    campaigns: reports.flatMap((item) => item.campaigns),
  };
}

function emptyReport(): PaidSpanReport {
  return {
    current: zeroMetric(),
    previous: null,
    platforms: [],
    notes: [],
    chart: { labels: [], series: [], weekNote: "", coverage: "" },
    campaigns: [],
  };
}

function zeroMetric(): PaidSpanMetric {
  return { cost: 0, clicks: 0, impressions: 0, conversions: 0 };
}

function sumMetrics(rows: PaidSpanMetric[]): PaidSpanMetric {
  const known = rows.every((row) => row.clicks != null);
  return {
    cost: Math.round(rows.reduce((sum, row) => sum + row.cost, 0) * 100) / 100,
    clicks: known ? rows.reduce((sum, row) => sum + (row.clicks ?? 0), 0) : null,
    impressions: known ? rows.reduce((sum, row) => sum + (row.impressions ?? 0), 0) : null,
    conversions: known ? rows.reduce((sum, row) => sum + (row.conversions ?? 0), 0) : null,
  };
}

function hasActivity(metric: PaidSpanMetric) {
  return metric.cost > 0 || (metric.clicks ?? 0) > 0 || (metric.conversions ?? 0) > 0;
}

function sumSide(platforms: PaidSpanReport["platforms"], side: "current" | "previous"): PaidSpanMetric {
  const rows = platforms.map((item) => (side === "current" ? item.current : item.previousMetric)).filter((item): item is PaidSpanMetric => Boolean(item));
  return rows.length ? sumMetrics(rows) : zeroMetric();
}

function platformCrm(funnels: typeof novemberFunnels, id: PaidPlatformId, showCrm: boolean): Crm {
  const totals = funnelTotals(funnels, id);
  if (!showCrm || (id !== "google" && id !== "microsoft")) return { ...totals, open: null, won: null };
  const money = novemberPlatformAttribution[id];
  return { ...totals, deals: money.contactsWithDeal, open: money.open, won: money.won };
}

function octoberPrior(): Crm {
  return { contacts: octoberGoogleCrm.contacts, deals: octoberGoogleCrm.deals, open: octoberGoogleCrm.open, won: octoberGoogleCrm.won };
}

function sumCrm(rows: Crm[]): Crm {
  if (!rows.length) return { contacts: 0, deals: 0, open: null, won: null };
  const openKnown = rows.every((row) => row.open != null);
  const wonKnown = rows.every((row) => row.won != null);
  return {
    contacts: rows.reduce((sum, row) => sum + row.contacts, 0),
    deals: rows.reduce((sum, row) => sum + row.deals, 0),
    open: openKnown ? rows.reduce((sum, row) => sum + (row.open ?? 0), 0) : null,
    won: wonKnown ? rows.reduce((sum, row) => sum + (row.won ?? 0), 0) : null,
  };
}

function shortPlatform(label: string) {
  return label.replace(/ Ads$/, "").replace(/ Advertising$/, "");
}

function moneyOrDash(value: number | null) {
  return value == null ? "—" : paidMoney(value);
}

function platformSubtotal(id: PaidPlatformId, rows: CampaignRow[], field: "deals" | "pipeline" | "won") {
  const known = rows.some((row) => row.pipeline != null);
  if (known && (id === "google" || id === "microsoft")) {
    const platform = novemberPlatformAttribution[id];
    if (field === "deals") return count(platform.contactsWithDeal);
    return paidMoney(field === "pipeline" ? platform.open : platform.won);
  }
  if (field === "deals") return sumNullable(rows.map((row) => row.deals));
  return sumMoney(rows.map((row) => row[field]));
}

function sumMoney(values: (number | null)[]) {
  if (values.every((value) => value == null)) return "—";
  return paidMoney(values.reduce<number>((sum, value) => sum + (value ?? 0), 0));
}

function rowRelated(focus: InsightFocus | null, platform: PaidPlatformId, name: string) {
  if (!focus) return false;
  if (focus.campaigns.some((item) => item.platform === platform && item.name === name)) return true;
  return focus.campaigns.length === 0 && focus.platforms.includes(platform);
}

function revealInsight(focus: InsightFocus, setPulse: (key: string | null) => void) {
  const first = focus.campaigns[0];
  const key = first ? `${first.platform}:${first.name}` : "";
  const selector = first
    ? `[data-paid-row="${CSS.escape(key)}"]`
    : focus.platforms[0]
      ? `[data-paid-row^="${CSS.escape(focus.platforms[0])}:"]`
      : "";
  const node = selector ? document.querySelector(selector) : null;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  node?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  const rowKey = node?.getAttribute("data-paid-row");
  if (!rowKey) return;
  setPulse(null);
  requestAnimationFrame(() => setPulse(rowKey));
}

function summaryMoney(value: number) {
  return Math.abs(value) >= 100_000 ? compactCurrency(value) : paidMoney(value);
}

function averageDeal(value: number) {
  const thousands = Math.round((value / 1000) * 10) / 10;
  return `$${thousands.toFixed(1).replace(/\.0$/, "")}K`;
}

function PaidSection({ index, label, title, hold = false, children }: { index: number; label: string; title: string; hold?: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const calm = reduced !== false;
  const [seen, setSeen] = useState(calm);
  const delay = calm ? 0 : hold ? duration.slow + 0.12 : index * stagger;
  return (
    <motion.section
      className="ui-section"
      aria-label={label}
      initial={calm ? false : { opacity: 0, y: 8 }}
      animate={seen ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
      onViewportEnter={() => setSeen(true)}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: calm ? duration.fast : duration.base, delay, ease: easeOut }}
    >
      {title ? <h2>{title}</h2> : null}
      {children}
    </motion.section>
  );
}

function SummaryStat({
  label,
  amount,
  format,
  title,
  delta,
  sense,
  rate = "",
  band,
}: {
  label: string;
  amount: number | null;
  format: (value: number) => string;
  title?: string;
  delta: number | null;
  sense: DeltaSense;
  rate?: string;
  band: 0 | 1;
}) {
  const reduced = useReducedMotion();
  const latest = useRef(0);
  const started = useRef(false);
  const [shown, setShown] = useState(amount ?? 0);
  const [ready, setReady] = useState(Boolean(reduced) || amount == null);
  useEffect(() => {
    if (amount == null) {
      setReady(true);
      return;
    }
    const from = !started.current || reduced ? (reduced ? amount : 0) : latest.current;
    const delay = started.current || reduced ? 0 : band * 0.12;
    started.current = true;
    if (reduced || from === amount) {
      latest.current = amount;
      setShown(amount);
      setReady(true);
      return;
    }
    setReady(false);
    const controls = animate(from, amount, {
      duration: duration.slow,
      delay,
      ease: easeOut,
      onUpdate: (value) => {
        latest.current = value;
        setShown(value);
      },
      onComplete: () => setReady(true),
    });
    return () => controls.stop();
  }, [amount, band, reduced]);
  return (
    <div className="paid-stat">
      <p>{label}</p>
      <strong title={title}>{amount == null ? "—" : format(shown)}</strong>
      {delta != null ? (
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: reduced ? duration.fast : duration.base }}>
          <span className={`ui-delta ${deltaTone(delta, sense)}`}>{`${Math.abs(delta).toFixed(1)}%`}</span>
        </motion.span>
      ) : null}
      {rate ? <span className="paid-rate">{rate}</span> : null}
    </div>
  );
}

function funnelTotals(funnels: typeof novemberFunnels, id: PaidPlatformId) {
  const group = funnels.find((item) => item.id === id);
  const campaigns = group?.campaigns ?? [];
  return {
    contacts: campaigns.reduce((sum, item) => sum + item.contacts, 0),
    deals: campaigns.reduce((sum, item) => sum + item.deals, 0),
  };
}

function sumFunnels(funnels: typeof novemberFunnels) {
  return funnels.reduce((sum, group) => {
    const totals = funnelTotals(funnels, group.id);
    return { contacts: sum.contacts + totals.contacts, deals: sum.deals + totals.deals };
  }, { contacts: 0, deals: 0 });
}

function freshNote(names: string[], when: string) {
  if (!names.length) return "";
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${list} added in ${when}; excluded from change figures.`;
}

function addedWhen(span: { label: string; from: string; to: string }) {
  if (span.from.slice(0, 7) === span.to.slice(0, 7)) return monthName(Number(span.from.slice(5, 7)));
  return span.label.replace(/ \(partial\)$/, "");
}

type TrendWeek = {
  from: string;
  to: string;
  label: string;
  note: string;
  partial: boolean;
  costs: Partial<Record<PaidPlatformId, number>>;
  conversions: Partial<Record<PaidPlatformId, number>>;
};

function trendWeeks(ids: ClientId[], platforms: PaidPlatformId[]): TrendWeek[] {
  if (ids.length === 1 && ids[0] === "pq") {
    return pqIsoWeeks.map((week) => {
      const partial = week.to > fileBounds.max && week.from <= fileBounds.max;
      const partialNote = partial ? `Partial week, data through ${monthName(Number(fileBounds.max.slice(5, 7)))} ${Number(fileBounds.max.slice(8, 10))}.` : "";
      return {
        from: week.from,
        to: week.to,
        label: week.label,
        note: [week.note, partialNote].filter(Boolean).join(" "),
        partial,
        costs: pickPlatforms(week.costs, platforms),
        conversions: pickPlatforms(week.conversions, platforms),
      };
    });
  }
  const map = new Map<string, TrendWeek>();
  for (const id of ids) {
    for (const week of paidTrendWeeks(id, platforms)) {
      const current = map.get(week.from) ?? { from: week.from, to: week.to, label: week.label, note: week.note, partial: week.to > fileBounds.max && week.from <= fileBounds.max, costs: {}, conversions: {} };
      for (const platform of platforms) {
        const extra = week.costs[platform] ?? 0;
        if (map.has(week.from)) current.costs[platform] = Math.round(((current.costs[platform] ?? 0) + extra) * 100) / 100;
      }
      if (week.note) current.note = week.note;
      map.set(week.from, current);
    }
  }
  return [...map.values()].sort((left, right) => left.from.localeCompare(right.from)).slice(-13);
}

function weekRate(week: TrendWeek, platforms: PaidPlatformId[]) {
  const cost = platforms.reduce((sum, id) => sum + (week.costs[id] ?? 0), 0);
  const conversions = platforms.reduce((sum, id) => sum + (week.conversions[id] ?? 0), 0);
  return conversions > 0 ? cost / conversions : null;
}

function pickPlatforms(source: Partial<Record<PaidPlatformId, number>>, platforms: PaidPlatformId[]) {
  const next: Partial<Record<PaidPlatformId, number>> = {};
  for (const id of platforms) {
    if (source[id] != null) next[id] = source[id];
  }
  return next;
}

function axisCeiling(peak: number) {
  const ticks = niceTicks(Math.max(peak, 0));
  let scale = ticks[ticks.length - 1] || 1;
  if (scale <= peak) {
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : scale || 1;
    scale = Math.round((scale + step) * 100) / 100;
    ticks.push(scale);
  }
  return { ticks, scale };
}

function rateSegments(rates: (number | null)[]) {
  const segments: number[][] = [];
  let current: number[] = [];
  rates.forEach((rate, index) => {
    if (rate == null) {
      if (current.length) segments.push(current);
      current = [];
      return;
    }
    current.push(index);
  });
  if (current.length) segments.push(current);
  return segments.filter((segment) => segment.length > 1);
}

function count(value: number) {
  return value.toLocaleString("en-US");
}

function countOrDash(value: number | null) {
  return value == null ? "—" : count(value);
}

function sumNullable(values: (number | null)[]) {
  if (values.every((value) => value == null)) return "—";
  return count(values.reduce<number>((sum, value) => sum + (value ?? 0), 0));
}

function compareRows(left: CampaignRow, right: CampaignRow, sort: { key: SortKey; dir: "asc" | "desc" }) {
  const value = (row: CampaignRow) => {
    if (sort.key === "name") return row.name;
    if (sort.key === "cost") return row.spend;
    if (sort.key === "clicks") return row.clicks;
    if (sort.key === "ctr") return divide(row.clicks, row.impressions) ?? -1;
    if (sort.key === "cpc") return row.clicks ? row.spend / row.clicks : -1;
    if (sort.key === "conversions") return row.conversions;
    if (sort.key === "rate") return divide(row.conversions, row.clicks) ?? -1;
    if (sort.key === "costPer") return row.conversions ? row.spend / row.conversions : -1;
    if (sort.key === "contacts") return row.contacts ?? -1;
    if (sort.key === "deals") return row.deals ?? -1;
    if (sort.key === "pipeline") return row.pipeline ?? -1;
    if (sort.key === "won") return row.won ?? -1;
    return -1;
  };
  const a = value(left);
  const b = value(right);
  const delta = typeof a === "string" || typeof b === "string" ? String(a).localeCompare(String(b)) : a - b;
  return sort.dir === "asc" ? delta : -delta;
}

type Crm = { contacts: number; deals: number; open: number | null; won: number | null };

type MetricSpec = {
  id: string;
  group: string;
  label: string;
  sense: DeltaSense;
  efficiency: boolean;
  format: (value: number | null) => string;
  pick: (current: PaidSpanMetric, previous: PaidSpanMetric | null, crm: Crm) => number | null;
  pickPrevious: (previous: PaidSpanMetric | null, prior: Crm | null) => number | null;
  total: (all: PaidSpanMetric, like: PaidSpanMetric | null, crm: Crm, side: "current" | "previous") => number | null;
  deltaCurrent: (like: PaidSpanMetric, crm: Crm) => number | null;
  deltaPrevious: (like: PaidSpanMetric | null, crm: Crm) => number | null;
};

function metricRows(showCrm: boolean): MetricSpec[] {
  const money = (value: number | null) => (value == null ? "—" : paidMoney(value));
  const num = (value: number | null) => (value == null ? "—" : count(value));
  const pct = (value: number | null) => formatPercent(value);
  const cents = (value: number | null) => formatCents(value);
  const rows: MetricSpec[] = [
    metric("cost", "Spend & reach", "Cost", paidDeltaSense.cost, false, money, (metric) => metric.cost),
    metric("impressions", "Spend & reach", "Impressions", paidDeltaSense.impressions, false, num, (metric) => metric.impressions),
    metric("clicks", "Spend & reach", "Clicks", paidDeltaSense.clicks, false, num, (metric) => metric.clicks),
    metric("ctr", "Spend & reach", "CTR", paidDeltaSense.ctr, true, pct, (metric) => divide(metric.clicks ?? 0, metric.impressions ?? 0)),
    metric("cpc", "Spend & reach", "Avg CPC", paidDeltaSense.cpc, true, cents, (metric) => divide(metric.cost, metric.clicks ?? 0)),
    metric("conversions", "Conversions", "Conversions", paidDeltaSense.conversions, false, num, (metric) => metric.conversions),
    metric("rate", "Conversions", "Conv. rate", paidDeltaSense.conversionRate, true, pct, (metric) => divide(metric.conversions ?? 0, metric.clicks ?? 0)),
    metric("cpa", "Conversions", "Cost/conv", paidDeltaSense.costPerConversion, true, cents, (metric) => divide(metric.cost, metric.conversions ?? 0)),
  ];
  if (showCrm) {
    rows.push(
      crmRow("contacts", "CRM outcomes", "Contacts", paidDeltaSense.contacts, false, num, (crm) => crm.contacts),
      crmRow("deals", "CRM outcomes", "Contacts with a deal", paidDeltaSense.contactsWithDeal, false, num, (crm) => crm.deals),
      crmRow("pipeline", "CRM outcomes", "Pipeline after click", paidDeltaSense.pipeline, false, money, (crm) => crm.open),
      crmRow("won", "CRM outcomes", "Closed-won $", paidDeltaSense.won, false, money, (crm) => crm.won),
      crmRow("costDeal", "CRM outcomes", "Cost per contact with a deal", paidDeltaSense.costPerContactWithDeal, true, cents, (crm, metric) => divide(metric?.cost ?? 0, crm.deals)),
    );
  }
  return rows;
}

function metric(
  id: string,
  group: string,
  label: string,
  sense: DeltaSense,
  efficiency: boolean,
  format: (value: number | null) => string,
  pickMetric: (metric: PaidSpanMetric) => number | null,
): MetricSpec {
  return {
    id,
    group,
    label,
    sense,
    efficiency,
    format,
    pick: (current: PaidSpanMetric) => pickMetric(current),
    pickPrevious: (previous: PaidSpanMetric | null) => (previous ? pickMetric(previous) : null),
    total: (all: PaidSpanMetric, like: PaidSpanMetric | null, _crm: Crm, side: "current" | "previous") => (side === "current" ? pickMetric(all) : like ? pickMetric(like) : null),
    deltaCurrent: (like: PaidSpanMetric) => pickMetric(like),
    deltaPrevious: (like: PaidSpanMetric | null) => (like ? pickMetric(like) : null),
  };
}

function crmRow(
  id: string,
  group: string,
  label: string,
  sense: DeltaSense,
  efficiency: boolean,
  format: (value: number | null) => string,
  pickCrm: (crm: Crm, metric?: PaidSpanMetric) => number | null,
): MetricSpec {
  return {
    id,
    group,
    label,
    sense,
    efficiency,
    format,
    pick: (current: PaidSpanMetric, _previous: PaidSpanMetric | null, crm: Crm) => pickCrm(crm, current),
    pickPrevious: (previous: PaidSpanMetric | null, prior: Crm | null) => (prior ? pickCrm(prior, previous ?? undefined) : null),
    total: (all: PaidSpanMetric, like: PaidSpanMetric | null, crm: Crm, side: "current" | "previous") => pickCrm(crm, side === "current" ? all : like ?? undefined),
    deltaCurrent: (like: PaidSpanMetric, crm: Crm) => pickCrm(crm, like),
    deltaPrevious: (like: PaidSpanMetric | null, prior: Crm) => pickCrm(prior, like ?? undefined),
  };
}

function bestId(values: { id: string; value: number | null }[], sense: DeltaSense) {
  const known = values.filter((item): item is { id: string; value: number } => item.value != null && Number.isFinite(item.value));
  if (known.length < 2) return null;
  const best = known.reduce((lead, item) => (sense === "lower" ? item.value < lead.value : item.value > lead.value) ? item : lead);
  return known.filter((item) => item.value === best.value).length === 1 ? best.id : null;
}
