import type { ClientId } from "@/lib/sample";

export type LifecycleDay = {
  stage: string;
  day: string;
  contacts: number;
};

function storage() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export async function readLifecycleDays(clientId: ClientId): Promise<LifecycleDay[]> {
  if (clientId !== "pq") return [];
  const source = storage();
  if (!source) return [];
  const response = await fetch(
    `${source.url}/rest/v1/wgi_360_lifecycle_days?select=stage,day,contacts&order=day.asc&limit=2000`,
    {
      headers: { apikey: source.key, Accept: "application/json" },
      cache: "no-store",
    },
  );
  if (!response.ok) return [];
  const rows = (await response.json()) as { stage: string; day: string; contacts: number }[];
  return rows.flatMap((row) => {
    const contacts = Number(row.contacts);
    const day = String(row.day).slice(0, 10);
    if (!row.stage || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(contacts)) return [];
    return [{ stage: row.stage, day, contacts }];
  });
}
