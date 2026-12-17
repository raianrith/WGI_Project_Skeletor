"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Database, Filter, Flag, FolderKanban, Globe, Home, Layers, LayoutDashboard, Megaphone, Search, Settings, Share2, TrendingUp, Users } from "lucide-react";
import { useAudience } from "@/lib/audience";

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

const overviewTabs: { href: string; label: string; icon: Icon; wrap?: boolean }[] = [
  { href: "/", label: "Executive Overview", icon: LayoutDashboard },
  { href: "/growth", label: "Growth Engine", icon: TrendingUp },
  { href: "/search", label: "Search Visibility", icon: Search },
  { href: "/paid", label: "Paid Demand Capture", icon: Megaphone },
  { href: "/leads", label: "Lead Conversion & Nurturing", icon: Users },
  { href: "/enablement", label: "Sales Enablement", icon: BookOpen },
  { href: "/website", label: "Website", icon: Globe },
  { href: "/campaigns", label: "Campaigns", icon: Flag },
];

export function RailNav() {
  const { audience, role, scope } = useAudience();
  const path = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  useEffect(() => {
    setPendingHref(null);
  }, [path]);
  if (scope !== "all") {
    return (
      <nav aria-label="Client overview" className="overview-nav">
        {overviewTabs.map((item) => (
          <NavLink key={item.href} href={item.href} icon={item.icon} wrap={item.wrap} pendingHref={pendingHref} onNavigate={setPendingHref}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    );
  }
  const home = { href: "/home", label: "Home", icon: Home };
  const pages = dash.flatMap((item) => (item.href === "/" ? [item, directory] : [item]));
  const current = [
    ...(audience === "strategist" ? [home] : []),
    ...pages,
  ];
  const links = role === "wgi" ? [...current, settings] : current;
  return (
    <nav aria-label="Dashboards">
      {links.map((item) => (
        <NavLink key={item.href + item.label} href={item.href} icon={item.icon} pendingHref={pendingHref} onNavigate={setPendingHref}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function NavLink({ href, icon: Icon, wrap, pendingHref, onNavigate, children }: { href: string; icon?: Icon; wrap?: boolean; pendingHref: string | null; onNavigate: (href: string) => void; children: React.ReactNode }) {
  const path = usePathname();
  const here = href === "/" || href === "/wire" ? path === href : path === href || path.startsWith(`${href}/`);
  const active = pendingHref ? pendingHref === href : here;
  const className = [active ? "on" : "", wrap ? "nav-wrap" : ""].filter(Boolean).join(" ");

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={className || undefined} onPointerDown={() => onNavigate(href)}>
      {Icon ? <Icon size={18} strokeWidth={1.75} aria-hidden /> : null}
      {children}
    </Link>
  );
}
