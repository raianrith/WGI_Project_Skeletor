import { createHash } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { setSession } from "./current-session";
import { type SessionClientId } from "./session";

const root = path.join(process.cwd(), ".data");
const profileFile = path.join(root, "profiles.json");
const photoDir = path.join(root, "photos");
const photoExt = ["jpg", "png", "webp"] as const;
type PhotoExt = (typeof photoExt)[number];

export type StoredProfile = {
  name: string;
  all: boolean;
  clients: SessionClientId[];
  photo?: PhotoExt;
};

function hashEmail(email: string) {
  return createHash("sha256").update(email).digest("hex");
}

function isClient(value: unknown): value is SessionClientId {
  return value === "pq" || value === "apex" || value === "northline";
}

function cleanProfile(value: unknown): StoredProfile | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<StoredProfile>;
  const name = typeof record.name === "string" ? record.name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const clients = Array.isArray(record.clients) ? record.clients.filter(isClient) : [];
  const all = record.all === true;
  if (!name || (!all && clients.length === 0)) return null;
  const photo = photoExt.includes(record.photo as PhotoExt) ? (record.photo as PhotoExt) : undefined;
  return { name, all, clients: [...new Set(clients)], ...(photo ? { photo } : {}) };
}

async function readAll() {
  try {
    const parsed = JSON.parse(await readFile(profileFile, "utf8")) as Record<string, unknown>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function readProfile(email: string): Promise<StoredProfile | null> {
  const all = await readAll();
  return cleanProfile(all[email]);
}

export async function openWgiSession(email: string, suggestedName?: string, done = "/enter") {
  const profile = await readProfile(email);
  if (!profile) {
    await setSession("wgi", undefined, { email, name: suggestedName, ready: false });
    return "/setup";
  }
  await setSession("wgi", undefined, {
    email,
    name: profile.name,
    ready: true,
    allClients: profile.all,
    clients: profile.clients,
    photo: Boolean(profile.photo),
  });
  return done;
}

export function sniffPhoto(bytes: Uint8Array): PhotoExt | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (
    bytes.length > 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export async function saveProfile(email: string, profile: StoredProfile, photo?: { bytes: Uint8Array; ext: PhotoExt } | null) {
  await mkdir(root, { recursive: true });
  const all = await readAll();
  const previous = cleanProfile(all[email]);
  let next = profile;
  if (photo) {
    await mkdir(photoDir, { recursive: true });
    const file = path.join(photoDir, `${hashEmail(email)}.${photo.ext}`);
    await writeFile(file, photo.bytes);
    if (previous?.photo && previous.photo !== photo.ext) {
      await unlink(path.join(photoDir, `${hashEmail(email)}.${previous.photo}`)).catch(() => undefined);
    }
    next = { ...profile, photo: photo.ext };
  } else if (photo === null) {
    await deletePhoto(email);
    next = { ...profile };
    delete next.photo;
  } else if (previous?.photo) {
    next = { ...profile, photo: previous.photo };
  }
  all[email] = next;
  await writeFile(profileFile, JSON.stringify(all));
}

export async function deletePhoto(email: string) {
  const id = hashEmail(email);
  await Promise.all(photoExt.map((ext) => unlink(path.join(photoDir, `${id}.${ext}`)).catch(() => undefined)));
}

export async function readPhoto(email: string) {
  const profile = await readProfile(email);
  if (!profile?.photo) return null;
  try {
    const bytes = await readFile(path.join(photoDir, `${hashEmail(email)}.${profile.photo}`));
    const type = profile.photo === "png" ? "image/png" : profile.photo === "webp" ? "image/webp" : "image/jpeg";
    return { bytes, type };
  } catch {
    return null;
  }
}
