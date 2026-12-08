import { NextResponse } from "next/server";
import { Platform } from "@prisma/client";
import { getLive } from "@/lib/publicData";

// GET /api/streams/live?platform=twitch&category=gaming&q=cs2 (filtruojama iš kešo, bazė nežadinama)
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const p = sp.get("platform")?.toUpperCase();
  const platform = p && p in Platform ? (p as Platform) : undefined;
  const category = sp.get("category");
  const q = sp.get("q")?.trim().toLowerCase();

  const all = await getLive();
  const streams = all
    .filter(
      (s) =>
        (!platform || s.channel.platform === platform) &&
        (!category || category === "visi" || s.category === category) &&
        (!q || [s.title, s.game, s.channel.displayName].some((t) => t.toLowerCase().includes(q)))
    )
    .slice(0, 60);

  return NextResponse.json(
    { totals: { live: all.length, viewers: all.reduce((a, s) => a + s.viewers, 0) }, streams },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
  );
}
