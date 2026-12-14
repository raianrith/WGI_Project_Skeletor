"use server";

import { deleteClientRecord, upsertClientRecord } from "@/lib/client-records";
import { currentSession } from "@/lib/current-session";
import { knownPlatform, readPlatformOthers } from "@/lib/onboarding";
import { clients, type ClientId } from "@/lib/sample";

export type ClientInfoState = { error: string; saved?: string; deleted?: string };

const known = new Set<string>(["pq", "apex", "northline"]);

function clean(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isKnown(id: string): id is ClientId {
  return known.has(id);
}

export async function saveClientInfo(_state: ClientInfoState, formData: FormData): Promise<ClientInfoState> {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.ready) return { error: "Sign in as Weidert to save a client." };

  const posted = String(formData.get("id") ?? "");
  const id = posted === "new" ? crypto.randomUUID() : posted;
  if (!isKnown(id) && !/^[0-9a-f-]{36}$/i.test(id)) return { error: "That client cannot be saved." };

  const name = isKnown(id) ? clients[id].name : clean(String(formData.get("client") ?? ""), 120);
  if (!name) return { error: "Name the client." };

  const names = formData.getAll("personName").map((item) => clean(String(item), 80));
  const emails = formData.getAll("personEmail").map((item) => clean(String(item), 120).toLowerCase());
  const phones = formData.getAll("personPhone").map((item) => clean(String(item), 40));
  const people = [];
  for (let index = 0; index < names.length; index += 1) {
    const person = { name: names[index] ?? "", email: emails[index] ?? "", phone: phones[index] ?? "" };
    if (!person.name && !person.email && !person.phone) continue;
    if (!person.name || !person.email) return { error: "Each person needs a name and an email." };
    if (!validEmail(person.email)) return { error: "Use a full email for each person." };
    people.push(person);
  }

  const platforms = [...new Set(formData.getAll("platform").map((item) => String(item)).filter(knownPlatform))];
  const extra = readPlatformOthers(formData);
  if (extra.error) return { error: extra.error };
  await upsertClientRecord({ id, name, people, platforms, others: extra.others, savedBy: session.email });
  return { error: "", saved: `${id}:${Date.now()}` };
}

export async function deleteClientInfo(_state: ClientInfoState, formData: FormData): Promise<ClientInfoState> {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.ready) return { error: "Sign in as Weidert to delete a client." };
  const id = String(formData.get("id") ?? "");
  if (!isKnown(id) && !/^[0-9a-f-]{36}$/i.test(id)) return { error: "That client cannot be deleted." };
  await deleteClientRecord(id);
  return { error: "", deleted: `${id}:${Date.now()}` };
}
