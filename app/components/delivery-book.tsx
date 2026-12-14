"use client";

import { useAudience } from "@/lib/audience";
import { deliveredProjects, openProjects, productiveHours, productiveMoney } from "@/lib/productive";
import type { ProductiveProject } from "@/lib/productive";
import { Select } from "./ui/select";
import { AnalyticsNav, WireHead } from "./wire-chrome";

function billing(project: ProductiveProject) {
  if (project.kind === "fixed") return "Fixed fee";
  if (project.kind === "time") return "Time and materials";
  return "None";
}

function Meter({ project }: { project: ProductiveProject }) {
  if (!project.budgetedMinutes) return <>—</>;
  const ratio = project.workedMinutes / project.budgetedMinutes;
  const width = Math.min(ratio, 1) * 100;
  const hot = ratio >= 0.9;
  return (
    <span className="meter-track" aria-hidden="true">
      <span className={hot ? "meter-fill hot" : ratio > 1 ? "meter-fill over" : "meter-fill"} style={{ width: `${width}%` }} />
    </span>
  );
}

export function DeliveryBook() {
  const { client, scope } = useAudience();
  const viewingAll = scope === "all";
  if (!viewingAll && client.standIn) {
    return <p className="lede">{client.name} is a stand-in. This tab has no warehouse rows for that client, so there are no projects here.</p>;
  }
  const open = openProjects();
  const fixed = open.filter((project) => project.kind === "fixed").length;
  const timed = open.filter((project) => project.kind === "time").length;
  const plain = open.filter((project) => project.kind === "none").length;
  const hours = open.reduce((sum, project) => sum + project.workedMinutes, 0);
  const budget = open.reduce((sum, project) => sum + project.budgetCents, 0);
  const pending = open.filter((project) => project.kind === "fixed").reduce((sum, project) => sum + project.pendingCents, 0);

  return (
    <div className="wire">
      <AnalyticsNav>
        <Select label="Status" value="open" onChange={() => undefined} options={[{ value: "open", label: "Status: Open" }]} />
        <Select label="Billing" value="all" onChange={() => undefined} options={[{ value: "all", label: "Billing: All" }]} />
        <Select label="Year" value="2026" onChange={() => undefined} options={[{ value: "2026", label: "Year: 2026" }]} />
      </AnalyticsNav>
      <WireHead kicker="The delivery book" title="Project Management" lede="Internal only. The portal shows project names and status, and leaves hours, budgets, and invoices off." />
      <section aria-label="The delivery book">
        <div className="score">
          <section className="kpis" aria-label="Delivery totals">
            <article className="kpi">
              <p className="kpi-name">Open projects</p>
              <p className="kpi-value">{open.length}</p>
              <p className="kpi-move">{fixed} fixed fee · {timed} time and materials{plain ? ` · ${plain} without a billing type` : ""}</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">Hours logged</p>
              <p className="kpi-value">{productiveHours(hours)}</p>
              <p className="kpi-move">This period</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">Fixed budget on capped work</p>
              <p className="kpi-value">{productiveMoney(budget)}</p>
              <p className="kpi-move">Open fixed-fee projects</p>
            </article>
            <article className="kpi">
              <p className="kpi-name">Still to invoice</p>
              <p className="kpi-value">{productiveMoney(pending)}</p>
              <p className="kpi-move">Fixed fee, not yet billed</p>
            </article>
          </section>
        </div>
      </section>
      <figure className="chart">
        <figcaption>Open projects</figcaption>
        <p className="chart-note">A warm bar means actual hours are at 90% or more of the budget. Linked campaigns are not recorded, so that column is empty.</p>
        <div className="table-scroll">
          <table className="plain hours-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Billing</th>
                <th className="num">Budgeted hrs</th>
                <th className="num">Actual hrs</th>
                <th>Actual vs. budget</th>
                <th>Linked campaigns</th>
              </tr>
            </thead>
            <tbody>
              {open.map((project) => (
                <tr key={project.name}>
                  <td>{project.name}</td>
                  <td>{billing(project)}</td>
                  <td className="num">{project.budgetedMinutes ? productiveHours(project.budgetedMinutes) : "—"}</td>
                  <td className="num">{productiveHours(project.workedMinutes)}</td>
                  <td>{project.budgetedMinutes ? <Meter project={project} /> : project.kind === "time" ? "No cap: hours only" : "—"}</td>
                  <td>None</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
      <figure className="chart">
        <figcaption>Completed projects</figcaption>
        <div className="table-scroll">
          <table className="plain hours-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Completed</th>
                <th className="num">Budgeted hrs</th>
                <th className="num">Actual hrs</th>
                <th>Actual vs. budget</th>
              </tr>
            </thead>
            <tbody>
              {deliveredProjects().map((project) => (
                <tr key={project.name}>
                  <td>{project.name}</td>
                  <td>{project.completed ?? "—"}</td>
                  <td className="num">{project.budgetedMinutes ? productiveHours(project.budgetedMinutes) : "—"}</td>
                  <td className="num">{productiveHours(project.workedMinutes)}</td>
                  <td><Meter project={project} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </div>
  );
}
