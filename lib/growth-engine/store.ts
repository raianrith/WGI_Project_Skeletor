import type { ClientId } from "@/lib/sample";
import { applyGrowthMutation, type GrowthMutation } from "./mutate";
import { emptyGrowth, seedFor } from "./seed";
import { capabilities, withCriteria } from "./template";
import type { ClientGrowth, Criteria } from "./types";

const clients = ["pq", "apex", "northline", "viking"] as const;

function storage() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url, key };
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const source = storage();
  if (!source) return null;
  const headers = new Headers(init.headers);
  headers.set("apikey", source.key);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${source.url}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
  if (!response.ok) return null;
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function isClient(value: string): value is ClientId {
  return (clients as readonly string[]).includes(value);
}

type StateRow = { client_id: string; document: ClientGrowth };
type TemplateRow = { id: string; criteria: Record<string, Criteria> };

function asGrowth(value: unknown): ClientGrowth | null {
  if (!value || typeof value !== "object") return null;
  const row = value as ClientGrowth;
  if (!Array.isArray(row.capabilities) || !Array.isArray(row.chapters) || !Array.isArray(row.initiatives)) return null;
  return row;
}

export async function readGrowth(clientId: string): Promise<{ growth: ClientGrowth; criteria: Record<string, Criteria> }> {
  const fallback = isClient(clientId) ? seedFor(clientId) : emptyGrowth();
  const [stateRows, templateRows] = await Promise.all([
    isClient(clientId) ? rest<StateRow[]>(`wgi_360_growth_state?client_id=eq.${clientId}&select=client_id,document`) : Promise.resolve(null),
    rest<TemplateRow[]>(`wgi_360_growth_template?id=eq.template&select=id,criteria`),
  ]);
  const stored = stateRows?.[0] ? asGrowth(stateRows[0].document) : null;
  const criteria = templateRows?.[0]?.criteria && typeof templateRows[0].criteria === "object" ? templateRows[0].criteria : {};
  return { growth: stored ?? fallback, criteria };
}

export async function writeGrowth(clientId: ClientId, growth: ClientGrowth, criteria?: { capabilityId: string; criteria: Criteria }, knownCriteria: Record<string, Criteria> = {}) {
  if (!storage()) return { error: "", growth, criteria: knownCriteria };
  const saved = await rest(`wgi_360_growth_state?on_conflict=client_id`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ client_id: clientId, document: growth, updated_at: new Date().toISOString() }),
  });
  if (saved === null) return { error: "Growth Engine could not be saved.", growth, criteria: knownCriteria };
  let nextCriteria = knownCriteria;
  if (criteria) {
    nextCriteria = { ...knownCriteria, [criteria.capabilityId]: criteria.criteria };
    const templateSaved = await rest(`wgi_360_growth_template?on_conflict=id`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: "template", criteria: nextCriteria, updated_at: new Date().toISOString() }),
    });
    if (templateSaved === null) return { error: "The template could not be saved.", growth, criteria: knownCriteria };
  }
  return { error: "", growth, criteria: nextCriteria };
}

export async function commitGrowth(clientId: ClientId, mutation: GrowthMutation, by: string) {
  const current = await readGrowth(clientId);
  const book = withCriteria(current.criteria);
  const applied = applyGrowthMutation(current.growth, book.length ? book : capabilities, mutation, by, new Date().toISOString());
  if (applied.error) return { error: applied.error, growth: current.growth, criteria: current.criteria, book };
  const written = await writeGrowth(clientId, applied.growth, applied.criteria, current.criteria);
  return { ...written, book: withCriteria(written.criteria) };
}
