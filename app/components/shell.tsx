"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AudienceProvider, useAudience, type ClientScope } from "@/lib/audience";
import { DashboardPeriodProvider, useDashboardPeriod } from "@/lib/dashboard-period";
import { PeriodProvider } from "@/lib/period";
import { fileBounds } from "@/lib/pipeline";
import { catalog, clampDate, grainLabel, grainOrder, longDate, periodLabel, type Grain } from "@/lib/spans";
import { accountInitials, accountLabel, type SessionPayload } from "@/lib/session";
import { productivePulled } from "@/lib/productive";
import { clients, decisionFor } from "@/lib/sample";
import { signOut } from "../login/actions";
import { ActionLink } from "./action-link";
import { Select } from "./ui/select";
import { ClientMark } from "./client-mark";
import { HealthLink, RailNav } from "./nav-link";

export function Shell({ session, theme, initialScope, children }: { session: SessionPayload | null; theme: "light" | "dark"; initialScope?: ClientScope; children: React.ReactNode }) {
  return (
    <AudienceProvider session={session} initialScope={initialScope}>
      <PeriodProvider>
        <DashboardPeriodProvider>
          <Frame session={session} theme={theme}>{children}</Frame>
        </DashboardPeriodProvider>
      </PeriodProvider>
    </AudienceProvider>
  );
}

function Frame({ session, theme, children }: { session: SessionPayload | null; theme: "light" | "dark"; children: React.ReactNode }) {
  const path = usePathname();
  const paid = path === "/paid" || path === "/wire/paid";
  const organic = path === "/website" || path === "/wire/website" || path === "/search";
  const track = path === "/growth" || path === "/leads" || path === "/enablement" || path === "/outbound";
  const home = path === "/";
  const wireHome = path === "/wire";
  const projects = path === "/projects" || path === "/wire/projects";
  const pipeline = path === "/pipeline" || path === "/wire/pipeline";
  const settings = path === "/settings";
  const onboarding = path === "/onboarding";
  const clientInfo = path === "/clients";
  const portal = path === "/portal";
  const titled = home || wireHome || paid || organic || projects || settings || pipeline || onboarding || clientInfo || portal || track;
  const { client, scope } = useAudience();
  const viewingAll = scope === "all";
  const workRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const node = workRef.current;
    if (!node) return;
    const ownScroll = () => node.scrollHeight > node.clientHeight + 1;
    const onScroll = () => setScrolled((ownScroll() ? node.scrollTop : window.scrollY) > 4);
    onScroll();
    node.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      node.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
    };
  }, [path]);
  if (path === "/login" || path.startsWith("/login/") || path === "/setup" || path === "/enter") return children;
  const holder = <AccountHolder session={session} theme={theme} />;
  const projectNote = projects && (viewingAll || !client.standIn)
    ? viewingAll
      ? `All clients. Productive, ${productivePulled}. Totals leave out stand-ins.`
      : `Productive, ${productivePulled}.`
    : undefined;
  const pipelineNote = pipeline && (viewingAll || !client.standIn)
    ? viewingAll
      ? "All clients. HubSpot, through December 7, 2026. Totals leave out stand-ins."
      : "HubSpot, through December 7, 2026."
    : undefined;
  const paidNote = paid && viewingAll ? "All clients. Totals leave out stand-ins." : undefined;
  const websiteNote = organic && viewingAll ? "All clients. Totals leave out stand-ins." : undefined;
  const aggregate = home || wireHome || settings || projects || paid || organic || pipeline || onboarding || clientInfo || portal || track;
  const wire = path === "/wire" || path.startsWith("/wire/");
  const title = home
    ? viewingAll ? "Overview" : "Executive Overview"
    : wireHome
      ? viewingAll ? "Portfolio" : "Overview"
      : paid
        ? !viewingAll && path === "/paid" ? "Paid Demand Capture" : "Paid Media"
        : organic
          ? path === "/search" ? "Search Visibility" : "Website"
          : projects
            ? "Project Management"
            : settings
              ? "Settings"
              : pipeline
                ? "Pipeline"
                : onboarding
                  ? "New Client Onboarding"
                  : clientInfo
                    ? "Client Information"
                    : path === "/growth"
                      ? "Growth Engine"
                      : path === "/leads"
                        ? "Lead Conversion & Nurturing"
                        : path === "/enablement"
                          ? "Sales Enablement"
                          : path === "/outbound"
                            ? "Outbound & Target Account"
                            : portal
                              ? "Portal preview"
                              : "WGI 360";

  return (
    <div className={wire || portal ? "app wire-app" : "app"}>
      <a className="skip" href="#work">
        Skip to the week
      </a>
      {wire ? <TopBar session={session} theme={theme} /> : portal ? null : <Rail session={session} theme={theme} />}
      <div className="work" id="work" ref={workRef}>
        {wire || portal ? null : <AppBar title={title} />}
        {titled || viewingAll ? null : <Band />}
        <div className="sheet">
          {viewingAll && !aggregate ? <ChooseClient /> : children}
        </div>
      </div>
    </div>
  );
}

