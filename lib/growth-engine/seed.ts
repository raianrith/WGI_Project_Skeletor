import type { ClientId } from "@/lib/sample";
import { capabilities, chapters } from "./template";
import type { ClientGrowth } from "./types";

export function emptyGrowth(): ClientGrowth {
  return {
    chapters: chapters.map((chapter) => ({ chapterId: chapter.id, active: true })),
    capabilities: capabilities.map((capability) => ({
      capabilityId: capability.id,
      current: 1,
      target: 1,
      pursuing: false,
      updatedAt: "",
      updatedBy: "",
    })),
    initiatives: [],
    changelog: [],
  };
}

export function seedFor(_clientId: ClientId): ClientGrowth {
  return emptyGrowth();
}
