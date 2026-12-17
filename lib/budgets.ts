import type { ClientId } from "@/lib/sample";

export type BudgetLine = {
  id: string;
  name: string;
  amount: number;
  from: string;
  to: string;
  archived: boolean;
};

export type BudgetState = {
  lines: BudgetLine[];
  hidden: string[];
};

const clients = ["pq", "apex", "northline"] as const;

function storage() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url, key };
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const source = storage();
  if (!source) throw new Error("Budget storage is not configured.");
  const headers = new Headers(init.headers);
  headers.set("apikey", source.key);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${source.url}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
  if (!response.ok) throw new Error(`Budget storage failed (${response.status}).`);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

type LineRow = {
  id: string;
  name: string;
  amount: number | string;
  period_from: string;
  period_to: string;
  archived?: boolean;
};

function toLine(row: LineRow): BudgetLine | null {
  const amount = typeof row.amount === "number" ? row.amount : Number(row.amount);
  const from = row.period_from.slice(0, 10);
  const to = row.period_to.slice(0, 10);
  if (!/^[0-9a-f-]{36}$/i.test(row.id) || !row.name) return null;
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000_000) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) return null;
  return { id: row.id, name: row.name, amount: Math.round(amount * 100) / 100, from, to, archived: row.archived === true };
}

function isClient(value: string): value is ClientId {
  return (clients as readonly string[]).includes(value);
}

export async function readBudgetState(clientId: ClientId): Promise<BudgetState> {
  if (!isClient(clientId)) return { lines: [], hidden: [] };
  const [rows, hidden] = await Promise.all([
    rest<LineRow[]>(`wgi_360_budget_lines?client_id=eq.${clientId}&select=id,name,amount,period_from,period_to,archived&order=created_at.asc`),
    rest<{ name: string }[]>(`wgi_360_budget_hidden?client_id=eq.${clientId}&select=name&order=created_at.asc`),
  ]);
  return {
    lines: rows.map(toLine).filter((row): row is BudgetLine => Boolean(row)).slice(0, 40),
    hidden: hidden.map((row) => row.name).filter(Boolean).slice(0, 40),
  };
}

export async function addBudgetLine(clientId: ClientId, line: BudgetLine) {
  const current = await readBudgetState(clientId);
  if (current.lines.length >= 40) return { error: "This client already has 40 line items.", ...current };
  await rest(`wgi_360_budget_lines`, {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      id: line.id,
      client_id: clientId,
      name: line.name,
      amount: line.amount,
      period_from: line.from,
      period_to: line.to,
      archived: line.archived === true,
    }),
  });
  return { error: "", ...(await readBudgetState(clientId)) };
}

export async function updateBudgetLine(clientId: ClientId, line: BudgetLine) {
  const current = await readBudgetState(clientId);
  if (!current.lines.some((row) => row.id === line.id)) return { error: "That line item is no longer in the list.", ...current };
  await rest(`wgi_360_budget_lines?id=eq.${line.id}&client_id=eq.${clientId}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      name: line.name,
      amount: line.amount,
      period_from: line.from,
      period_to: line.to,
      archived: line.archived === true,
    }),
  });
  return { error: "", ...(await readBudgetState(clientId)) };
}

export async function setBudgetPlacement(clientId: ClientId, id: string, archived: boolean, dates?: { from: string; to: string }) {
  const current = await readBudgetState(clientId);
  const line = current.lines.find((row) => row.id === id);
  if (!line) return { error: "That line item is no longer in the list.", ...current };
  const from = archived ? line.from : dates?.from ?? line.from;
  const to = archived ? line.to : dates?.to ?? line.to;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
    return { error: "Set a start date and an end date.", ...current };
  }
  await rest(`wgi_360_budget_lines?id=eq.${id}&client_id=eq.${clientId}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(archived ? { archived: true } : { archived: false, period_from: from, period_to: to }),
  });
  return { error: "", ...(await readBudgetState(clientId)) };
}

export async function removeBudgetLine(clientId: ClientId, id: string) {
  await rest(`wgi_360_budget_lines?id=eq.${id}&client_id=eq.${clientId}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  return readBudgetState(clientId);
}

export async function hideBudgetCategory(clientId: ClientId, name: string) {
  const cleaned = name.replace(/\s+/g, " ").trim().slice(0, 80);
  const current = await readBudgetState(clientId);
  if (!cleaned || current.hidden.some((item) => item.toLowerCase() === cleaned.toLowerCase())) return current;
  try {
    await rest(`wgi_360_budget_hidden`, {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ client_id: clientId, name: cleaned }),
    });
  } catch {
    const again = await readBudgetState(clientId);
    if (again.hidden.some((item) => item.toLowerCase() === cleaned.toLowerCase())) return again;
    throw new Error("Budget storage failed.");
  }
  return readBudgetState(clientId);
}
