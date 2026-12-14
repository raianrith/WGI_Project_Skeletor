"use server";

import { redirect } from "next/navigation";
import { currentSession } from "@/lib/current-session";
import { openWgiSession, saveProfile, sniffPhoto, type StoredProfile } from "@/lib/profiles";
import type { SessionClientId } from "@/lib/session";

export type SetupState = { error: string };

const maxPhoto = 2 * 1000 * 1000;

function pickedClients(formData: FormData) {
  const ids: SessionClientId[] = [];
  for (const value of formData.getAll("clients")) {
    if ((value === "pq" || value === "apex" || value === "northline") && !ids.includes(value)) ids.push(value);
  }
  return ids;
}

export async function saveSetup(_state: SetupState, formData: FormData): Promise<SetupState> {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.email) redirect("/login");

  const keepName = formData.get("keepName") === "1";
  const keepAccess = formData.get("keepAccess") === "1";
  const name = keepName ? session.name || "" : String(formData.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const all = keepAccess ? Boolean(session.allClients) : formData.get("all") === "1";
  const clients = keepAccess ? (session.clients ?? []) : pickedClients(formData);
  if (!name) return { error: "Write your name." };
  if (!all && clients.length === 0) return { error: "Pick at least one client, or select all." };

  const profile: StoredProfile = { name, all, clients };
  const file = formData.get("photo");
  const remove = formData.get("removePhoto") === "1";
  let photo: { bytes: Uint8Array; ext: "jpg" | "png" | "webp" } | null | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > maxPhoto) return { error: "Use a JPEG, PNG, or WebP photo under 2 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = sniffPhoto(bytes);
    if (!ext) return { error: "Use a JPEG, PNG, or WebP photo under 2 MB." };
    photo = { bytes, ext };
  } else if (remove) {
    photo = null;
  }

  await saveProfile(session.email, profile, photo);
  redirect(await openWgiSession(session.email, undefined, session.ready ? "/" : "/enter"));
}
