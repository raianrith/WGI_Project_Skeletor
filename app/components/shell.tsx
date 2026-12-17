"use client";

import Link from "next/link";
import { ChevronDown, Database, HeartPulse, LayoutDashboard, Settings } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { AudienceProvider, useAudience, type ClientScope } from "@/lib/audience";
import { DashboardPeriodProvider, useDashboardPeriod } from "@/lib/dashboard-period";
import { PeriodProvider } from "@/lib/period";
import { fileBounds } from "@/lib/file-bounds";
import { paidPlatformOrder, platformLabel, type PaidPlatformId } from "@/lib/paid";
import { catalog, clampDate, grainLabel, grainOrder, longDate, periodLabel, type Grain } from "@/lib/spans";
import { accountInitials, accountLabel, type SessionPayload } from "@/lib/session";
import { productivePulled } from "@/lib/productive";
import { clients, decisionFor } from "@/lib/sample";
import { signOut } from "../login/actions";
import { ActionLink } from "./action-link";
import { Select } from "./ui/select";
import { ClientMark } from "./client-mark";
import { RailNav } from "./nav-link";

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
  const paid = path === "/paid";
  const organic = path === "/website" || path === "/search";
  const track = path === "/growth" || path === "/leads" || path === "/enablement" || path === "/outbound" || path === "/campaigns" || path === "/data";
  const home = path === "/";
  const wireHome = path === "/wire";
  const projects = path === "/projects";
  const pipeline = path === "/pipeline";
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
  const title = home
    ? viewingAll ? "Overview" : "Executive Overview"
    : wireHome
      ? "All Clients Health"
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
                            : path === "/campaigns"
                              ? "Campaigns"
                              : path === "/data"
                                ? "Client Data Portal"
                                : portal
                              ? "Portal preview"
                              : "WGI 360";

  return (
    <div className={portal ? "app wire-app" : "app"}>
      <a className="skip" href="#work">
        Skip to the week
      </a>
      {portal ? null : <Rail session={session} theme={theme} />}
      <div className="work" id="work" ref={workRef}>
        {portal ? null : <AppBar title={title} growth={path === "/growth"} plain={path === "/data" || wireHome} platforms={path === "/paid"} />}
        {path === "/growth" ? <div id="growth-banner" /> : null}
        {titled || viewingAll ? null : <Band />}
        <div className="sheet">
          {viewingAll && !aggregate ? <ChooseClient /> : children}
        </div>
      </div>
    </div>
  );
}

