import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { adminInclude, expiringWhere, getCounts, toAdminItem } from "@/lib/adminops";
import { evaluateHealth } from "@/lib/health";

export const dynamic = "force-dynamic";

const iso = (d: Date) => d.toISOString().slice(0, 10);

// GET /api/admin/overview -> suvestinė, darbų būklė, augimo grafikai, kas reikalauja dėmesio
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const asked = Number(new URL(req.url).searchParams.get("days"));
  const DAYS = [14, 30, 90].includes(asked) ? asked : 14;

  const today = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
  const from = new Date(today.getTime() - (DAYS - 1) * 86_400_000);

  const [counts, newest, expiring, rankDay, health, stats, created, openMessages] = await Promise.all([
    getCounts(),
    prisma.channel.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: adminInclude }),
    prisma.channel.findMany({ where: expiringWhere(), orderBy: { activatedAt: "asc" }, take: 15, include: adminInclude }),
    prisma.rankingHistory.findFirst({ orderBy: { date: "desc" }, select: { date: true } }),
    prisma.syncStatus.findMany(),
    prisma.channelStat.findMany({
      where: { date: { gte: from }, channel: { status: "APPROVED" } },
      select: { date: true, avgViewers: true, peakViewers: true, hoursStreamed: true },
    }),
    prisma.channel.findMany({ where: { createdAt: { gte: from } }, select: { createdAt: true } }),
    prisma.contactMessage.count({ where: { resolvedAt: null } }),
  ]);

  const series = Array.from({ length: DAYS }, (_, i) => {
    const d = iso(new Date(from.getTime() + i * 86_400_000));
    return { date: d, active: 0, hours: 0, viewers: 0, newChannels: 0 };
  });
  const idx = new Map(series.map((s, i) => [s.date, i]));
  for (const st of stats) {
    const i = idx.get(iso(st.date));
    if (i === undefined) continue;
    if (st.avgViewers > 0 || st.peakViewers > 0) series[i].active += 1;
    series[i].hours += st.hoursStreamed;
    series[i].viewers += st.avgViewers;
  }
  for (const c of created) {
    const i = idx.get(iso(c.createdAt));
    if (i !== undefined) series[i].newChannels += 1;
  }
  for (const s of series) s.hours = Math.round(s.hours * 10) / 10;

  const platforms = await Promise.all(
    (["TWITCH", "KICK", "YOUTUBE"] as const).map(async (platform) => ({
      platform,
      live: await prisma.liveStream.count({ where: { isLive: true, channel: { platform, status: "APPROVED" } } }),
      channels: await prisma.channel.count({ where: { platform, status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } } }),
    }))
  );

  return NextResponse.json({
    counts,
    health: evaluateHealth(health),
    platforms,
    series,
    expiring: expiring.map(toAdminItem),
    newest: newest.map(toAdminItem),
    rankingDate: rankDay?.date ?? null,
    openMessages,
    days: DAYS,
  });
}
