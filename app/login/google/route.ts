import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { googleConfigured, weidertDomain } from "@/lib/accounts";

export async function GET(request: NextRequest) {
  const back = new URL("/login", request.url);
  if (!googleConfigured()) {
    back.searchParams.set("error", "google");
    return NextResponse.redirect(back);
  }

  const state = crypto.randomUUID();
  const jar = await cookies();
  jar.set("wgi360_google", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/login/google",
    maxAge: 10 * 60,
  });

  const redirectUri = new URL("/login/google/callback", request.url).toString();
  const google = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  google.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID || "");
  google.searchParams.set("redirect_uri", redirectUri);
  google.searchParams.set("response_type", "code");
  google.searchParams.set("scope", "openid email profile");
  google.searchParams.set("hd", weidertDomain());
  google.searchParams.set("prompt", "select_account");
  google.searchParams.set("state", state);
  return NextResponse.redirect(google);
}