function AppBar({ title }: { title: string }) {
  const period = useDashboardPeriod();
  return (
    <header className="app-bar">
      <h1>{title}</h1>
      <div className="app-bar-tools">
        <Select
          label="Period"
          value={period.grain}
          onChange={(value) => period.chooseGrain(value as Grain)}
          options={grainOrder.map((item) => ({ value: item, label: grainLabel[item] }))}
        />
        {period.grain === "custom" ? (
          <>
            <input type="date" aria-label="Period from" min={fileBounds.min} max={period.periodTo} value={period.periodFrom} onChange={(event) => period.setPeriodFrom(clampDate(event.target.value, fileBounds.min, period.periodTo))} />
            <input type="date" aria-label="Period to" min={period.periodFrom} max={fileBounds.max} value={period.periodTo} onChange={(event) => period.setPeriodTo(clampDate(event.target.value, period.periodFrom, fileBounds.max))} />
          </>
        ) : (
          <Select
            label={periodLabel[period.grain]}
            value={period.current.id}
            onChange={period.setPeriodId}
            options={catalog[period.grain].map((item) => ({ value: item.id, label: item.label }))}
          />
        )}
        <span className="compare-chip">{period.comparison}</span>
        <span className="as-of">Data as of {longDate(fileBounds.max)}</span>
      </div>
    </header>
  );
}

function PageTitle({ title, note, account, scrolled }: { title: string; note?: string; account: React.ReactNode; scrolled?: boolean }) {
  return (
    <header className={scrolled ? "page-head is-scrolled" : "page-head"}>
      <div className="page-titles">
        <h1>{title}</h1>
        {note ? <p>{note}</p> : null}
      </div>
      {account}
    </header>
  );
}

function AccountHolder({ session, theme, mast }: { session: SessionPayload | null; theme: "light" | "dark"; mast?: boolean }) {
  const role = session?.role === "wgi" ? "wgi" : "client";
  const label = session ? accountLabel(session) : "Account";
  return (
    <div className="account-slot">
      {session?.role === "wgi" && !mast ? <Account session={session} /> : null}
      <AccountMenu role={role} theme={theme} mast={mast} label={label} />
    </div>
  );
}

