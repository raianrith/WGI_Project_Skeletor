import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/session";

function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/legacy" || pathname.startsWith("/legacy/")) {
    const next = pathname === "/legacy" ? "/" : pathname.slice("/legacy".length);
    return NextResponse.redirect(new URL(next, request.url));
  }
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value, process.env.WGI360_SECRET);
  const onLogin = pathname === "/login" || pathname.startsWith("/login/");
  const unfinished = session?.role === "wgi" && !session.ready;

  if (unfinished && !session.email) {
    const response = onLogin ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
    return clearSession(response);
  }

  if (onLogin) {
    if (!session || pathname !== "/login") return NextResponse.next();
    return NextResponse.redirect(new URL(unfinished ? "/setup" : "/enter", request.url));
  }

  if (!session) return NextResponse.redirect(new URL("/login", request.url));
  if (unfinished && pathname !== "/setup") return NextResponse.redirect(new URL("/setup", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/refresh|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)"],
};
