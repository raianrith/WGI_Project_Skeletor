"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClientMark } from "@/app/components/client-mark";
import { Select } from "@/app/components/ui/select";
import { useAudience } from "@/lib/audience";
import { organicNewContacts } from "@/lib/history";
import { organicSeries, weekInScope } from "@/lib/organic-history";
import { deliveredProjects, openProjects } from "@/lib/productive";
import type { ClientId } from "@/lib/sample";

type DraftStatus = "draft" | "approved" | "published";
type OverviewDraft = { status: DraftStatus; lead: string; narratives: Record<string, string> };

const emptyDraft: OverviewDraft = { status: "draft", lead: "", narratives: {} };

function draftKey(id: string) {
  return `wgi360-overview-${id}`;
}

function readDraft(id: string): OverviewDraft {
  try {
    const raw = sessionStorage.getItem(draftKey(id));
    if (!raw) return emptyDraft;
    const parsed = JSON.parse(raw) as OverviewDraft;
    return {
      status: parsed.status === "approved" || parsed.status === "published" ? parsed.status : "draft",
      lead: parsed.lead ?? "",
      narratives: parsed.narratives ?? {},
    };
  } catch {
    return emptyDraft;
  }
}

function ClientLogo({ id, name }: { id: ClientId; name: string }) {
  if (id === "pq") {
    return (
      <div className="wire-logo">
        <img src="/clients/precision-quincy.svg" alt={`${name} logo`} />
      </div>
    );
  }
  return (
    <div className="wire-logo">
      <ClientMark id={id} />
    </div>
  );
}

const panes = ["Executive Overview", "Business Goals", "Roadmap", "Delivery", "Playbook", "Maturity", "Discovery"] as const;

function weekSum(metric: "contacts" | "sessions", month: number) {
  return organicSeries(metric).filter((point) => weekInScope(point.week, 2026, month)).reduce((sum, point) => sum + point.value, 0);
}

