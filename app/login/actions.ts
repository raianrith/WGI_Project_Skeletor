"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { matchClient, wgiAccount } from "@/lib/accounts";
import { currentSession, setSession } from "@/lib/current-session";
import { openWgiSession } from "@/lib/profiles";
import { noteSignOut } from "@/lib/sign-ins";
import { credentialsMatch, SESSION_COOKIE } from "@/lib/session";

export type SignInState = { error: string; attempt: number };
export type Door = "wgi" | "client";

export async function signIn(state: SignInState, formData: FormData): Promise<SignInState> {
  const secret = process.env.WGI360_SECRET;
  const door = formData.get("door") === "client" ? "client" : "wgi";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const failed = { error: "That email and password do not match.", attempt: state.attempt + 1 };

  if (!secret) return { error: "Sign-in is not set up on this server.", attempt: state.attempt + 1 };

  if (door === "client") {
    const clientId = await matchClient(email, password, secret);
    if (!clientId) return failed;
    await setSession("client", clientId, { email });
    redirect("/enter");
  }

  const account = wgiAccount();
  if (!account) return { error: "The Weidert sign-in is not set up on this server.", attempt: state.attempt + 1 };
  const emailMatches = await credentialsMatch(email, account.email, secret);
  const passwordMatches = await credentialsMatch(password, account.password, secret);
  if (!emailMatches || !passwordMatches) return failed;
  redirect(await openWgiSession(email));
}

export async function signOut() {
  await noteSignOut((await currentSession())?.email);
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
