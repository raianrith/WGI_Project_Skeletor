export const SESSION_COOKIE = "wgi360";
const DAY = 24 * 60 * 60;

export type SessionRole = "wgi" | "client";

const clientIds = ["pq"] as const;
export type SessionClientId = (typeof clientIds)[number];

export type SessionIdentity = {
  name?: string;
  email?: string;
  ready?: boolean;
  allClients?: boolean;
  clients?: SessionClientId[];
  photo?: boolean;
};

export type SessionPayload = {
  exp: number;
  role: SessionRole;
  clientId?: string;
  name?: string;
  email?: string;
  ready?: boolean;
  allClients?: boolean;
  clients?: SessionClientId[];
  photo?: boolean;
};

function knownClients(value: unknown) {
  if (!Array.isArray(value)) return [];
  const ids: SessionClientId[] = [];
  for (const item of value) {
    if ((clientIds as readonly unknown[]).includes(item) && !ids.includes(item as SessionClientId)) ids.push(item as SessionClientId);
  }
  return ids;
}

function cleanIdentity(name: unknown, email: unknown) {
  const identity: { name?: string; email?: string } = {};
  if (typeof name === "string") {
    const trimmed = name.replace(/\s+/g, " ").trim().slice(0, 80);
    if (trimmed) identity.name = trimmed;
  }
  if (typeof email === "string") {
    const trimmed = email.trim().toLowerCase().slice(0, 120);
    if (trimmed.includes("@") && !trimmed.includes(" ")) identity.email = trimmed;
  }
  return identity;
}

export function accountLabel(session: Pick<SessionPayload, "name" | "email">) {
  return session.name || session.email || "Weidert account";
}

export function accountInitials(session: Pick<SessionPayload, "name" | "email">) {
  const source = session.name || session.email?.split("@")[0] || "W";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

export function sessionMaxAge() {
  return 14 * DAY;
}

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const buffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function same(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function encode(payload: SessionPayload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(value.length + ((4 - (value.length % 4)) % 4), "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as SessionPayload;
}

export async function sessionToken(
  secret: string,
  role: SessionRole,
  clientId?: string,
  identity?: SessionIdentity,
) {
  const who = cleanIdentity(identity?.name, identity?.email);
  const clients = knownClients(identity?.clients);
  const allClients = identity?.allClients === true;
  const ready = role === "wgi" && identity?.ready === true && Boolean(who.name) && Boolean(who.email) && (allClients || clients.length > 0);
  const body = encode({
    exp: Date.now() + sessionMaxAge() * 1000,
    role,
    ...(clientId ? { clientId } : {}),
    ...who,
    ...(ready ? { ready: true } : {}),
    ...(allClients ? { allClients: true } : {}),
    ...(clients.length ? { clients } : {}),
    ...(identity?.photo ? { photo: true } : {}),
  });
  return `${body}.${await hmac(body, secret)}`;
}

export async function readSession(token: string | undefined, secret: string | undefined) {
  if (!token || !secret) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!body || !signature || !(await same(signature, await hmac(body, secret)))) return null;
  try {
    const payload = decode(body);
    if (payload.exp < Date.now()) return null;
    if (payload.role !== "wgi" && payload.role !== "client") return null;
    if (payload.role === "client" && !payload.clientId) return null;
    const who = cleanIdentity(payload.name, payload.email);
    const clients = knownClients(payload.clients);
    const allClients = payload.allClients === true;
    const ready = payload.role === "wgi" && payload.ready === true && Boolean(who.name) && Boolean(who.email) && (allClients || clients.length > 0);
    return {
      exp: payload.exp,
      role: payload.role,
      ...(payload.clientId ? { clientId: payload.clientId } : {}),
      ...who,
      ...(ready ? { ready: true } : {}),
      ...(allClients ? { allClients: true } : {}),
      ...(clients.length ? { clients } : {}),
      ...(payload.photo === true ? { photo: true } : {}),
    };
  } catch {
    return null;
  }
}

export async function credentialsMatch(given: string, expected: string, secret: string) {
  return same(await hmac(given, secret), await hmac(expected, secret));
}