function AppBar({ title, growth = false, plain = false, platforms = false }: { title: string; growth?: boolean; plain?: boolean; platforms?: boolean }) {
  const period = useDashboardPeriod();
  return (
    <header className="app-bar">
      <div className="app-bar-inner">
      <h1>{title}</h1>
      {plain ? null : growth ? <div className="app-bar-tools" id="growth-tools" /> : <div className="app-bar-tools">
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
        {platforms ? (
          <Select
            label="Platforms"
            multiple
            allLabel="All platforms"
            placeholder="No platforms"
            value={period.platforms}
            onChange={(value) => period.setPlatforms(value.filter((item): item is PaidPlatformId => (paidPlatformOrder as readonly string[]).includes(item)))}
            options={paidPlatformOrder.map((id) => ({ value: id, label: platformLabel[id] }))}
          />
        ) : null}
        <span className="compare-chip">{period.comparison}</span>
        <span className="as-of">Data as of {longDate(fileBounds.max)}</span>
      </div>}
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

function AccountHolder({ session, theme }: { session: SessionPayload | null; theme: "light" | "dark" }) {
  const role = session?.role === "wgi" ? "wgi" : "client";
  return (
    <div className="account-slot">
      {session?.role === "wgi" ? <Account session={session} /> : null}
      <AccountMenu role={role} theme={theme} />
    </div>
  );
}

function Account({ session, stacked }: { session: SessionPayload; stacked?: boolean }) {
  const path = usePathname();
  const [hidePhoto, setHidePhoto] = useState(false);
  const label = accountLabel(session);
  const detail = session.name && session.email ? `${session.name}, ${session.email}` : label;
  const role = session.role === "wgi" ? "Weidert" : "Client";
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
      {stacked ? (
        <span className="account-copy">
          <span className="account-label">{label}</span>
          <span className="account-meta">{session.email || role}</span>
        </span>
      ) : (
        <span className="account-label">{label}</span>
      )}
    </Link>
  );
}

function Rail({ session, theme }: { session: SessionPayload | null; theme: "light" | "dark" }) {
  const { audience, client, scope, allowed, setScope, role } = useAudience();
  const home = audience === "strategist" ? "/home" : "/";
  const choices = Object.values(clients).filter((item) => allowed.includes(item.id));
  const standIns = choices.filter((item) => item.standIn).length;
  const choose = (next: ClientScope) => setScope(next);

  const place = scope === "all"
    ? `${choices.length} clients${standIns ? `, ${standIns} stand-in${standIns === 1 ? "" : "s"}` : ""}`
    : client.standIn
      ? "Stand-in"
      : client.place;
  const clientName = scope === "all" ? "All clients" : client.name;

  return (
    <aside className={scope === "all" ? "rail" : "rail overview-rail"}>
      <ClientSwitcher
        label={clientName}
        place={place}
        mark={scope === "all" ? "all" : client.id}
        value={scope}
        options={[
          { value: "all", label: "All clients" },
          ...choices.map((item) => ({ value: item.id, label: `${item.name}${item.standIn ? " (stand-in)" : ""}` })),
        ]}
        onChange={choose}
        href={choices.length > 1 ? undefined : home}
      />
      <RailNav />
      <div className="rail-bottom">
        <PortalLinks />
        <div className="rail-foot">
          <div className="rail-user">
            {session ? <Account session={session} stacked /> : null}
            <AccountMenu role={role} theme={theme} />
          </div>
        </div>
      </div>
    </aside>
  );
}

function PortalLinks() {
  const path = usePathname();
  const router = useRouter();
  const { scope, allowed, setScope, role } = useAudience();
  const fallback = allowed.find((id) => !clients[id].standIn) ?? allowed[0] ?? "pq";
  const clientId = scope === "all" ? fallback : scope;
  const items = [
    {
      label: "Client Overview",
      on: false,
      icon: LayoutDashboard,
      open: () => { setScope(clientId); router.push("/"); },
    },
    {
      label: "Client Data",
      on: path === "/data",
      icon: Database,
      open: () => { setScope(clientId); router.push("/data"); },
    },
    ...(role === "wgi" && allowed.length > 1 ? [{
      label: "All Clients Health",
      on: path === "/wire",
      icon: HeartPulse,
      open: () => { setScope("all"); router.push("/wire"); },
      soon: true,
    }] : []),
  ];

  return (
    <div className="rail-portals" role="group" aria-label="Portals">
      <p>Portals</p>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button key={item.label} type="button" className={item.on ? "on" : undefined} aria-current={item.on ? "page" : undefined} onClick={item.open}>
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
            {item.label}
            {"soon" in item ? <span className="rail-soon">Coming Soon</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function ClientSwitcher({
  label,
  place,
  mark,
  value,
  options,
  onChange,
  href,
}: {
  label: string;
  place: string;
  mark: ClientScope | "all";
  value: ClientScope;
  options: { value: string; label: string }[];
  onChange: (value: ClientScope) => void;
  href?: string;
}) {
  const [open, setOpen] = useState(false);
  const body = (
    <>
      <ClientMark id={mark === "all" ? "all" : mark} />
      <span className="client-switch-copy">
        <strong>{label}</strong>
        <small>{place}</small>
      </span>
      {href ? null : <ChevronDown size={16} aria-hidden="true" />}
    </>
  );
  if (href) {
    return <Link href={href} className="client-switch">{body}</Link>;
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" className="client-switch" aria-label="Open client">
          {body}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ui-select-menu" align="start" sideOffset={6}>
          <div role="listbox" aria-label="Open client">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                className="ui-select-option"
                role="option"
                aria-selected={option.value === value}
                onClick={() => { onChange(option.value as ClientScope); setOpen(false); }}
              >
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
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

function AccountMenu({ role, theme }: { role: "wgi" | "client"; theme: "light" | "dark" }) {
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
      <button type="button" className="gear" aria-expanded={open} aria-haspopup="menu" aria-label="Settings" onClick={() => setOpen((value) => !value)}>
        <Settings size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open ? (
        <div className="gear-menu" role="menu">
          {role === "wgi" ? (
            <>
              <Link href="/setup?part=profile" role="menuitem" onClick={() => setOpen(false)}>Update profile</Link>
              <Link href="/setup?part=roster" role="menuitem" onClick={() => setOpen(false)}>Update client roster</Link>
              <Link href="/onboarding" role="menuitem" onClick={() => setOpen(false)}>New Client Onboarding</Link>
            </>
          ) : null}
          <Link href="/enter" role="menuitem" onClick={() => setOpen(false)}>Choose a view</Link>
          <button type="button" role="menuitemcheckbox" aria-checked={dark} onClick={toggleTheme}>
            Dark mode
            <span className={dark ? "switch on" : "switch"} aria-hidden="true"><i /></span>
          </button>
          <form action={signOut}>
            <button type="submit" role="menuitem">Sign out</button>
          </form>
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
