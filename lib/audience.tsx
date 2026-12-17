"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { SessionPayload } from "./session";
import { clients, type Audience, type ClientId } from "./sample";

export type ClientScope = "all" | ClientId;

type AudienceValue = {
  role: "wgi" | "client";
  audience: Audience;
  scope: ClientScope;
  clientId: ClientId;
  allowed: ClientId[];
  setAudience: (audience: Audience) => void;
  setScope: (scope: ClientScope) => void;
};

const AudienceContext = createContext<AudienceValue | null>(null);

function knownClient(value: string | undefined): ClientId | null {
  if (value === "pq" || value === "apex" || value === "northline" || value === "viking") return value;
  return null;
}

const everyClient: ClientId[] = ["pq", "apex", "northline", "viking"];

function rememberScope(next: ClientScope) {
  document.cookie = `wgi360_scope=${next};path=/;max-age=31536000;samesite=lax`;
}

function startScope(initial: ClientScope | undefined, canViewAll: boolean, allowed: ClientId[], fallback: ClientId): ClientScope {
  if (initial === "all") return canViewAll ? "all" : fallback;
  if (initial && allowed.includes(initial)) return initial;
  return canViewAll ? "all" : fallback;
}

export function AudienceProvider({ session, initialScope, children }: { session: SessionPayload | null; initialScope?: ClientScope; children: React.ReactNode }) {
  const locked = session?.role === "client" ? knownClient(session.clientId) : null;
  const listed = locked
    ? [locked]
    : session?.role === "wgi" && session.ready && !session.allClients
      ? everyClient.filter((id): id is "pq" | "apex" | "northline" => id !== "viking" && Boolean(session.clients?.includes(id)))
      : everyClient;
  const allowed = locked || listed.includes("viking") ? listed : [...listed, "viking" as const];
  const fallback = allowed[0] ?? "pq";
  const canViewAll = !locked && allowed.length > 1;
  const sessionKey = locked ? `client:${locked}` : session?.email ? `wgi:${session.email}` : "signed-out";
  const opening = startScope(initialScope, canViewAll, allowed, fallback);
  const [audience, setAudienceState] = useState<Audience>("client");
  const [scope, setScopeState] = useState<ClientScope>(opening);
  const [trackedSession, setTrackedSession] = useState(sessionKey);
  if (trackedSession !== sessionKey) {
    setTrackedSession(sessionKey);
    setScopeState(opening);
  }
  const selected = scope !== "all" && allowed.includes(scope) ? scope : canViewAll && scope === "all" ? "all" : fallback;

  const value = useMemo<AudienceValue>(
    () => ({
      role: locked ? "client" : "wgi",
      audience: locked ? "client" : audience,
      allowed,
      scope: locked ? locked : selected,
      clientId: locked ? locked : selected === "all" ? fallback : selected,
      setAudience: (next) => {
        if (locked) return;
        setAudienceState(next);
      },
      setScope: (next) => {
        if (locked) return;
        if (next === "all") {
          if (!canViewAll) return;
          setScopeState("all");
          rememberScope("all");
          return;
        }
        if (!allowed.includes(next)) return;
        setScopeState(next);
        rememberScope(next);
      },
    }),
    [audience, selected, locked, allowed, fallback, canViewAll],
  );

  return <AudienceContext.Provider value={value}>{children}</AudienceContext.Provider>;
}

export function useAudience() {
  const value = useContext(AudienceContext);
  if (!value) throw new Error("useAudience must be used inside the shell");
  return { ...value, client: clients[value.clientId] };
}
