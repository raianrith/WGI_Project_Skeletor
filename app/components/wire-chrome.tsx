"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/wire/projects", "Project Management"],
  ["/wire/paid", "Paid Media"],
  ["/wire/website", "Website"],
  ["/wire/pipeline", "Pipeline"],
] as const;

export function AnalyticsNav({ children }: { children?: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="wire-bar">
      <nav className="wire-tabs" aria-label="Client Analytics">
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {children ? <div className="wire-filters">{children}</div> : null}
    </div>
  );
}

export function WireHead({ kicker, title, lede }: { kicker: string; title: string; lede?: string }) {
  return (
    <header className="wire-head">
      <p className="wire-kicker">{kicker}</p>
      <h2>{title}</h2>
      {lede ? <p className="wire-lede">{lede}</p> : null}
    </header>
  );
}
