import { NextResponse } from "next/server";
import { gameArt } from "@/lib/gameArt";

// GET /api/game-art?names=Counter-Strike%202|Just%20Chatting
// Grąžina žaidimų viršelius kategorijų plytelėms.
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("names") ?? "";
  const names = [...new Set(raw.split("|").map((s) => s.trim()).filter((s) => s && s.length <= 100 && s !== "Kita"))].slice(0, 24);
  const art = names.length ? await gameArt(names) : {};
  return NextResponse.json(
    { art },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } }
  );
}
