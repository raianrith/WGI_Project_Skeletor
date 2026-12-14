import { clients, type ClientId } from "./sample";
import { credentialsMatch } from "./session";

export function isClientId(value: string | undefined): value is ClientId {
  return value === "pq" || value === "apex" || value === "northline";
}

type ClientAccount = { clientId: ClientId; email: string; password: string };

function clientAccounts(): ClientAccount[] {
  const raw = process.env.WGI360_CLIENTS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Array<{ clientId?: string; email?: string; password?: string }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((row) => {
      const email = row.email?.trim().toLowerCase();
      if (!email || !row.password || !isClientId(row.clientId)) return [];
      return [{ clientId: row.clientId, email, password: row.password }];
    });
  } catch {
    return [];
  }
}

export async function matchClient(email: string, password: string, secret: string) {
  for (const account of clientAccounts()) {
    const emailMatches = await credentialsMatch(email, account.email, secret);
    const passwordMatches = await credentialsMatch(password, account.password, secret);
    if (emailMatches && passwordMatches) return clients[account.clientId].id;
  }
  return null;
}

export function wgiAccount() {
  const email = process.env.WGI360_EMAIL?.trim().toLowerCase();
  const password = process.env.WGI360_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function weidertDomain() {
  return (process.env.WGI360_GOOGLE_DOMAIN || "weidert.com").trim().toLowerCase();
}
