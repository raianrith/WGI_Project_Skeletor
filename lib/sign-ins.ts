import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { sessionMaxAge, type SessionRole } from "./session";

const root = path.join(process.cwd(), ".data");
const file = path.join(root, "sign-ins.json");

export type SignInRecord = { name?: string; role: SessionRole; clientId?: string; signedInAt: string; signedOutAt?: string };

async function readAll(): Promise<Record<string, SignInRecord>> {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as Record<string, SignInRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeAll(all: Record<string, SignInRecord>) {
  await mkdir(root, { recursive: true });
  await writeFile(file, JSON.stringify(all));
}

export async function noteSignIn(email: string | undefined, record: Omit<SignInRecord, "signedInAt" | "signedOutAt">) {
  if (!email) return;
  const all = await readAll();
  all[email] = { ...record, signedInAt: new Date().toISOString() };
  await writeAll(all).catch(() => undefined);
}

export async function noteSignOut(email: string | undefined) {
  if (!email) return;
  const all = await readAll();
  if (!all[email]) return;
  all[email] = { ...all[email], signedOutAt: new Date().toISOString() };
  await writeAll(all).catch(() => undefined);
}

export async function signIns() {
  return readAll();
}

export function sessionOpen(record: SignInRecord | undefined, now = Date.now()) {
  if (!record) return false;
  const started = Date.parse(record.signedInAt);
  if (record.signedOutAt && Date.parse(record.signedOutAt) >= started) return false;
  return now - started < sessionMaxAge() * 1000;
}
