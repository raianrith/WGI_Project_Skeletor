"use client";

import { Database } from "lucide-react";
import { useAudience } from "@/lib/audience";
import type { AccessPerson } from "@/lib/data-access";
import {
  checkedOn,
  creditsWindow,
  dailyCredits,
  ga4Spam,
  pricing,
  schedule,
  sources,
  syncRuns,
  workspaceCredits30,
  type DataSource,
  type SyncRun,
} from "@/lib/data-sources";
import { longDate } from "@/lib/spans";
import { Metric, number, PageSection } from "./search-parts";
import { SourceLogo } from "./source-logo";
import { Card } from "./ui/card";
import { EmptyState } from "./ui/empty-state";

const zone = "America/Chicago";
const dayFormat = new Intl.DateTimeFormat("en-US", { timeZone: zone, month: "short", day: "numeric", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
const shortDay = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
const fullDay = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
const DAY = 86400000;

const day = (iso: string) => dayFormat.format(new Date(iso));
const time = (iso: string) => `${timeFormat.format(new Date(iso))} Central`;
const dateOnly = (iso: string) => shortDay.format(new Date(`${iso}T00:00:00Z`));
const fullDate = (iso: string) => fullDay.format(new Date(`${iso}T00:00:00Z`));
const money = (value: number) => `$${value.toFixed(2)}`;
const megabytes = (value: number) => (value >= 100 ? `${Math.round(value)} MB` : value >= 1 ? `${value.toFixed(1)} MB` : "Under 1 MB");
const share = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

const kindName: Record<SyncRun[4], string> = { initial: "First sync", scheduled: "Weekly", manual: "Manual", backfill: "History backfill" };
const healthName = { fresh: "Up to date", due: "Due for a refresh", idle: "Connected, no activity" } as const;
const healthClass = { fresh: "lead-status is-done", due: "lead-status is-fix", idle: "lead-status" } as const;
const paidBy: Record<string, string> = {
  "hubspot-ads": "Free, HubSpot API",
  "linkedin-organic": "Free export",
  "bing-webmaster": "Free export",
  semrush: "Weidert’s Semrush plan",
  "screaming-frog": "Free version",
};

function nextRefresh(now: string) {
  let next = Date.parse(`${schedule.next}T14:00:00Z`);
  const at = Date.parse(now);
  while (next + 2 * 3600000 < at) next += 7 * DAY;
  return { iso: new Date(next).toISOString(), days: Math.max(0, Math.ceil((next - at) / DAY)) };
}

export function DataPortal({ access, viewer, now }: { access: Record<string, AccessPerson[]>; viewer: string | null; now: string }) {
  const { client, clientId } = useAudience();
  const list = client.standIn ? [] : sources[clientId] ?? [];
  const runs = client.standIn ? [] : syncRuns[clientId] ?? [];
  const people = access[clientId] ?? [];

  return (
    <div className="data-page">
      {list.length ? <Overview list={list} now={now} /> : <NoSources name={client.name} />}
      {list.length ? <SourceTable list={list} now={now} /> : null}
      {list.length ? <Coverage list={list} /> : null}
      {list.length ? <Costs list={list} /> : null}
      <Access people={people} viewer={viewer} name={client.name} />
      {runs.length ? <Syncs runs={runs} list={list} /> : null}
    </div>
  );
}

function NoSources({ name }: { name: string }) {
  return (
    <PageSection id="data-sources" title="Sources We Use" summary={`The systems that feed ${name}’s dashboards.`}>
      <Card>
        <EmptyState icon={<Database size={20} />} title={`No Sources Are Connected For ${name} Yet`} explanation="Once a source is connected, its refresh schedule, coverage, and cost show up here." />
      </Card>
    </PageSection>
  );
}

function Overview({ list, now }: { list: DataSource[]; now: string }) {
  const synced = list.filter((source) => source.delivery === "airbyte");
  const imported = list.length - synced.length;
  const active = list.filter((source) => source.health !== "idle").length;
  const latest = synced.map((source) => source.lastRefresh).sort().at(-1)!;
  const next = nextRefresh(now);
  const records = list.reduce((sum, source) => sum + source.records, 0);
  const stored = list.reduce((sum, source) => sum + source.megabytes, 0);
  const due = list.filter((source) => source.health === "due").length;
  return (
    <PageSection id="data-overview" title="Data Health At A Glance" summary="What is connected, how current it is, and when it refreshes next.">
      <div className="score">
        <Metric
          name="Active Sources"
          about="Sources sending data into the warehouse. A source connected with nothing to send, like an ad account with no campaigns, is left out."
          value={`${active} of ${list.length}`}
          change={null}
          notes={[`${synced.length} sync automatically; ${imported} arrive as file imports.`]}
        />
        <Metric
          name="Last Refresh"
          about="When the most recent automatic sync finished. Every automatic source refreshes in the same weekly window."
          value={day(latest).replace(/, \d{4}$/, "")}
          change={null}
          notes={[`${time(latest)}.`, `All ${synced.length} automatic syncs succeeded.`]}
        />
        <Metric
          name="Next Refresh"
          about={`Automatic sources sync every ${schedule.day} morning. File imports refresh when someone runs a new export.`}
          value={day(next.iso).replace(/, \d{4}$/, "")}
          change={null}
          notes={[next.days === 0 ? "Today, around 8 AM Central." : `${schedule.day}, around 8 AM Central; in ${next.days} ${next.days === 1 ? "day" : "days"}.`, due ? `${due} file imports are due for a refresh.` : "File imports are current."]}
        />
        <Metric
          name="Data Stored"
          about="Everything held in the warehouse for this client, including indexes."
          value={megabytes(stored)}
          change={null}
          notes={[`${number(records)} records.`]}
        />
      </div>
    </PageSection>
  );
}

function SourceTable({ list, now }: { list: DataSource[]; now: string }) {
  const next = nextRefresh(now);
  return (
    <PageSection id="data-sources" title="Sources We Use" summary="Each system we pull from, what it powers in the dashboard, and how it stays current.">
      <figure className="chart">
        <figcaption>Connected Sources</figcaption>
        <div className="table-scroll">
          <table className="plain search-table data-sources">
            <thead>
              <tr>
                <th>Source</th>
                <th>Powers</th>
                <th>Arrives</th>
                <th>Last refresh</th>
                <th>Next refresh</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((source) => (
                <tr key={source.id}>
                  <td>
                    <span className="data-name"><SourceLogo name={source.logo} />{source.name}</span>
                    <span className="data-sub">{source.what}</span>
                  </td>
                  <td>
                    {source.feeds.length ? (
                      <span className="data-chips">{source.feeds.map((page) => <span key={page} className="data-chip">{page}</span>)}</span>
                    ) : (
                      <span className="data-sub">Stored for upcoming pages</span>
                    )}
                  </td>
                  <td>{source.delivery === "airbyte" ? "Weekly sync" : "File import"}</td>
                  <td>
                    {day(source.lastRefresh)}
                    <span className="data-sub">{time(source.lastRefresh)}</span>
                  </td>
                  <td>
                    {source.delivery === "airbyte" ? day(next.iso) : "When re-exported"}
                    {source.delivery === "airbyte" ? <span className="data-sub">Around 8 AM Central</span> : null}
                  </td>
                  <td>
                    <span className={healthClass[source.health]}>{healthName[source.health]}</span>
                    <span className="data-sub">{source.healthNote}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="chart-note">Weekly syncs run through Airbyte into Supabase every {schedule.day} morning. File imports are exports someone at Weidert loads by hand or by script.</p>
      </figure>
    </PageSection>
  );
}

const axisFrom = Date.parse("2025-01-01T00:00:00Z");
const axisTo = Date.parse("2027-01-01T00:00:00Z");
const axisTicks = ["2025-01-01", "2025-04-01", "2025-07-01", "2025-10-01", "2026-01-01", "2026-04-01", "2026-07-01", "2026-10-01"];
const place = (iso: string) => ((Date.parse(`${iso}T00:00:00Z`) - axisFrom) / (axisTo - axisFrom)) * 100;
const tickName = (iso: string) => {
  const [year, month] = iso.split("-");
  return month === "01" ? year : ["", "", "", "Apr", "", "", "Jul", "", "", "Oct"][Number(month) - 1];
};

function Coverage({ list }: { list: DataSource[] }) {
  const sorted = [...list].sort((left, right) => (left.covers?.from ?? "9999").localeCompare(right.covers?.from ?? "9999"));
  const stored = list.reduce((sum, source) => sum + source.megabytes, 0);
  const bySize = [...list].sort((left, right) => right.megabytes - left.megabytes);
  const ga4 = list.find((source) => source.id === "ga4");
  return (
    <PageSection id="data-coverage" title="How Far Back The Data Goes" summary="The dates each source covers, and how much of it we hold.">
      <figure className="chart">
        <figcaption>Date Coverage By Source</figcaption>
        <div className="data-timeline">
          <div className="data-axis" aria-hidden="true">
            <span />
            <div className="data-axis-track">
              {axisTicks.map((tick) => <span key={tick} style={{ left: `${place(tick)}%` }}>{tickName(tick)}</span>)}
            </div>
            <span />
          </div>
          <ol>
            {sorted.map((source) => {
              const left = source.covers ? place(source.covers.from) : 0;
              const width = source.covers ? Math.max(0.6, place(source.covers.to) - left) : 0;
              return (
                <li key={source.id}>
                  <span className="data-name"><SourceLogo name={source.logo} />{source.name}</span>
                  <span className="data-track">
                    {axisTicks.map((tick) => <i key={tick} style={{ left: `${place(tick)}%` }} />)}
                    {source.covers ? <b className={width < 2 ? "dot" : undefined} style={{ left: `${left}%`, width: `${width}%` }} /> : null}
                  </span>
                  <span className="data-range">
                    {source.covers
                      ? source.covers.from === source.covers.to
                        ? `${fullDate(source.covers.from)} only`
                        : `${fullDate(source.covers.from)} to ${fullDate(source.covers.to)}`
                      : source.coverNote}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="chart-note">GA4 starts when its tag went live on the site. Google Ads and Microsoft Advertising carry their full account history. HubSpot records start with the June 2025 import.</p>
      </figure>

      <figure className="chart">
        <figcaption>Records And Storage</figcaption>
        {ga4 ? (
          <p className="search-takeaway">
            GA4 takes {share(ga4.megabytes, stored)} of the storage, and {share(ga4Spam.rows, ga4Spam.of)} of its page rows are spam hits sent under infratrol.com. Filtering them out would shrink storage and the weekly sync.
          </p>
        ) : null}
        <ol className="lead-funnel data-sizes">
          {bySize.map((source) => (
            <li key={source.id}>
              <span className="lead-funnel-name">{source.name}</span>
              <span className="lead-funnel-track"><span style={{ width: `${Math.max(0.8, (source.megabytes / bySize[0].megabytes) * 100)}%` }} /></span>
              <span className="lead-funnel-num">{megabytes(source.megabytes)}</span>
              <span className="lead-funnel-rate">{number(source.records)} {source.records === 1 ? "record" : "records"}</span>
            </li>
          ))}
        </ol>
        <p className="chart-note">Storage includes indexes. Records count rows across every table for that source, as of {longDate(checkedOn)}.</p>
      </figure>
    </PageSection>
  );
}

function Costs({ list }: { list: DataSource[] }) {
  const metered = list.filter((source) => source.credits30 != null);
  const credits = metered.reduce((sum, source) => sum + (source.creditsUnder ? 0 : source.credits30!), 0);
  const tiny = metered.filter((source) => source.creditsUnder).length;
  const allTime = dailyCredits.reduce((sum, [, value]) => sum + value, 0);
  const overage = Math.max(0, workspaceCredits30 - pricing.includedCredits);
  const ga4 = list.find((source) => source.id === "ga4");
  const peak = Math.max(...dailyCredits.map(([, value]) => value));
  const sorted = [...list].sort((left, right) => (right.credits30 ?? -1) - (left.credits30 ?? -1));
  return (
    <PageSection id="data-cost" title="What The Data Costs" summary="Airbyte charges credits for the rows it moves. File imports and storage carry no per-client charge, and no AI tokens are used.">
      <div className="score">
        <Metric
          name="Credits Used"
          about="Airbyte credits this client’s connections used in the last 30 days, as Airbyte reports them."
          value={credits.toFixed(2)}
          change={null}
          notes={[`${longDate(creditsWindow.from).replace(/, \d{4}$/, "")} through ${longDate(creditsWindow.to)}.`, tiny ? `${tiny} small connections used under 0.01 each.` : ""].filter(Boolean)}
        />
        <Metric
          name="Estimated Value"
          about={`Credits priced at the ${pricing.plan} plan rate of $${pricing.usdPerCredit} per credit.`}
          value={money(credits * pricing.usdPerCredit)}
          change={null}
          notes={[`At $${pricing.usdPerCredit} per credit.`, `${money(allTime * pricing.usdPerCredit)} since the first sync.`]}
        />
        <Metric
          name="Share Of Workspace"
          about="This client’s credits as a share of everything the Weidert Airbyte workspace used in the same 30 days."
          value={share(credits, workspaceCredits30)}
          change={null}
          notes={[`Of ${workspaceCredits30.toFixed(2)} workspace credits.`]}
        />
        <Metric
          name="Extra Charges"
          about={`The ${pricing.plan} plan costs $${pricing.monthlyBase} a month and includes ${pricing.includedCredits} credits. Only credits beyond that are billed.`}
          value={money(overage * pricing.usdPerCredit)}
          change={null}
          notes={[overage ? `The workspace went ${overage.toFixed(2)} credits over its allowance.` : `The workspace stayed within its ${pricing.includedCredits} included credits.`]}
        />
      </div>

      <figure className="chart">
        <figcaption>Credits By Sync Day</figcaption>
        {ga4 ? <p className="search-takeaway">GA4 drives {share(ga4.credits30 ?? 0, credits)} of this client’s credits because the spam page views add tens of thousands of rows to every weekly sync.</p> : null}
        <div className="data-bars" role="img" aria-label="Credits used on each day a sync ran">
          {dailyCredits.map(([date, value]) => {
            const height = Math.max(1.5, (value / peak) * 86);
            return (
              <div key={date} className="data-bar">
                <span className="data-bar-plot">
                  <span className="data-bar-value" style={{ bottom: `calc(${height}% + 4px)` }}>{value >= 0.01 ? value.toFixed(2) : "<0.01"}</span>
                  <span className="data-bar-fill" style={{ height: `${height}%` }} />
                </span>
                <span className="data-bar-label">{dateOnly(date)}</span>
              </div>
            );
          })}
        </div>
        <p className="chart-note">Airbyte’s estimate for each day a sync ran, at {pricing.creditsPerMillionRows} credits per million rows. Weekly syncs land on Mondays; the other days are first syncs, backfills, and manual runs.</p>
      </figure>

      <figure className="chart">
        <figcaption>Cost By Source</figcaption>
        <div className="table-scroll">
          <table className="plain search-table data-costs">
            <thead>
              <tr>
                <th>Source</th>
                <th>Paid through</th>
                <th className="num">Credits</th>
                <th className="num">Estimated cost</th>
                <th className="num">Rows synced</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((source) => (
                <tr key={source.id}>
                  <td className="search-label"><span className="data-name"><SourceLogo name={source.logo} />{source.name}</span></td>
                  <td>{source.credits30 == null ? paidBy[source.id] ?? "Free" : "Airbyte credits"}</td>
                  <td className="num">{source.credits30 == null ? "—" : source.creditsUnder ? "<0.01" : source.credits30.toFixed(2)}</td>
                  <td className="num">{source.credits30 == null ? "$0.00" : source.creditsUnder ? "<$0.05" : money(source.credits30 * pricing.usdPerCredit)}</td>
                  <td className="num">{source.recordsSynced ? number(source.recordsSynced) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="chart-note">
          Credits cover the last 30 days. Rows synced count everything Airbyte moved since each connection started. The credit price rose from ${pricing.earlierRate.toFixed(2)} to ${pricing.usdPerCredit} on {longDate(pricing.rateChanged)}; pricing checked {longDate(pricing.reviewedOn)}. Supabase storage is shared across clients under one plan.
        </p>
      </figure>
    </PageSection>
  );
}

function Access({ people, viewer, name }: { people: AccessPerson[]; viewer: string | null; name: string }) {
  const signedIn = people.filter((person) => person.open || person.email === viewer).length;
  const status = (person: AccessPerson) => {
    if (person.email === viewer) return { label: "Viewing now", tone: "lead-status is-done" };
    if (person.open) return { label: "Signed in", tone: "lead-status is-in-progress" };
    return { label: person.signedInAt ? "Signed out" : "Not signed in yet", tone: "lead-status" };
  };
  return (
    <PageSection id="data-access" title="Who Has Access" summary={`Everyone who can open ${name}’s dashboards, and who is signed in right now.`}>
      <div className="score data-score-two">
        <Metric name="People With Access" value={number(people.length)} change={null} notes={[`${people.filter((person) => person.side === "weidert").length} at Weidert; ${people.filter((person) => person.side === "client").length} client ${people.filter((person) => person.side === "client").length === 1 ? "login" : "logins"}.`]} />
        <Metric name="Signed In Now" value={number(signedIn)} change={null} notes={["Sessions last 14 days unless someone signs out."]} />
      </div>
      <figure className="chart">
        <figcaption>Access List</figcaption>
        <div className="table-scroll">
          <table className="plain search-table data-access">
            <thead>
              <tr>
                <th>Person</th>
                <th>Team</th>
                <th>Can see</th>
                <th>Signs in with</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => {
                const state = status(person);
                return (
                  <tr key={person.email}>
                    <td>
                      {person.name}
                      <span className="data-sub">{person.email}</span>
                    </td>
                    <td>{person.side === "weidert" ? "Weidert" : "Client"}</td>
                    <td>{person.reach === "all" ? "Every client" : `${name} only`}</td>
                    <td>{person.method}</td>
                    <td>
                      <span className={state.tone}>{state.label}</span>
                      <span className="data-sub">
                        {person.open && person.until
                          ? `Since ${day(person.signedInAt!)}; until ${day(person.until)}`
                          : person.signedInAt
                            ? `Last signed in ${day(person.signedInAt)}`
                            : "\u00A0"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="chart-note">
          {viewer && !people.some((person) => person.email === viewer) ? `You are signed in as ${viewer}. ` : ""}
          Weidert access comes from each person’s profile; client logins are set on the server. Sign-ins are recorded from {longDate(checkedOn)} on.
        </p>
      </figure>
    </PageSection>
  );
}

function Syncs({ runs, list }: { runs: SyncRun[]; list: DataSource[] }) {
  const names = Object.fromEntries(list.map((source) => [source.id, source]));
  const recent = runs.slice(0, 12);
  const failed = runs.filter((run) => run[3] !== "Succeeded");
  const since = runs.at(-1)![2];
  return (
    <PageSection id="data-syncs" title="Recent Syncs" summary="The latest runs from every automatic source, so a missed or failed sync is easy to spot.">
      <figure className="chart">
        <figcaption>Latest Runs</figcaption>
        <p className="search-takeaway">
          {runs.length - failed.length} of {runs.length} runs since {dateOnly(since)} succeeded.
          {failed.length ? ` The ${failed.length} that did not were ${[...new Set(failed.map((run) => names[run[0]]?.name))].join(" and ")} setup attempts; the next run succeeded.` : ""}
        </p>
        <div className="table-scroll">
          <table className="plain search-table data-runs">
            <thead>
              <tr>
                <th>Finished</th>
                <th>Source</th>
                <th>Run</th>
                <th className="num">Rows</th>
                <th className="num">Took</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((run, index) => (
                <tr key={`${run[0]}-${run[1] ?? run[2]}-${index}`}>
                  <td>
                    {run[1] ? day(run[1]) : longDate(run[2])}
                    <span className="data-sub">{run[1] ? time(run[1]) : "\u00A0"}</span>
                  </td>
                  <td className="search-label"><span className="data-name"><SourceLogo name={names[run[0]]?.logo ?? ""} />{names[run[0]]?.name ?? run[0]}</span></td>
                  <td>{kindName[run[4]]}</td>
                  <td className="num">{run[5] == null ? "—" : number(run[5])}</td>
                  <td className="num">{run[6] >= 60 ? `${Math.floor(run[6] / 60)}m ${String(Math.round(run[6] % 60)).padStart(2, "0")}s` : `${Math.round(run[6])}s`}</td>
                  <td><span className={run[3] === "Succeeded" ? "lead-status is-done" : "lead-status is-fix"}>{run[3]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="chart-note">From Airbyte’s job history, checked {longDate(checkedOn)}. Times are Central.</p>
      </figure>
    </PageSection>
  );
}
