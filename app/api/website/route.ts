import { NextResponse, type NextRequest } from "next/server";
import { currentSession } from "@/lib/current-session";
import { canSeeClient } from "@/lib/warehouse";
import { loadWebsite } from "@/lib/website-load";

export async function GET(request: NextRequest) {
  const clientId = request.nextUrl.searchParams.get("client") ?? "";
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(clientId) || !canSeeClient(session, clientId)) {
    return NextResponse.json({ error: "This client is not available." }, { status: 403 });
  }
  const data = await loadWebsite(clientId);
  if (!data) return NextResponse.json({ error: "No website data yet." }, { status: 404 });
  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
