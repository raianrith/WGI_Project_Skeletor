import type { ClientId } from "@/lib/sample";
import { capabilities, chapters } from "./template";
import type { ClientGrowth, Level } from "./types";

const seededAt = "2026-12-13T18:00:00-06:00";
const seededBy = "Weidert";

const vikingLevels: Record<string, [Level, Level]> = {
  "search-tech": [2, 3],
  "search-keywords": [1, 4],
  "search-coverage": [1, 3],
  "search-third": [1, 2],
  "search-roles": [2, 3],
  "paid-structure": [2, 4],
  "paid-targeting": [3, 5],
  "paid-landing": [2, 4],
  "paid-creative": [2, 4],
  "paid-measure": [2, 3],
  "leads-capture": [2, 4],
  "leads-nurture": [1, 3],
  "leads-score": [2, 3],
  "leads-handoff": [3, 4],
  "leads-measure": [1, 2],
  "sales-library": [1, 1],
  "sales-talk": [1, 2],
  "sales-proposal": [1, 3],
  "sales-crm": [1, 3],
  "sales-measure": [1, 4],
  "outbound-icp": [2, 4],
  "outbound-data": [1, 3],
  "outbound-sequence": [2, 4],
  "outbound-personal": [1, 3],
  "outbound-measure": [2, 3],
  "web-ia": [3, 4],
  "web-paths": [2, 4],
  "web-speed": [3, 5],
  "web-proof": [2, 4],
  "web-measure": [2, 4],
  "rev-pipeline": [3, 5],
  "rev-forecast": [3, 4],
  "rev-handoff": [4, 5],
  "rev-cadence": [3, 4],
  "rev-hygiene": [3, 5],
};

function blank(clientId: ClientId, pursuing: boolean): ClientGrowth {
  return {
    chapters: chapters.map((chapter) => ({ chapterId: chapter.id, active: true })),
    capabilities: capabilities.map((capability) => {
      const pair = pursuing && clientId === "viking" ? vikingLevels[capability.id] : undefined;
      const current = pair?.[0] ?? 1;
      const target = pair?.[1] ?? 1;
      return {
        capabilityId: capability.id,
        current,
        target,
        pursuing,
        updatedAt: pursuing ? seededAt : "",
        updatedBy: pursuing ? seededBy : "",
      };
    }),
    initiatives: [],
    changelog: [],
  };
}

export function emptyGrowth(): ClientGrowth {
  return blank("pq", false);
}

export function vikingGrowth(): ClientGrowth {
  const growth = blank("viking", true);
  growth.initiatives = [
    { id: "init-structure", title: "Rebuild paid campaign structure", chapterId: "paid", impact: 5, effort: 2, linkedCapabilityIds: ["paid-structure"], status: "planned", order: 1 },
    { id: "init-library", title: "Sales content library", chapterId: "sales", impact: 4, effort: 1, linkedCapabilityIds: ["sales-library"], status: "idea", order: 2 },
    { id: "init-seo", title: "Fix technical SEO foundation", chapterId: "search", impact: 5, effort: 3, linkedCapabilityIds: ["search-tech"], status: "in progress", order: 3 },
    { id: "init-landing", title: "Landing pages for paid", chapterId: "paid", impact: 4, effort: 3, linkedCapabilityIds: ["paid-landing"], status: "planned", order: 4 },
    { id: "init-accounts", title: "Target account list", chapterId: "outbound", impact: 5, effort: 4, linkedCapabilityIds: ["outbound-icp"], status: "idea", order: 5 },
    { id: "init-nurture", title: "Lead nurture v1", chapterId: "leads", impact: 3, effort: 2, linkedCapabilityIds: ["leads-nurture"], status: "idea", order: 6 },
    { id: "init-paths", title: "Website conversion paths", chapterId: "website", impact: 4, effort: 4, linkedCapabilityIds: ["web-paths"], status: "planned", order: 7 },
    { id: "init-forecast", title: "Pipeline stage definitions", chapterId: "revenue", impact: 3, effort: 3, linkedCapabilityIds: ["rev-pipeline"], status: "planned", order: 8 },
    { id: "init-talk", title: "Talk tracks", chapterId: "sales", impact: 2, effort: 2, linkedCapabilityIds: ["sales-talk"], status: "idea", order: 9 },
  ];
  growth.changelog = [{
    at: seededAt,
    by: seededBy,
    entity: "Technical foundation",
    field: "current",
    from: "1",
    to: "2",
  }];
  return growth;
}

export function seedFor(clientId: ClientId): ClientGrowth {
  return clientId === "viking" ? vikingGrowth() : emptyGrowth();
}
