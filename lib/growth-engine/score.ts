import { chapterById } from "./template";
import type { Capability, CapabilityState, ClientGrowth, Initiative, Level, QuadrantId } from "./types";
import { quadrantOrder } from "./types";

export function quadrantOf(impact: number, effort: number): QuadrantId {
  if (impact >= 4 && effort <= 2) return "quick";
  if (impact >= 4 && effort >= 3) return "big";
  if (impact <= 3 && effort <= 2) return "easy";
  return "later";
}

export function stateFor(growth: ClientGrowth, capabilityId: string): CapabilityState | undefined {
  return growth.capabilities.find((row) => row.capabilityId === capabilityId);
}

export function chapterActive(growth: ClientGrowth, chapterId: string) {
  return growth.chapters.find((row) => row.chapterId === chapterId)?.active !== false;
}

export function chapterSummary(growth: ClientGrowth, chapterId: string, book: Capability[]) {
  const rows = book.filter((capability) => capability.chapterId === chapterId);
  const pursuing = rows.filter((capability) => stateFor(growth, capability.id)?.pursuing);
  const atTarget = pursuing.filter((capability) => {
    const state = stateFor(growth, capability.id);
    return state && state.current === state.target;
  }).length;
  const average = (pick: (state: CapabilityState) => number) => {
    if (!pursuing.length) return 0;
    const total = pursuing.reduce((sum, capability) => sum + pick(stateFor(growth, capability.id)!), 0);
    return Math.round((total / pursuing.length) * 10) / 10;
  };
  return {
    total: rows.length,
    pursuing: pursuing.length,
    atTarget,
    now: average((state) => state.current),
    target: average((state) => state.target),
    active: chapterActive(growth, chapterId),
  };
}

export function anyPursuing(growth: ClientGrowth) {
  return growth.capabilities.some((row) => row.pursuing);
}

export type PlacedInitiative = Initiative & { number: number; quadrant: QuadrantId };

export function placeInitiatives(initiatives: Initiative[]): PlacedInitiative[] {
  const ranked = [...initiatives].sort((left, right) => {
    const quadrant = quadrantOrder.indexOf(quadrantOf(left.impact, left.effort)) - quadrantOrder.indexOf(quadrantOf(right.impact, right.effort));
    return quadrant || left.order - right.order || left.title.localeCompare(right.title);
  });
  return ranked.map((initiative, index) => ({
    ...initiative,
    number: index + 1,
    quadrant: quadrantOf(initiative.impact, initiative.effort),
  }));
}

export function clusterOffset(items: { id: string; impact: number; effort: number }[]) {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    const key = `${item.impact}:${item.effort}`;
    const group = groups.get(key) ?? [];
    group.push(item.id);
    groups.set(key, group);
  }
  const offsets = new Map<string, { x: number; y: number }>();
  for (const group of groups.values()) {
    group.forEach((id, index) => {
      if (group.length === 1) {
        offsets.set(id, { x: 0, y: 0 });
        return;
      }
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / group.length;
      offsets.set(id, { x: Math.cos(angle) * 16, y: Math.sin(angle) * 16 });
    });
  }
  return offsets;
}

export function cellState(current: Level, target: Level, level: Level, pursuing: boolean) {
  if (!pursuing) return "idle" as const;
  if (level < current) return "met" as const;
  if (level === current) return "now" as const;
  if (level <= target) return "gap" as const;
  return "beyond" as const;
}

export function chapterName(id: string) {
  return chapterById(id)?.name ?? id;
}