function TopBar({ session, theme }: { session: SessionPayload | null; theme: "light" | "dark" }) {
  const path = usePathname();
  const { audience, client, scope, allowed, role, setScope } = useAudience();
  const canViewAll = role === "wgi" && allowed.length > 1;
  const choices = Object.values(clients).filter((item) => allowed.includes(item.id));
  const here = path === "/wire" ? "/" : path.startsWith("/wire/") ? path.slice(5) : path;
  const analytics = here === "/projects" || here === "/paid" || here === "/website" || here === "/pipeline";
  const analyticsLabel = here === "/paid" ? "Paid Media" : here === "/website" ? "Website" : here === "/pipeline" ? "Pipeline" : "Project Management";
  const asOf = here === "/projects" ? "December 2, 2026" : here === "/website" ? "December 5, 2026" : "December 7, 2026";
  const crumbs = path === "/settings"
    ? ["Settings"]
    : path === "/onboarding"
      ? ["All Clients", "New Client Onboarding"]
      : path === "/clients"
        ? ["All Clients", "Client Information"]
        : path === "/home"
          ? ["Home"]
          : analytics
            ? scope === "all" ? ["All Clients", "Analytics", analyticsLabel] : ["All Clients", client.name, "Analytics", analyticsLabel]
            : scope === "all"
              ? ["All Clients"]
              : ["All Clients", client.name, "Overview"];
  const openOverview = () => {
    if (scope === "all") setScope(allowed.find((id) => !clients[id].standIn) ?? allowed[0]);
  };

  return (
    <header className="mast">
      <div className="mast-row">
        <div className="mast-brand">
          <strong>WGI 360</strong>
          <span className="mast-crumb">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb}-${index}`}>{index ? " › " : ""}{crumb}</span>
            ))}
          </span>
        </div>
        <div className="mast-tools">
          {choices.length > 1 ? (
            <Select
              label="Jump to client"
              value={scope}
              onChange={(value) => setScope(value as ClientScope)}
              options={[
                ...(canViewAll ? [{ value: "all", label: "Jump to client" }] : []),
                ...choices.map((item) => ({ value: item.id, label: `${item.name}${item.standIn ? " (stand-in)" : ""}` })),
              ]}
            />
          ) : null}
          <span className="mast-asof">Data as of {asOf}</span>
          <AccountHolder session={session} theme={theme} mast />
        </div>
      </div>
      <div className="mast-nav">
        <nav aria-label="Primary">
          {audience === "strategist" ? <Link href="/home" aria-current={path === "/home" ? "page" : undefined}>Home</Link> : null}
          {canViewAll ? (
            <Link href="/wire" aria-current={path === "/wire" && scope === "all" ? "page" : undefined} onClick={() => setScope("all")}>All Clients</Link>
          ) : null}
          <Link href="/" aria-current={path === "/" && scope !== "all" ? "page" : undefined} onClick={openOverview}>Client Overview</Link>
          <Link href={analytics ? path : "/wire/projects"} aria-current={analytics ? "page" : undefined}>Client Analytics</Link>
        </nav>
        {role === "wgi" && scope !== "all" ? <Link className="mast-preview" href="/portal">Preview client portal</Link> : null}
      </div>
    </header>
  );
}

function Account({ session }: { session: SessionPayload }) {
  const path = usePathname();
  const [hidePhoto, setHidePhoto] = useState(false);
  const label = accountLabel(session);
  const detail = session.name && session.email ? `${session.name}, ${session.email}` : label;
  useEffect(() => {
    setHidePhoto(false);
  }, [session.photo, session.email]);

  return (
    <Link href="/settings" className="account" aria-current={path === "/settings" ? "page" : undefined} aria-label={`Signed in as ${detail}`}>
      {session.photo && !hidePhoto ? (
        <img className="account-mark" src="/account/photo" alt="" onError={() => setHidePhoto(true)} />
      ) : (
        <span className="account-mark" aria-hidden="true">{accountInitials(session)}</span>
      )}
      <span className="account-label">{label}</span>
    </Link>
  );
}

function Rail({ session, theme }: { session: SessionPayload | null; theme: "light" | "dark" }) {
  const { audience, client, scope, allowed, setScope, role } = useAudience();
  const home = audience === "strategist" ? "/home" : "/";
  const choices = Object.values(clients).filter((item) => allowed.includes(item.id));
  const standIns = choices.filter((item) => item.standIn).length;
  const choose = (next: ClientScope) => setScope(next);

  return (
    <aside className={scope === "all" ? "rail" : "rail overview-rail"}>
      <div className="client-switch">
        <ClientMark id={scope === "all" ? "all" : client.id} />
        <div>
          {choices.length > 1 ? (
            <Select
              label="Open client"
              value={scope}
              onChange={(value) => choose(value as ClientScope)}
              options={[
                { value: "all", label: "All clients" },
                ...choices.map((item) => ({ value: item.id, label: `${item.name}${item.standIn ? " (stand-in)" : ""}` })),
              ]}
            />
          ) : (
            <Link href={home}>{client.name}</Link>
          )}
          <small>
            {scope === "all"
              ? `${choices.length} clients${standIns ? `, ${standIns} stand-in${standIns === 1 ? "" : "s"}` : ""}`
              : client.standIn
                ? "Stand-in"
                : client.place}
          </small>
        </div>
      </div>
      <RailNav />
      {role === "wgi" ? (
        <div className="rail-internal">
          <p>Internal</p>
          <HealthLink />
        </div>
      ) : null}
      <div className="rail-foot">
        {session ? <Account session={session} /> : null}
        <AccountMenu role={role} theme={theme} />
        <form action={signOut}>
          <button className="sign-out" type="submit">Sign out</button>
        </form>
      </div>
    </aside>
  );
}

function ChooseClient() {
  const { allowed, setScope } = useAudience();
  const choices = Object.values(clients).filter((item) => allowed.includes(item.id));
  return (
    <>
      <p className="lede">This tab is one client. All clients stays on Overview.</p>
      <ul className="client-picks">
        {choices.map((item) => (
          <li key={item.id}>
            <ClientMark id={item.id} />
            <span>
              <strong>{item.name}</strong>
              <small>{item.standIn ? "Stand-in. No warehouse rows." : item.place}</small>
            </span>
            <button type="button" onClick={() => setScope(item.id)}>Open</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function AccountMenu({ role, theme, mast, label }: { role: "wgi" | "client"; theme: "light" | "dark"; mast?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(theme === "dark");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    document.cookie = `wgi360_theme=${next ? "dark" : "light"};path=/;max-age=31536000;samesite=lax`;
  }

  return (
    <div className="gear-wrap" ref={menuRef}>
      <button type="button" className={mast ? "mast-user" : "gear"} aria-expanded={open} aria-haspopup="menu" aria-label={mast ? label : "Settings"} onClick={() => setOpen((value) => !value)}>
        {mast ? label : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
          </svg>
        )}
      </button>
      {open ? (
        <div className="gear-menu" role="menu">
          {role === "wgi" ? (
            <>
              <Link href="/setup?part=profile" role="menuitem" onClick={() => setOpen(false)}>Update profile</Link>
              <Link href="/setup?part=roster" role="menuitem" onClick={() => setOpen(false)}>Update client roster</Link>
              <Link href="/onboarding" role="menuitem" onClick={() => setOpen(false)}>New Client Onboarding</Link>
              {mast ? <Link href="/clients" role="menuitem" onClick={() => setOpen(false)}>Client Information</Link> : null}
              {mast ? <Link href="/settings" role="menuitem" onClick={() => setOpen(false)}>Settings</Link> : null}
              {mast ? <Link href="/" role="menuitem" onClick={() => setOpen(false)}>Legacy version</Link> : <Link href="/wire" role="menuitem" onClick={() => setOpen(false)}>Wireframe version</Link>}
            </>
          ) : null}
          <Link href="/enter" role="menuitem" onClick={() => setOpen(false)}>Choose a view</Link>
          <button type="button" role="menuitemcheckbox" aria-checked={dark} onClick={toggleTheme}>
            Dark mode
            <span className={dark ? "switch on" : "switch"} aria-hidden="true"><i /></span>
          </button>
          {mast ? (
            <form action={signOut}>
              <button type="submit" role="menuitem">Sign out</button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Band() {
  const path = usePathname();
  const { audience, clientId } = useAudience();
  const decision =
    path === "/home" && audience === "strategist"
      ? {
          heading: "Two Sources Are Held",
          figure: "2",
          detail:
            "Microsoft Advertising is 7 days late for Precision Quincy. HubSpot missed Nov 17 for Northline, a stand-in.",
          action: "Open sources",
          href: "/sources",
        }
      : decisionFor(clientId, path === "/home" ? "/" : path);

  return (
    <section className="band" id="decision" aria-label="Next decision">
      <div className="band-copy">
        <h1>
          {decision.heading}
          <span>{decision.figure}</span>
        </h1>
        <p>{decision.detail}</p>
      </div>
      <ActionLink id="decision-action" href={decision.href}>
        {decision.action}
      </ActionLink>
    </section>
  );
}
