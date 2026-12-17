import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { warehouseTag } from "@/lib/warehouse";

// Called after the warehouse rebuilds a client's marts, so pages show new data without waiting for the cache to expire.
export async function POST(request: NextRequest) {
  const token = process.env.WGI360_REFRESH_TOKEN;
  if (!token || request.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { clients?: unknown };
  const clients = Array.isArray(body.clients) ? body.clients.filter((id): id is string => typeof id === "string" && /^[a-z][a-z0-9_]{1,30}$/.test(id)) : [];
  for (const id of clients) revalidateTag(warehouseTag(id));
  return NextResponse.json({ refreshed: clients });
}