export function ClientOverview() {
  const { client, clientId, role } = useAudience();
  const [pane, setPane] = useState<(typeof panes)[number]>("Executive Overview");
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [draft, setDraft] = useState<OverviewDraft>(emptyDraft);
  useEffect(() => {
    setDraft(readDraft(clientId));
  }, [clientId]);

  function save(next: OverviewDraft) {
    setDraft(next);
    sessionStorage.setItem(draftKey(clientId), JSON.stringify(next));
  }

  if (client.standIn) {
    return (
      <div className="wire">
        <ClientLogo id={clientId} name={client.name} />
        <p className="lede">{client.name} is a stand-in. This overview has no warehouse rows for that client.</p>
      </div>
    );
  }

  const contacts = organicNewContacts.month.current;
  const sessions = weekSum("sessions", 11);
  const questions = [
    { id: "contacts", question: "Is the website turning more visitors into contacts?", value: contacts.toLocaleString("en-US"), before: "No before-launch baseline", detail: "Organic new contacts in the latest full month.", source: "HubSpot traffic sources" },
    { id: "inquiries", question: "Are buyers asking about work?", value: "—", before: "Form and quote requests are not split", detail: "Buyer inquiries are not recorded as their own series yet.", source: "HubSpot form submissions" },
    { id: "search", question: "Are more people finding the client through search?", value: sessions.toLocaleString("en-US"), before: "No before-launch baseline", detail: "Organic sessions across the weeks in the latest full month.", source: "GA4 and Search Console" },
    { id: "impressions", question: "Is Google showing the client for more buyer searches?", value: "—", before: "Branded and non-branded are not split", detail: "Non-branded impressions are not in the file. Site impressions stay on Website.", source: "Search Console" },
    { id: "ai", question: "Does AI name the client on buyer questions?", value: "—", before: "No answer set is connected", detail: "Share of buying-intent answers is not recorded.", source: "Not connected" },
    { id: "paid", question: "Is paid media bringing in new visitors?", value: (1537).toLocaleString("en-US"), before: "No launch baseline", detail: "Paid sessions in the latest full month, from the CPC channel.", source: "HubSpot and ad platforms" },
  ];
  const statusLabel = draft.status === "published" ? "Published" : draft.status === "approved" ? "Approved" : "Draft";

  return (
    <div className="wire">
      <div className="wire-bar">
        <nav className="wire-tabs" aria-label="Overview sections">
          {panes.map((item) => (
            <button key={item} type="button" aria-pressed={pane === item} onClick={() => setPane(item)}>{item}</button>
          ))}
        </nav>
        {role === "wgi" ? (
          <div className="wire-filters">
            <button type="button" className="wire-btn" aria-pressed={mode === "view"} onClick={() => setMode("view")}>View</button>
            <button type="button" className="wire-btn" aria-pressed={mode === "edit"} onClick={() => setMode("edit")}>Edit</button>
            <span className="wire-btn">{statusLabel}</span>
            <Link className="wire-btn" href="/portal">Preview client portal</Link>
          </div>
        ) : null}
      </div>

      {pane === "Executive Overview" ? (
        <>
          <section className="wire-hero" aria-label="Year in Review">
            <ClientLogo id={clientId} name={client.name} />
            <div className="wire-hero-copy">
              <h2 className="wire-title-plain">2026 Year in Review</h2>
              <p className="wire-lede">Prepared by Weidert Group for {client.name}. Data as of December 7, 2026.</p>
              {mode === "edit" ? (
                <textarea
                  className="wire-note-input"
                  aria-label="Lead narrative"
                  placeholder="Lead narrative"
                  value={draft.lead}
                  onChange={(event) => save({ ...draft, status: "draft", lead: event.target.value })}
                />
              ) : (
                <p className="wire-lede">{draft.lead || "Of 6 measures, none has a before-launch baseline, so all 6 are too early to judge. The readings below are the latest full month on file."}</p>
              )}
            </div>
            <div className="wire-status">
              <span className={draft.status === "published" ? "wire-chip go" : "wire-chip"}>Executive: {statusLabel}</span>
              <span className="wire-chip">Goals: not recorded</span>
              <span className="wire-chip wait">Maturity: not recorded</span>
            </div>
          </section>
          <hr className="wire-rule" />
          <div className="wire-questions">
            {questions.map((item) => (
              <article className="wire-q" key={item.question}>
                <h3>{item.question}</h3>
                <span className="verdict early">Too early</span>
                <p className="kpi-value">{item.value}</p>
                <p className="wire-lede">{item.detail} Before: {item.before}.</p>
                {mode === "edit" ? (
                  <textarea
                    className="wire-note-input"
                    aria-label={`Narrative for ${item.question}`}
                    placeholder="Strategist narrative"
                    value={draft.narratives[item.id] ?? ""}
                    onChange={(event) => save({ ...draft, status: "draft", narratives: { ...draft.narratives, [item.id]: event.target.value } })}
                  />
                ) : (
                  <p className="wire-note">{draft.narratives[item.id] || "Narrative not written yet."} Source: {item.source}</p>
                )}
              </article>
            ))}
          </div>
          <section aria-label="Exhibits">
            <div className="wire-panel-head">
              <h3>Exhibits</h3>
              <p>Nothing in the exhibit library is recorded for this client yet.</p>
            </div>
            <div className="wire-four">
              <article className="wire-q"><h3>What did the client invest in this roadmap?</h3><div className="wire-slot">Investment by track is not in the file.</div></article>
              <article className="wire-q"><h3>Is the new site producing inquiries?</h3><div className="wire-slot">Contact form and quote request are not split by week.</div></article>
              <article className="wire-q"><h3>Where did visits change after launch?</h3><div className="wire-slot">No launch date is recorded, so there is no before-and-after pair.</div></article>
              <article className="wire-q"><h3>Who does AI name on buyer questions?</h3><div className="wire-slot">No competitor answer set is connected.</div></article>
            </div>
            <div className="wire-split" style={{ marginTop: 14 }}>
              <article className="wire-q"><h3>Can we measure the goals yet?</h3><div className="wire-slot">Baseline and target are not recorded. Current readings are on Business Goals.</div></article>
              {role === "wgi" && mode === "edit" ? (
                <article className="wire-q">
                  <h3>Edit mode</h3>
                  <p className="wire-lede">Save a draft, approve it, or publish this tab. The portal shows the narrative after publish.</p>
                  <div className="wire-actions">
                    <button type="button" className="wire-btn" onClick={() => save({ ...draft, status: "draft" })}>Save draft</button>
                    <button type="button" className="wire-btn" onClick={() => save({ ...draft, status: "approved" })}>Approve all</button>
                    <button type="button" className="publish" onClick={() => save({ ...draft, status: "published" })}>Publish tab</button>
                  </div>
                </article>
              ) : null}
            </div>
          </section>
          <p className="wire-note">Sources follow each card. Data as of December 7, 2026.</p>
        </>
      ) : null}

      {pane === "Delivery" ? (
        <section className="chart" aria-label="Delivery status">
          <h3>Delivery status</h3>
          <p className="wire-lede">Names and status. Hours, budgets, and invoices stay on Project Management.</p>
          {openProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict early">In progress</span></div></div>
          ))}
          {deliveredProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict improved">Delivered</span></div></div>
          ))}
          <p className="wire-lede"><Link href="/wire/projects">Open Project Management</Link></p>
        </section>
      ) : null}

      {pane === "Business Goals" ? (
        <section className="chart" aria-label="Business Goals">
          <h3>Business Goals</h3>
          <p className="wire-lede">No goal record has a target or a baseline yet. These are the six measures on the executive overview, with the latest reading on file.</p>
          <table>
            <thead><tr><th>Measure</th><th>Current</th><th>Baseline</th><th>Target</th></tr></thead>
            <tbody>
              {questions.map((item) => (
                <tr key={item.id}><td>{item.question}</td><td>{item.value}</td><td>—</td><td>—</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {pane === "Roadmap" ? (
        <section className="chart" aria-label="Roadmap">
          <h3>Roadmap</h3>
          <p className="wire-lede">Open and completed work from the Productive file. Investment by track is not in the file. Hours stay on Project Management.</p>
          {openProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict early">In progress</span></div></div>
          ))}
          {deliveredProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict improved">Delivered</span></div></div>
          ))}
          <p className="wire-lede"><Link href="/wire/projects">Open Project Management</Link></p>
        </section>
      ) : null}

      {pane === "Playbook" ? (
        <section className="chart" aria-label="Playbook">
          <h3>Playbook</h3>
          <p className="wire-lede">Sources connected for {client.name}. A written playbook is not stored yet.</p>
          <ul className="status-list">
            <li><span>HubSpot</span><strong>Connected</strong></li>
            <li><span>Google Analytics 4</span><strong>Connected · whole property</strong></li>
            <li><span>Google Search Console</span><strong>Connected · precisionquincy.com</strong></li>
            <li><span>Google Ads</span><strong>Connected</strong></li>
            <li><span>Microsoft Advertising</span><strong>Connected</strong></li>
            <li><span>LinkedIn Ads</span><strong>Account only · no analytics rows</strong></li>
          </ul>
        </section>
      ) : null}

      {pane === "Maturity" ? (
        <section className="chart" aria-label="Maturity">
          <h3>Maturity</h3>
          <div className="wire-slot">No maturity score is recorded, so the January-to-now move on the portfolio stays empty.</div>
        </section>
      ) : null}

      {pane === "Discovery" ? (
        <section className="chart" aria-label="Discovery">
          <h3>Discovery</h3>
          <div className="wire-slot">No discovery notes are stored for {client.name} yet.</div>
        </section>
      ) : null}
    </div>
  );
}

