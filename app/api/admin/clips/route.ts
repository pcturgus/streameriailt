import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 7; // tiek pat, kiek rodoma svetainėje; senesni klipai čia nerodomi ir kas valandą ištrinami

// GET /api/admin/clips?q=&hidden=1&sort=views|new
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000);

  const rows = await prisma.clip.findMany({
    where: {
      createdAt: { gte: since },
      ...(sp.get("hidden") === "1" ? { hidden: true } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { channel: { displayName: { contains: q, mode: "insensitive" } } }] } : {}),
    },
    orderBy: sp.get("sort") === "new" ? { createdAt: "desc" } : { views: "desc" },
    take: 200,
    include: { channel: { select: { displayName: true, url: true, login: true } } },
  });

  return NextResponse.json({
    clips: rows.map((c) => ({
      id: c.id, title: c.title, views: c.views, hidden: c.hidden, thumbnailUrl: c.thumbnailUrl, embedUrl: c.embedUrl,
      durationSec: c.durationSec, createdAt: c.createdAt, platform: c.platform, platformId: c.platformId,
      channelName: c.channel.displayName, channelUrl: c.channel.url, channelLogin: c.channel.login,
    })),
  });
}
