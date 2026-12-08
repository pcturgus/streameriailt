import { NextResponse } from "next/server";
import { Platform } from "@prisma/client";
import { getBoard } from "@/lib/publicData";

const PAGE_SIZE = 10;

// GET /api/leaderboard?page=1&tab=main|rising|new&platform=TWITCH|KICK|YOUTUBE
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const tab = sp.get("tab");
  const period = tab === "rising" ? "rising" : tab === "new" ? "new" : "30d";
  const pf = (sp.get("platform") ?? "").toUpperCase();
  const platform = pf in Platform ? (pf as Platform) : undefined;

  // Kūrėjas, transliuojantis keliose platformose, rodomas visose jų skiltyse (pagrindinė platforma arba papildoma)
  const rows = (await getBoard(period)).filter((r) => !platform || r.channel.platform === platform || r.altPlatforms.includes(platform));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1), totalPages);
  const items = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return NextResponse.json(
    { period, items, total, page, pageSize: PAGE_SIZE, totalPages },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
