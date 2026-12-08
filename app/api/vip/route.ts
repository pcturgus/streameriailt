import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/vip -> šiuo metu aktyvūs VIP rėmėjai (rodomi pagrindiniame baneryje)
export async function GET() {
  try {
    const now = new Date();
    const rows = await prisma.vipSponsor.findMany({
      where: { startsAt: { lte: now }, endsAt: { gt: now } },
      orderBy: { startsAt: "asc" },
      take: 20,
      select: { id: true, platform: true, login: true, displayName: true, avatarUrl: true, url: true, title: true, game: true },
    });
    return NextResponse.json({ sponsors: rows }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ sponsors: [] });
  }
}
