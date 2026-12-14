"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Database, Filter, FolderKanban, Globe, HeartPulse, Home, Layers, LayoutDashboard, Megaphone, Search, Send, Settings, Share2, TrendingUp, Users } from "lucide-react";
import { useAudience } from "@/lib/audience";
import { campaignsFor } from "@/lib/sample";

type Icon = ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;

const directory = { href: "/clients", label: "Client Information", icon: Users };
const settings = { href: "/settings", label: "Settings", icon: Settings };

const dash: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Project Management", icon: FolderKanban },
  { href: "/paid", label: "Paid Media", icon: Megaphone },
  { href: "/website", label: "Website", icon: Globe },
  { href: "/pipeline", label: "Pipeline", icon: Filter },
  { href: "/social", label: "Social", icon: Share2 },
  { href: "/programs", label: "Programs", icon: Layers },
  { href: "/sources", label: "Sources", icon: Database },
];

const overviewTabs: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Executive Overview", icon: LayoutDashboard },
  { href: "/growth", label: "Growth Engine", icon: TrendingUp },
  { href: "/search", label: "Search Visibility", icon: Search },
  { href: "/paid", label: "Paid Demand Capture", icon: Megaphone },
  { href: "/leads", label: "Lead Conversion & Nurturing", icon: Users },
  { href: "/enablement", label: "Sales Enablement", icon: BookOpen },
  { href: "/outbound", label: "Outbound & Target Account", icon: Send },
  { href: "/website", label: "Website", icon: Globe },
];

export function RailNav() {
  const { audience, role, scope } = useAudience();
  if (scope !== "all") {
    return (
      <nav aria-label="Client overview" className="overview-nav">
        {overviewTabs.map((item) => (
          <NavLink key={item.href} href={item.href} icon={item.icon}>
            {item.label}
          </NavLink>
        ))}
        <CampaignsMenu />
      </nav>
    );
  }
  const home = { href: "/home", label: "Home", icon: Home };
  const pages = dash.flatMap((item) => (item.href === "/" ? [item, directory] : [item]));
  const current = [
    ...(audience === "strategist" ? [home] : []),
    ...pages,
    ...(role === "wgi" ? [{ href: "/wire", label: "Wireframe version", icon: Layers }] : []),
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

export function HealthLink() {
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
      <HeartPulse size={16} strokeWidth={1.75} aria-hidden />
      Client Health
    </button>
  );
}

function NavLink({ href, icon: Icon, children }: { href: string; icon?: Icon; children: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/" || href === "/wire" ? path === href : path.startsWith(href);

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={active ? "on" : undefined}>
      {Icon ? <Icon size={16} strokeWidth={1.75} aria-hidden /> : null}
      {children}
    </Link>
  );
}
