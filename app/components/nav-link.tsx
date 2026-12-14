"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAudience } from "@/lib/audience";
import { campaignsFor } from "@/lib/sample";

const directory = {
  href: "/clients",
  label: "Client Information",
  icon: "M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6M9 16h4",
};

const bookIcon = "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z";
const projectIcon = "M4 6h6v12H4V6zM12 6h8v5h-8V6zM12 13h8v5h-8v-5z";
const paidIcon = "M4 8h16v10H4V8zM4 12h16M8 16h3";
const siteIcon = "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c2 2.2 3 5 3 8s-1 5.8-3 8c-2-2.2-3-5-3-8s1-5.8 3-8z";
const pipelineIcon = "M4 5h16l-6 7v6l-4 2V12L4 5z";
const socialIcon = "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 19c.4-2.4 2.4-4 5-4s4.6 1.6 5 4M14 15.2c1.6-.5 3.2-.2 4.4.8.8.7 1.4 1.6 1.6 3";
const programIcon = "M6 5h4v14H6V5zM12 9h6v10h-6V9z";
const sourceIcon = "M5 7c0-1.5 3-3 7-3s7 1.5 7 3-3 3-7 3-7-1.5-7-3zM5 7v5c0 1.5 3 3 7 3s7-1.5 7-3V7M5 12v5c0 1.5 3 3 7 3s7-1.5 7-3v-5";

const dash = [
  { href: "/", label: "Overview", icon: bookIcon },
  { href: "/projects", label: "Project Management", icon: projectIcon },
  { href: "/paid", label: "Paid Media", icon: paidIcon },
  { href: "/website", label: "Website", icon: siteIcon },
  { href: "/pipeline", label: "Pipeline", icon: pipelineIcon },
  { href: "/social", label: "Social", icon: socialIcon },
  { href: "/programs", label: "Programs", icon: programIcon },
  { href: "/sources", label: "Sources", icon: sourceIcon },
];

const settings = {
  href: "/settings",
  label: "Settings",
  icon: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
};

const overviewTabs = [
  { href: "/", label: "Executive Overview" },
  { href: "/growth", label: "Growth Engine" },
  { href: "/search", label: "Search Visibility" },
  { href: "/paid", label: "Paid Demand Capture" },
  { href: "/leads", label: "Lead Conversion & Nurturing" },
  { href: "/enablement", label: "Sales Enablement" },
  { href: "/outbound", label: "Outbound & Target Account" },
  { href: "/website", label: "Website" },
];

export function RailNav() {
  const { audience, role, scope, allowed } = useAudience();
  if (scope !== "all") {
    return (
      <nav aria-label="Client overview" className="overview-nav">
        {overviewTabs.map((item) => (
          <NavLink key={item.href} href={item.href}>
            {item.label}
          </NavLink>
        ))}
        <CampaignsMenu />
        {role === "wgi" && allowed.length > 1 ? <HealthLink /> : null}
      </nav>
    );
  }
  const home = { href: "/home", label: "Home", icon: "M4 11 12 4l8 7v9H4v-9z" };
  const pages = dash.flatMap((item) => (item.href === "/" ? [item, directory] : [item]));
  const current = [
    ...(audience === "strategist" ? [home] : []),
    ...pages,
    ...(role === "wgi" ? [{ href: "/wire", label: "Wireframe version", icon: "M5 5h14v14H5zM9 5v14M5 10h4" }] : []),
  ];
  const links = role === "wgi" ? [...current, settings] : current;
  return (
    <nav aria-label="Dashboards">
      {links.map((item) => (
        <NavLink key={item.href + item.label} href={item.href} icon={item.icon}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function CampaignsMenu() {
  const { client, clientId } = useAudience();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const rows = client.standIn ? [] : campaignsFor(clientId);
  useEffect(() => {
    setOpen(false);
  }, [path]);
  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const platform = (value: string) => (value === "google" ? "Google" : value === "microsoft" ? "Microsoft" : "LinkedIn");

  return (
    <div className="rail-campaigns" ref={wrap}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Campaigns
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div className="campaign-menu" role="menu">
          {rows.length ? rows.map((row) => (
            <Link key={`${row.platform}-${row.name}`} href="/paid" role="menuitem" onClick={() => setOpen(false)}>
              {row.name} · {platform(row.platform)}
            </Link>
          )) : <p>No campaigns are on file for this client.</p>}
        </div>
      ) : null}
    </div>
  );
}

function HealthLink() {
  const { setScope } = useAudience();
  const router = useRouter();
  return (
    <button
      type="button"
      className="rail-health"
      onClick={() => {
        setScope("all");
        router.push("/wire");
      }}
    >
      Client Health (Internal)
    </button>
  );
}

function NavIcon({ d }: { d: string }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NavLink({ href, icon, children }: { href: string; icon?: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/" || href === "/wire" ? path === href : path.startsWith(href);

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={active ? "on" : undefined}>
      {icon ? <NavIcon d={icon} /> : null}
      {children}
    </Link>
  );
}
