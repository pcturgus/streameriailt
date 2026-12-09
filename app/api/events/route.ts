import { NextResponse } from "next/server";
import { getEvents } from "@/lib/events";

// GET /api/events – įvykių juostelė (iš kešo)
export async function GET() {
  const events = await getEvents().catch(() => []);
  return NextResponse.json({ events }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
