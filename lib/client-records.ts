import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { knownGroup, knownPlatform, type ClientPerson, type PlatformOther, type StoredClient } from "@/lib/onboarding";
import { clients, type ClientId } from "@/lib/sample";

const warehouse: Partial<Record<ClientId, string[]>> = {
  pq: ["hubspot", "ga4", "search-console", "google-ads", "bing-ads", "linkedin-ads"],
};

const knownOrder: ClientId[] = ["pq", "apex", "northline"];

const filePath = () => path.join(process.cwd(), ".data", "onboarding.json");

type RawRecord = {
  id: string;
  name: string;
  people: ClientPerson[];
  platforms: string[];
  others?: PlatformOther[];
  deleted?: boolean;
  savedAt?: string;
  savedBy?: string;
};

function isKnown(id: string): id is ClientId {
  return knownOrder.includes(id as ClientId);
}

function cleanPerson(value: unknown): ClientPerson | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<ClientPerson>;
  const name = typeof record.name === "string" ? record.name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const email = typeof record.email === "string" ? record.email.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 120) : "";
  const phone = typeof record.phone === "string" ? record.phone.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  if (!name && !email && !phone) return null;
  return { name, email, phone };
}

function cleanOthers(value: unknown): PlatformOther[] {
  if (!Array.isArray(value)) return [];
  const others: PlatformOther[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<PlatformOther>;
    const group = typeof record.group === "string" ? record.group : "";
    const text = typeof record.text === "string" ? record.text.replace(/\s+/g, " ").trim().slice(0, 240) : "";
    if (!knownGroup(group) || !text || seen.has(group)) continue;
    seen.add(group);
    others.push({ group, text });
  }
  return others;
}

function cleanRecord(value: unknown): RawRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<RawRecord>;
  const id = typeof record.id === "string" ? record.id : "";
  const name = typeof record.name === "string" ? record.name.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  if (!id) return null;
  if (!isKnown(id) && !/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (record.deleted === true) {
    return { id, name: isKnown(id) ? clients[id].name : name || "Client", people: [], platforms: [], deleted: true };
  }
  if (!name) return null;
  const people = Array.isArray(record.people) ? record.people.map(cleanPerson).filter((person): person is ClientPerson => Boolean(person)) : [];
  const platforms = Array.isArray(record.platforms) ? [...new Set(record.platforms.map(String).filter(knownPlatform))] : [];
  return {
    id,
    name: isKnown(id) ? clients[id].name : name,
    people,
    platforms,
    others: cleanOthers(record.others),
    ...(typeof record.savedAt === "string" ? { savedAt: record.savedAt } : {}),
    ...(typeof record.savedBy === "string" ? { savedBy: record.savedBy } : {}),
  };
}

async function readRaw(): Promise<RawRecord[]> {
  try {
    const parsed = JSON.parse(await readFile(filePath(), "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const records: RawRecord[] = [];
    for (const item of parsed) {
      const record = cleanRecord(item);
      if (!record || seen.has(record.id)) continue;
      seen.add(record.id);
      records.push(record);
    }
    return records;
  } catch {
    return [];
  }
}

export async function listClientRecords(allowed: ClientId[]): Promise<StoredClient[]> {
  const saved = await readRaw();
  const byId = new Map(saved.map((record) => [record.id, record]));
  const known = knownOrder.filter((id) => allowed.includes(id) && !byId.get(id)?.deleted).map((id) => {
    const stored = byId.get(id);
    const defaults = warehouse[id] ?? [];
    return {
      id,
      name: clients[id].name,
      people: stored?.people ?? [],
      platforms: stored?.platforms ?? defaults,
      others: stored?.others ?? [],
      standIn: clients[id].standIn,
      known: true,
      recorded: Boolean(stored),
    };
  });
  const extras = saved
    .filter((record) => !isKnown(record.id) && !record.deleted)
    .map((record) => ({
      id: record.id,
      name: record.name,
      people: record.people,
      platforms: record.platforms,
      others: record.others ?? [],
      standIn: false,
      known: false,
      recorded: true,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...known, ...extras];
}

export async function upsertClientRecord(record: RawRecord) {
  const clean = cleanRecord(record);
  if (!clean) throw new Error("That client record cannot be saved.");
  const root = path.join(process.cwd(), ".data");
  await mkdir(root, { recursive: true });
  const existing = await readRaw();
  const next = existing.filter((item) => item.id !== clean.id);
  next.push({ ...clean, savedAt: new Date().toISOString(), ...(record.savedBy ? { savedBy: record.savedBy } : {}) });
  await writeFile(filePath(), JSON.stringify(next, null, 2));
}

export async function deleteClientRecord(id: string) {
  if (!isKnown(id) && !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("That client cannot be deleted.");
  const root = path.join(process.cwd(), ".data");
  await mkdir(root, { recursive: true });
  const existing = await readRaw();
  const next = isKnown(id)
    ? [
        ...existing.filter((item) => item.id !== id),
        { id, name: clients[id].name, people: [], platforms: [], deleted: true, savedAt: new Date().toISOString() },
      ]
    : existing.filter((item) => item.id !== id);
  await writeFile(filePath(), JSON.stringify(next, null, 2));
}
