import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { googleConfigured, weidertDomain } from "@/lib/accounts";
import { openWgiSession } from "@/lib/profiles";

export async function GET(request: NextRequest) {
  const back = new URL("/login", request.url);
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const saved = jar.get("wgi360_google")?.value;
  jar.set("wgi360_google", "", { httpOnly: true, sameSite: "lax", path: "/login/google", maxAge: 0 });

  if (request.nextUrl.searchParams.get("error") || !code || !state || state !== saved) {
    back.searchParams.set("error", "denied");
    return NextResponse.redirect(back);
  }
  if (!googleConfigured() || !process.env.WGI360_SECRET) {
    back.searchParams.set("error", "google");
    return NextResponse.redirect(back);
  }

  const redirectUri = new URL("/login/google/callback", request.url).toString();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) {
    back.searchParams.set("error", "denied");
    return NextResponse.redirect(back);
  }

  const tokens = (await tokenResponse.json()) as { access_token?: string };
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token || ""}` },
  });
  if (!profileResponse.ok) {
    back.searchParams.set("error", "denied");
    return NextResponse.redirect(back);
  }

  const profile = (await profileResponse.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    given_name?: string;
    family_name?: string;
  };
  const email = profile.email?.trim().toLowerCase() || "";
  const domain = weidertDomain();
  if (!profile.email_verified || !email.endsWith(`@${domain}`)) {
    back.searchParams.set("error", "domain");
    return NextResponse.redirect(back);
  }

  const name = (profile.name || [profile.given_name, profile.family_name].filter(Boolean).join(" ")).replace(/\s+/g, " ").trim();
  const destination = await openWgiSession(email, name);
  return NextResponse.redirect(new URL(destination, request.url));
}