export function PortalPreview() {
  const { client, scope } = useAudience();
  const [draft, setDraft] = useState<OverviewDraft>(emptyDraft);
  const [pane, setPane] = useState("Overview");
  useEffect(() => {
    if (scope !== "all") setDraft(readDraft(client.id));
  }, [client.id, scope]);
  if (scope === "all") return <p className="lede">Choose a client to preview the portal.</p>;
  if (client.standIn) {
    return (
      <div className="wire">
        <ClientLogo id={client.id} name={client.name} />
        <p className="lede">{client.name} is a stand-in. The portal has nothing to show for that client.</p>
      </div>
    );
  }
  const published = draft.status === "published";

  return (
    <div className="wire">
      <div className="portal-banner">Preview: what {client.name} sees. <Link href="/">Back to internal view</Link></div>
      <div className="wire-hero">
        <ClientLogo id={client.id} name={client.name} />
        <p className="wire-lede">Prepared by Weidert Group. Data as of December 7, 2026.</p>
        <div className="wire-filters">
          <button type="button" className="wire-btn" disabled>Download PDF</button>
        </div>
      </div>
      <div className="wire-bar">
        <nav className="wire-tabs" aria-label="Portal">
          {["Overview", "Goals", "Roadmap", "Paid Media", "Website", "Pipeline"].map((item) => (
            <button key={item} type="button" aria-pressed={pane === item} onClick={() => setPane(item)}>{item}</button>
          ))}
        </nav>
        <div className="wire-filters">
          <Select label="Range" value="file" onChange={() => undefined} options={[{ value: "file", label: "Latest period on file" }]} />
          <Select label="Compare" value="prior" onChange={() => undefined} options={[{ value: "prior", label: "vs prior period" }]} />
        </div>
      </div>
      {pane === "Overview" ? (
        <>
          <h2 className="wire-title-plain">2026 Year in Review</h2>
          <p className="wire-lede">{published ? (draft.lead || "The executive overview is published. No lead narrative was written.") : `Nothing has been published for ${client.name} yet. The internal overview holds the unpublished readings.`}</p>
        </>
      ) : (
        <section className="chart" aria-label={pane}>
          <h3>{pane}</h3>
          <div className="wire-slot">{published ? `${pane} is not a separate published tab. The executive overview is what ${client.name} can read.` : "This section has not been published."}</div>
        </section>
      )}
      <div className="wire-banner">What changed since your last visit is not recorded. Publish dates are not stored.</div>
      <div className="wire-split">
        <section className="chart" aria-label="Peer comparison">
          <h3>How you compare with peers</h3>
          <div className="wire-slot">Not enough peers yet. A cohort band needs five clients.</div>
        </section>
        <section className="chart" aria-label="Delivery status">
          <h3>Delivery status</h3>
          {openProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict early">In progress</span></div></div>
          ))}
          {deliveredProjects().map((project) => (
            <div className="wire-alert" key={project.name}><i /><div><strong>{project.name}</strong><span className="verdict improved">Delivered</span></div></div>
          ))}
          <p className="wire-note">No hours, budgets, or invoices appear in the portal.</p>
        </section>
      </div>
    </div>
  );
}
