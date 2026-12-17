"use server";

import { addBudgetLine as storeLine, hideBudgetCategory as hideCategory, readBudgetState, removeBudgetLine as dropLine, setBudgetPlacement, updateBudgetLine, type BudgetLine, type BudgetState } from "@/lib/budgets";
import { readLifecycleDays, type LifecycleDay } from "@/lib/lifecycle";
import { currentSession } from "@/lib/current-session";
import type { ClientId } from "@/lib/sample";

export type { BudgetLine, BudgetState, LifecycleDay };

const known = new Set<string>(["pq", "apex", "northline"]);

function isClient(value: string): value is ClientId {
  return known.has(value);
}

async function staff() {
  const session = await currentSession();
  return Boolean(session && session.role === "wgi" && session.ready);
}

const empty: BudgetState = { lines: [], hidden: [] };

export async function listBudgetState(clientId: string): Promise<BudgetState> {
  if (!isClient(clientId)) return empty;
  return readBudgetState(clientId);
}

export async function listLifecycleDays(clientId: string): Promise<LifecycleDay[]> {
  if (!isClient(clientId)) return [];
  return readLifecycleDays(clientId);
}

export async function saveBudgetLine(input: { clientId: string; id?: string; name: string; amount: string; from: string; to: string }): Promise<{ error: string } & BudgetState> {
  if (!(await staff())) return { error: "Sign in as Weidert to edit a budget.", ...empty };
  if (!isClient(input.clientId)) return { error: "That client cannot be saved.", ...empty };

  const saved = await readBudgetState(input.clientId);
  const name = input.name.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name) return { error: "Name the line item.", ...saved };

  const cleaned = input.amount.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return { error: "Enter a budget in dollars.", ...saved };
  const amount = Math.round(Number(cleaned) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 0) return { error: "Enter a budget in dollars.", ...saved };

  const from = input.from;
  const to = input.to;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
    return { error: "Set a start date and an end date.", ...saved };
  }

  const id = input.id && /^[0-9a-f-]{36}$/i.test(input.id) ? input.id : crypto.randomUUID();
  if (input.id && id !== input.id) return { error: "That line item cannot be saved.", ...saved };
  const existing = input.id ? saved.lines.find((row) => row.id === id) : undefined;
  const line = { id, name, amount, from, to, archived: existing?.archived ?? false };
  return input.id ? updateBudgetLine(input.clientId, line) : storeLine(input.clientId, line);
}

export async function placeBudgetLine(input: { clientId: string; id: string; archived: boolean; from: string; to: string }): Promise<{ error: string } & BudgetState> {
  if (!(await staff())) return { error: "Sign in as Weidert to edit a budget.", ...empty };
  if (!isClient(input.clientId) || !/^[0-9a-f-]{36}$/i.test(input.id)) return { error: "That line item cannot be saved.", ...(isClient(input.clientId) ? await readBudgetState(input.clientId) : empty) };
  return setBudgetPlacement(input.clientId, input.id, input.archived, input.archived ? undefined : { from: input.from, to: input.to });
}

export async function deleteBudgetLine(clientId: string, id: string): Promise<BudgetState> {
  if (!(await staff()) || !isClient(clientId) || !/^[0-9a-f-]{36}$/i.test(id)) return isClient(clientId) ? readBudgetState(clientId) : empty;
  return dropLine(clientId, id);
}

export async function hideBudgetCategory(clientId: string, name: string): Promise<BudgetState> {
  if (!(await staff()) || !isClient(clientId)) return isClient(clientId) ? readBudgetState(clientId) : empty;
  return hideCategory(clientId, name);
}
