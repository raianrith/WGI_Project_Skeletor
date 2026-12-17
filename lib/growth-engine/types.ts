export type Level = 1 | 2 | 3 | 4 | 5;

export type Criteria = Record<Level, string>;

export type Chapter = {
  id: string;
  name: string;
  order: number;
  description?: string;
};

export type Capability = {
  id: string;
  chapterId: string;
  name: string;
  order: number;
  criteria: Criteria;
};

export type CapabilityState = {
  capabilityId: string;
  current: Level;
  target: Level;
  pursuing: boolean;
  note?: string;
  updatedAt: string;
  updatedBy: string;
};

export type ChapterState = {
  chapterId: string;
  active: boolean;
};

export type InitiativeStatus = "idea" | "planned" | "in progress" | "done";

export type Initiative = {
  id: string;
  title: string;
  chapterId: string;
  impact: Level;
  effort: Level;
  linkedCapabilityIds: string[];
  status: InitiativeStatus;
  order: number;
};

export type ChangeLogEntry = {
  at: string;
  by: string;
  entity: string;
  field: string;
  from: string;
  to: string;
};

export type ClientGrowth = {
  chapters: ChapterState[];
  capabilities: CapabilityState[];
  initiatives: Initiative[];
  changelog: ChangeLogEntry[];
};

export type QuadrantId = "quick" | "big" | "easy" | "later";

export const quadrantLabel: Record<QuadrantId, string> = {
  quick: "Quick wins",
  big: "Big bets",
  easy: "Easy adds",
  later: "Later",
};

export const quadrantOrder: QuadrantId[] = ["quick", "big", "easy", "later"];

export const levels: Level[] = [1, 2, 3, 4, 5];

export function isLevel(value: number): value is Level {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}
