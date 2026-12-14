"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAudience } from "@/lib/audience";
import { clients, type ClientId } from "@/lib/sample";
import { signOut } from "../login/actions";

export function PortalChooser() {
  const { allowed, setScope } = useAudience();
  const router = useRouter();
  const roster = allowed.map((id) => clients[id]);
  const many = roster.length > 1;
  const client = roster.find((item) => !item.standIn)?.id ?? roster[0]?.id ?? "pq";

  function open(scope: "all" | ClientId, href: string) {
    setScope(scope);
    router.push(href);
  }

  return (
    <div className="enter-stage">
      <h1>Where do you want to start?</h1>
      <p>Client Health (Internal) is the whole book. Client Overview and Client Analytics open one client. The client switch sits inside those views.</p>
      <div className="enter-grid">
        {many ? (
          <button type="button" className="enter-card health" onClick={() => open("all", "/wire")}>
            <strong>Client Health (Internal)</strong>
            <span>Every client, and where the book needs attention.</span>
            <Mark>
              <rect x="8" y="8" width="20" height="20" rx="6" />
              <rect x="36" y="8" width="20" height="20" rx="6" />
              <rect x="8" y="36" width="20" height="20" rx="6" />
              <rect x="36" y="36" width="20" height="20" rx="6" />
            </Mark>
          </button>
        ) : null}
        <button type="button" className="enter-card overview" onClick={() => open(client, "/")}>
          <strong>Client Overview</strong>
          <span>Goals, roadmap, and delivery for one client.</span>
          <Mark>
            <rect x="16" y="10" width="32" height="44" rx="8" />
            <path d="M24 24h16M24 32h16M24 40h10" />
          </Mark>
        </button>
        <button type="button" className="enter-card analytics" onClick={() => open(client, "/wire/projects")}>
          <strong>Client Analytics</strong>
          <span>Projects, paid media, website, and pipeline.</span>
          <Mark>
            <rect x="10" y="34" width="12" height="20" rx="4" />
            <rect x="26" y="22" width="12" height="32" rx="4" />
            <rect x="42" y="10" width="12" height="44" rx="4" />
          </Mark>
        </button>
      </div>
      <form action={signOut}>
        <button className="setup-leave" type="submit">Sign out</button>
      </form>
    </div>
  );
}

function Mark({ children }: { children: ReactNode }) {
  return (
    <svg className="enter-mark" viewBox="0 0 64 64" aria-hidden="true">
      {children}
    </svg>
  );
}
