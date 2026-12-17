import { readFile } from "node:fs/promises";
import path from "node:path";
import { weidertDomain } from "./accounts";
import { sessionMaxAge } from "./session";
import { sessionOpen, signIns } from "./sign-ins";

export type AccessPerson = {
  email: string;
  name: string;
  side: "weidert" | "client";
  reach: "all" | "client";
  method: string;
  signedInAt: string | null;
  open: boolean;
  until: string | null;
};

type Profile = { name?: string; all?: boolean; clients?: string[] };

async function profiles(): Promise<Record<string, Profile>> {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), ".data", "profiles.json"), "utf8")) as Record<string, Profile>;
  } catch {
    return {};
  }
}

function clientAccounts() {
  try {
    const parsed = JSON.parse(process.env.WGI360_CLIENTS ?? "[]") as Array<{ clientId?: string; email?: string }>;
    return Array.isArray(parsed) ? parsed.flatMap((row) => (row.clientId && row.email ? [{ clientId: row.clientId, email: row.email.trim().toLowerCase() }] : [])) : [];
  } catch {
    return [];
  }
}

export async function accessByClient(clientIds: string[]): Promise<Record<string, AccessPerson[]>> {
  const [stored, log] = await Promise.all([profiles(), signIns()]);
  const domain = weidertDomain();
  const admin = process.env.WGI360_EMAIL?.trim().toLowerCase();
  const seen = (email: string) => {
    const record = log[email];
    const open = sessionOpen(record);
    return {
      signedInAt: record?.signedInAt ?? null,
      open,
      until: open && record ? new Date(Date.parse(record.signedInAt) + sessionMaxAge() * 1000).toISOString() : null,
    };
  };
  const result: Record<string, AccessPerson[]> = {};
  for (const clientId of clientIds) {
    const account = clientId === "viking" ? "northline" : clientId;
    const people: AccessPerson[] = [];
    for (const [email, profile] of Object.entries(stored)) {
      if (!profile?.name || !(profile.all || profile.clients?.includes(account))) continue;
      const google = email.endsWith(`@${domain}`);
      people.push({
        email,
        name: profile.name,
        side: "weidert",
        reach: profile.all ? "all" : "client",
        method: email === admin ? "Weidert password" : google ? "Google Workspace" : "Weidert password",
        ...seen(email),
      });
    }
    if (admin && !people.some((person) => person.email === admin)) {
      people.push({ email: admin, name: "Weidert admin", side: "weidert", reach: "all", method: "Weidert password", ...seen(admin) });
    }
    for (const login of clientAccounts().filter((row) => row.clientId === account)) {
      people.push({ email: login.email, name: "Client login", side: "client", reach: "client", method: "Client password", ...seen(login.email) });
    }
    result[clientId] = people.sort((left, right) => Number(right.open) - Number(left.open) || left.side.localeCompare(right.side) || left.name.localeCompare(right.name));
  }
  return result;
}
