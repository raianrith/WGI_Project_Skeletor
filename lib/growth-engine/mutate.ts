import { capabilityById, chapterById } from "./template";
import type { Capability, ClientGrowth, Criteria, Initiative, InitiativeStatus, Level } from "./types";
import { isLevel } from "./types";

export type GrowthMutation =
  | { type: "level"; capabilityId: string; level: Level }
  | { type: "target"; capabilityId: string; target: Level }
  | { type: "pursuing"; capabilityId: string; pursuing: boolean }
  | { type: "note"; capabilityId: string; note: string }
  | { type: "chapter"; chapterId: string; active: boolean }
  | { type: "criteria"; capabilityId: string; criteria: Criteria }
  | { type: "initiative"; initiative: Initiative }
  | { type: "initiative-delete"; id: string }
  | { type: "position"; id: string; impact: Level; effort: Level };

const statuses = new Set<InitiativeStatus>(["idea", "planned", "in progress", "done"]);

export function applyGrowthMutation(growth: ClientGrowth, book: Capability[], mutation: GrowthMutation, by: string, at: string): { growth: ClientGrowth; error?: string; criteria?: { capabilityId: string; criteria: Criteria } } {
  const next: ClientGrowth = {
    chapters: growth.chapters.map((row) => ({ ...row })),
    capabilities: growth.capabilities.map((row) => ({ ...row })),
    initiatives: growth.initiatives.map((row) => ({ ...row, linkedCapabilityIds: [...row.linkedCapabilityIds] })),
    changelog: [...growth.changelog],
  };
  const log = (entity: string, field: string, from: string, to: string) => {
    if (from === to) return;
    next.changelog.unshift({ at, by, entity, field, from, to });
    next.changelog.splice(200);
  };

  if (mutation.type === "level" || mutation.type === "target" || mutation.type === "pursuing" || mutation.type === "note") {
    const capability = capabilityById(mutation.capabilityId) ?? book.find((row) => row.id === mutation.capabilityId);
    const state = next.capabilities.find((row) => row.capabilityId === mutation.capabilityId);
    if (!capability || !state) return { growth, error: "That capability is not on the engine." };
    if (mutation.type === "level") {
      log(capability.name, "current", String(state.current), String(mutation.level));
      state.current = mutation.level;
    } else if (mutation.type === "target") {
      log(capability.name, "target", String(state.target), String(mutation.target));
      state.target = mutation.target;
    } else if (mutation.type === "pursuing") {
      log(capability.name, "pursuing", state.pursuing ? "on" : "off", mutation.pursuing ? "on" : "off");
      state.pursuing = mutation.pursuing;
    } else {
      const note = mutation.note.replace(/\s+/g, " ").trim().slice(0, 500);
      log(capability.name, "note", state.note ?? "", note);
      state.note = note || undefined;
    }
    state.updatedAt = at;
    state.updatedBy = by;
    return { growth: next };
  }

  if (mutation.type === "chapter") {
    const chapter = chapterById(mutation.chapterId);
    const state = next.chapters.find((row) => row.chapterId === mutation.chapterId);
    if (!chapter || !state) return { growth, error: "That chapter is not on the engine." };
    log(chapter.name, "chapter", state.active ? "active" : "inactive", mutation.active ? "active" : "inactive");
    state.active = mutation.active;
    return { growth: next };
  }

  if (mutation.type === "criteria") {
    const capability = book.find((row) => row.id === mutation.capabilityId);
    if (!capability) return { growth, error: "That capability is not on the engine." };
    const criteria = {} as Criteria;
    for (const level of [1, 2, 3, 4, 5] as Level[]) {
      const text = mutation.criteria[level].replace(/\s+/g, " ").trim().slice(0, 400);
      if (!text) return { growth, error: "Each level needs a sentence." };
      criteria[level] = text;
      log(capability.name, `level ${level} criteria`, capability.criteria[level], text);
    }
    return { growth: next, criteria: { capabilityId: capability.id, criteria } };
  }

  if (mutation.type === "initiative-delete") {
    const initiative = next.initiatives.find((row) => row.id === mutation.id);
    if (!initiative) return { growth, error: "That initiative is no longer in the list." };
    log(initiative.title, "initiative", "listed", "deleted");
    next.initiatives = next.initiatives.filter((row) => row.id !== mutation.id);
    return { growth: next };
  }

  if (mutation.type === "position") {
    const initiative = next.initiatives.find((row) => row.id === mutation.id);
    if (!initiative) return { growth, error: "That initiative is no longer in the list." };
    log(initiative.title, "impact · effort", `${initiative.impact} · ${initiative.effort}`, `${mutation.impact} · ${mutation.effort}`);
    initiative.impact = mutation.impact;
    initiative.effort = mutation.effort;
    return { growth: next };
  }

  const incoming = cleanInitiative(mutation.initiative, book);
  if ("error" in incoming) return { growth, error: incoming.error };
  const existing = next.initiatives.find((row) => row.id === incoming.id);
  if (existing) {
    log(incoming.title, "initiative", `${existing.title} · ${existing.status}`, `${incoming.title} · ${incoming.status}`);
    Object.assign(existing, incoming);
  } else {
    log(incoming.title, "initiative", "", "added");
    next.initiatives.push(incoming);
  }
  return { growth: next };
}

function cleanInitiative(initiative: Initiative, book: Capability[]): Initiative | { error: string } {
  const title = initiative.title.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!title) return { error: "Name the initiative." };
  if (!chapterById(initiative.chapterId)) return { error: "Choose a chapter." };
  if (!isLevel(initiative.impact) || !isLevel(initiative.effort)) return { error: "Impact and effort are 1 to 5." };
  if (!statuses.has(initiative.status)) return { error: "Choose a status." };
  const linked = initiative.linkedCapabilityIds.filter((id) => book.some((row) => row.id === id)).slice(0, 12);
  return {
    id: initiative.id,
    title,
    chapterId: initiative.chapterId,
    impact: initiative.impact,
    effort: initiative.effort,
    linkedCapabilityIds: linked,
    status: initiative.status,
    order: Number.isFinite(initiative.order) ? initiative.order : 0,
  };
}
