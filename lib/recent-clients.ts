import { clients, type ClientId } from "./sample";

export type RecentVisit = { id: ClientId; at: number };

const ids = new Set<ClientId>(Object.keys(clients) as ClientId[]);

function storageKey(email: string) {
  return `wgi360.recent:${email || "session"}`;
}

function isClientId(value: unknown): value is ClientId {
  return typeof value === "string" && ids.has(value as ClientId);
}

export function readRecent(email: string): RecentVisit[] {
  try {
    const raw = localStorage.getItem(storageKey(email));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const visits: RecentVisit[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const id = (item as { id?: unknown }).id;
      const at = (item as { at?: unknown }).at;
      if (isClientId(id) && typeof at === "number" && Number.isFinite(at)) visits.push({ id, at });
    }
    return visits.slice(0, 6);
  } catch {
    return [];
  }
}

export function writeRecent(email: string, id: ClientId, at = Date.now()): RecentVisit[] {
  const next = [{ id, at }, ...readRecent(email).filter((item) => item.id !== id)].slice(0, 6);
  try {
    localStorage.setItem(storageKey(email), JSON.stringify(next));
  } catch {
    return next;
  }
  return next;
}

export function relativeVisit(at: number, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - at) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const date = new Date(at);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
