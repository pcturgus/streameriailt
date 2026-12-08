import { NextResponse } from "next/server";
import { getClips } from "@/lib/publicData";

// GET /api/clips -> paskutinių 7 dienų klipai pagal peržiūras. Filtrai ir ribojimas "2 iš kanalo" taikomi puslapyje.
export async function GET() {
  return NextResponse.json({ clips: await getClips() }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
}
