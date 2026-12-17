import type { SessionPayload } from "./session";

const pageSize = 1000;
export const warehouseTag = (clientId: string) => `warehouse:${clientId}`;

function connection() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url, key };
}

// PostgREST caps each response at 1,000 rows, so read in pages.
async function rows<T>(table: string, query: string, tag: string): Promise<T[] | null> {
  const source = connection();
  if (!source) return null;
  const found: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const response = await fetch(`${source.url}/rest/v1/${table}?${query}`, {
      headers: { apikey: source.key, Accept: "application/json", Range: `${from}-${from + pageSize - 1}`, "Range-Unit": "items" },
      next: { revalidate: 300, tags: [tag] },
    });
    if (!response.ok) return null;
    const batch = (await response.json()) as T[];
    found.push(...batch);
    if (batch.length < pageSize) return found;
  }
}

export function martRows<T>(clientId: string, table: string, query: string) {
  return rows<T>(table, `client_id=eq.${encodeURIComponent(clientId)}&${query}`, warehouseTag(clientId));
}

export type WarehouseClient = {
  id: string;
  name: string;
  status: string;
  site_hosts: string[];
  spam_hosts: string[];
  settings: Record<string, Record<string, unknown> | undefined>;
};

export async function warehouseClient(clientId: string) {
  const found = await rows<WarehouseClient>("wgi_360_clients", `id=eq.${encodeURIComponent(clientId)}&select=id,name,status,site_hosts,spam_hosts,settings`, warehouseTag(clientId));
  return found?.[0] ?? null;
}

export function canSeeClient(session: SessionPayload | null, clientId: string) {
  if (!session) return false;
  if (session.role === "client") return session.clientId === clientId;
  if (session.ready && !session.allClients) return (session.clients as string[] | undefined)?.includes(clientId) ?? false;
  return true;
}
