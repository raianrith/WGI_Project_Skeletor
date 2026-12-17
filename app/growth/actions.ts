"use server";

import { currentSession } from "@/lib/current-session";
import type { GrowthMutation } from "@/lib/growth-engine/mutate";
import { commitGrowth, readGrowth } from "@/lib/growth-engine/store";
import { withCriteria } from "@/lib/growth-engine/template";
import type { Capability, ClientGrowth, Criteria } from "@/lib/growth-engine/types";
import type { ClientId } from "@/lib/sample";

const known = new Set<string>(["pq", "apex", "northline", "viking"]);

function isClient(value: string): value is ClientId {
  return known.has(value);
}

async function editor() {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.ready) return null;
  return session.name?.trim() || "Weidert";
}

export async function loadGrowth(clientId: string): Promise<{ canEdit: boolean; growth: ClientGrowth; book: Capability[]; criteria: Record<string, Criteria> }> {
  const canEdit = Boolean(await editor());
  if (!isClient(clientId)) {
    const empty = await readGrowth("pq");
    return { canEdit, growth: { chapters: [], capabilities: [], initiatives: [], changelog: [] }, book: withCriteria(empty.criteria), criteria: empty.criteria };
  }
  const loaded = await readGrowth(clientId);
  return { canEdit, growth: loaded.growth, book: withCriteria(loaded.criteria), criteria: loaded.criteria };
}

export async function saveGrowth(clientId: string, mutation: GrowthMutation): Promise<{ error: string; growth: ClientGrowth; book: Capability[]; criteria: Record<string, Criteria> }> {
  const name = await editor();
  const loaded = isClient(clientId) ? await readGrowth(clientId) : null;
  if (!name || !loaded || !isClient(clientId)) {
    return { error: "Sign in as Weidert to edit the Growth Engine.", growth: loaded?.growth ?? { chapters: [], capabilities: [], initiatives: [], changelog: [] }, book: withCriteria(loaded?.criteria), criteria: loaded?.criteria ?? {} };
  }
  const saved = await commitGrowth(clientId, mutation, name);
  return { error: saved.error, growth: saved.growth, book: saved.book, criteria: saved.criteria };
}
