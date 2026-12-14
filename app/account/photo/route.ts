import { NextResponse } from "next/server";
import { currentSession } from "@/lib/current-session";
import { readPhoto } from "@/lib/profiles";

export async function GET() {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.email || !session.photo) {
    return new NextResponse(null, { status: 404 });
  }
  const photo = await readPhoto(session.email);
  if (!photo) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "private, no-cache",
    },
  });
}
