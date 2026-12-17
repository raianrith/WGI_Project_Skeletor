import { cookies } from "next/headers";
import { noteSignIn } from "./sign-ins";
import { SESSION_COOKIE, readSession, sessionMaxAge, sessionToken, type SessionIdentity, type SessionRole } from "./session";

export async function currentSession() {
  const jar = await cookies();
  return readSession(jar.get(SESSION_COOKIE)?.value, process.env.WGI360_SECRET);
}

export async function setSession(
  role: SessionRole,
  clientId?: string,
  identity?: SessionIdentity,
) {
  const secret = process.env.WGI360_SECRET;
  if (!secret) return false;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await sessionToken(secret, role, clientId, identity), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge(),
  });
  if (role === "client" || identity?.ready) await noteSignIn(identity?.email, { name: identity?.name, role, clientId });
  return true;
}
