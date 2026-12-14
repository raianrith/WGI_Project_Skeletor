"use client";

import { useRouter } from "next/navigation";
import { useAudience } from "@/lib/audience";
import { Select } from "./ui/select";
import { organicNewContacts } from "@/lib/history";
import { organicSeries } from "@/lib/organic-history";
import { paidMoney, paidMonths, paidView, paidYears } from "@/lib/paid";
import { pipelineCount, pipelineView, tally } from "@/lib/pipeline";
import { openProjects, productiveHours, productiveMoney, productiveProjects } from "@/lib/productive";
import { clients, type ClientId } from "@/lib/sample";

function signedPct(current: number, previous: number | null | undefined) {
  if (previous == null || previous === 0) return "";
  const pct = ((current - previous) / previous) * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}% vs prior`;
}

function latestPaid(id: ClientId) {
  const years = paidYears(id);
  const year = years[years.length - 1];
  if (!year) return null;
  const months = paidMonths(id, year, "all");
  const month = months[months.length - 1];
  if (!month) return null;
  return paidView(id, year, month, "all");
}

function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <span>—</span>;
  const max = Math.max(...points, 1);
  const width = 76;
  const height = 22;
  const path = points
    .map((value, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - (value / max) * (height - 2) - 1;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Portfolio() {
  const { allowed, setScope } = useAudience();
  const router = useRouter();
  const real = allowed.filter((id) => !clients[id].standIn);
  const paid = real.map((id) => latestPaid(id)).filter((view) => view !== null);
  const spend = paid.reduce((sum, view) => sum + view.current.cost, 0);
  const spendPrior = paid.every((view) => view.previous) ? paid.reduce((sum, view) => sum + (view.previous?.cost ?? 0), 0) : null;
  const contacts = organicNewContacts.month;
  const created = tally(pipelineView(2026, 11, "all", "month").created);
  const createdPrior = tally(pipelineView(2026, 11, "all", "month").previousCreated);
  const issues = real.filter((id) => id === "pq").length;
  const trend = organicSeries("contacts").slice(-8).map((point) => point.value);
  const open = openProjects().filter((project) => project.kind === "fixed" && project.budgetedMinutes > 0);
  const unbilled = real.map((id) => {
    const pending = productiveProjects.filter((project) => project.state === "open" && project.kind === "fixed").reduce((sum, project) => sum + project.pendingCents, 0);
    return { id, name: clients[id].name, pending: id === "pq" ? pending : 0 };
  });

  return (
    <div className="wire">
      <div className="wire-bar">
        <nav className="wire-tabs" aria-label="Portfolio sections">
          <a href="#health" aria-current="page">Health</a>
          <a href="#benchmarks">Benchmarks</a>
          <a href="#delivery">Delivery</a>
          <a href="#alerts">Alerts</a>
        </nav>
        <div className="wire-filters">
          <Select label="Industry" value="all" onChange={() => undefined} options={[{ value: "all", label: "Industry: All" }]} />
          <Select label="Solution" value="all" onChange={() => undefined} options={[{ value: "all", label: "Solution: All" }]} />
          <Select label="Strategist" value="all" onChange={() => undefined} options={[{ value: "all", label: "Strategist: All" }]} />
          <Select label="Range" value="file" onChange={() => undefined} options={[{ value: "file", label: "Latest period on file" }]} />
          <Select label="Compare" value="prior" onChange={() => undefined} options={[{ value: "prior", label: "vs prior period" }]} />
        </div>
      </div>
      <header className="wire-head">
        <p className="wire-kicker">Portfolio</p>
        <h2>How the book is doing</h2>
      </header>
      <section aria-label="How the Book Is Doing">
        <div className="score five">
          <section className="kpis" aria-label="Portfolio totals">
            <article className="kpi">
              <p className="kpi-name">Active clients</p>
              <p className="kpi-value">{real.length}</p>
              <p className="kpi-move reserve" aria-hidden="true" />
            </article>
            <article className="kpi">
              <p className="kpi-name">Media spend managed</p>
              <p className="kpi-value">{paidMoney(spend)}</p>
              <p className={signedPct(spend, spendPrior).startsWith("-") ? "kpi-move down" : "kpi-move"}>{signedPct(spend, spendPrior) || "Latest period on file"}</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">New contacts, all clients</p>
              <p className="kpi-value">{contacts.allCurrent.toLocaleString("en-US")}</p>
              <p className={signedPct(contacts.allCurrent, contacts.allPrevious).startsWith("-") ? "kpi-move down" : "kpi-move"}>{signedPct(contacts.allCurrent, contacts.allPrevious)}</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">Deals created, all clients</p>
              <p className="kpi-value">{pipelineCount(created.count)}</p>
              <p className={signedPct(created.count, createdPrior.count).startsWith("-") ? "kpi-move down" : "kpi-move"}>{signedPct(created.count, createdPrior.count)}</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">Clients with data issues</p>
              <p className="kpi-value">{issues}</p>
              <p className="kpi-move"><a href="#alerts">See Alerts</a></p>
            </article>
          </section>
        </div>
        <p className="lede">Stand-in clients stay out of these totals. Media spend is the latest paid period on file. December Google Ads has no Microsoft rows, so that comparison is not a matched platform pair. LinkedIn Ads has an account and no analytics rows. Industry, solution, and strategist are not recorded, so those filters stay on All.</p>
      </section>

      <figure className="chart pipeline-table" id="health">
        <div className="wire-panel-head">
          <figcaption>Client health grid</figcaption>
          <p>Click a row to open that client’s overview. Empty columns are not recorded yet. The contacts line is organic new contacts.</p>
        </div>
        <div className="table-scroll">
          <table className="plain">
            <thead>
              <tr>
                <th>Client</th>
                <th>Industry</th>
                <th>Strategist</th>
                <th>Roadmap delivered</th>
                <th>Goals on track</th>
                <th>Maturity</th>
                <th>Spend vs. plan</th>
                <th>Contacts trend</th>
                <th className="num">Deals created</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {allowed.map((id) => {
                const record = clients[id];
                const live = !record.standIn && id === "pq";
                return (
                  <tr key={id}>
                    <td><button type="button" className="row-open health-name" onClick={() => { setScope(id); router.push("/"); }}>{record.name}</button></td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>{live ? <Spark points={trend} /> : "—"}</td>
                    <td className="num">{live ? pipelineCount(created.count) : "—"}</td>
                    <td className={record.standIn ? undefined : "wire-flag"}>{record.standIn ? "Not connected" : "GA4 flagged"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </figure>

      <div className="wire-split">
        <section className="chart" id="benchmarks" aria-label="Benchmarks">
          <div className="wire-panel-head">
            <h3>Benchmarks</h3>
            <div className="wire-filters">
              <Select label="Metric" value="cpc" onChange={() => undefined} options={[{ value: "cpc", label: "Metric: Cost per contact" }]} />
              <Select label="Cohort" value="industry" onChange={() => undefined} options={[{ value: "industry", label: "Cohort: Industry" }]} />
            </div>
          </div>
          <div className="wire-slot">Not enough peers yet. A strip plot needs five clients in one industry. This book has one client with warehouse rows.</div>
        </section>
        <section className="chart" id="alerts" aria-label="Alerts">
          <h3>Alerts</h3>
          <div className="wire-alert"><i /><div><strong>Data quality: Precision Quincy</strong><span>GA4 sessions are the whole property. The report has no hostname, so hosts outside the client site stay inside the total.</span></div></div>
          <div className="wire-alert"><i /><div><strong>Over budget</strong><span>No open fixed-fee project is past 90% of budgeted hours.</span></div></div>
          <div className="wire-alert"><i /><div><strong>Overdue</strong><span>Roadmap due dates are not in the file.</span></div></div>
          <div className="wire-alert"><i /><div><strong>Unpublished</strong><span>Overview drafts are not recorded yet.</span></div></div>
        </section>
      </div>

      <section className="chart" id="delivery" aria-label="Delivery">
        <div className="wire-panel-head">
          <h3>Delivery: budget burn across clients</h3>
          <p className="wire-aside">Internal only</p>
        </div>
        <div className="wire-three">
          <div>
            <p className="wire-group">Open fixed-fee hours</p>
            <ul className="mix">
              {open.map((project) => {
                const used = Math.min(project.workedMinutes / project.budgetedMinutes, 1) * 100;
                const hot = project.workedMinutes / project.budgetedMinutes >= 0.9;
                return (
                  <li key={project.name}>
                    <span className="source-name">{project.name}</span>
                    <span className="mix-track" aria-hidden="true"><span className={hot ? "hot" : undefined} style={{ width: `${used}%` }} /></span>
                    <strong>{productiveHours(project.workedMinutes)} / {productiveHours(project.budgetedMinutes)}</strong>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="wire-slot">Hours logged per client by week are not in the file.</div>
          <div>
            <p className="wire-group">Unbilled fixed fee</p>
            <table>
              <thead><tr><th>Client</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {unbilled.map((row) => (
                  <tr key={row.id}><td>{row.name}</td><td className="num">{row.pending ? productiveMoney(row.pending) : "—"}</td></tr>
                ))}
                {allowed.filter((id) => clients[id].standIn).map((id) => (
                  <tr key={id}><td>{clients[id].name}</td><td className="num">—</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
