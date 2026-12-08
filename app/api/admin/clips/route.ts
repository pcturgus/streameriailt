import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 7; // tiek pat, kiek rodoma svetainėje; senesni klipai čia nerodomi ir kas valandą ištrinami

// GET /api/admin/clips?q=&hidden=1&sort=views|new&game=&channel=&days=1|3|7&minViews=&posted=0|1&limit=
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const days = Math.min(WINDOW_DAYS, Math.max(1, Number(sp.get("days")) || WINDOW_DAYS));
  const since = new Date(Date.now() - days * 86_400_000);
  const limit = Math.min(500, Math.max(20, Number(sp.get("limit")) || 60));
  const minViews = Math.max(0, Number(sp.get("minViews")) || 0);
  const game = sp.get("game");
  const channel = sp.get("channel");
  const posted = sp.get("posted");

  const where = {
    createdAt: { gte: since },
    ...(sp.get("hidden") === "1" ? { hidden: true } : {}),
    ...(game ? (game === "__none" ? { gameName: null } : { gameName: game }) : {}),
    ...(channel ? { channel: { login: channel } } : {}),
    ...(minViews ? { views: { gte: minViews } } : {}),
    ...(posted === "0" ? { postedAt: null } : posted === "1" ? { postedAt: { not: null } } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { channel: { displayName: { contains: q, mode: "insensitive" as const } } }] } : {}),
  };

  const [rows, total, window] = await Promise.all([
    prisma.clip.findMany({
      where,
      orderBy: sp.get("sort") === "new" ? { createdAt: "desc" } : { views: "desc" },
      take: limit,
      include: { channel: { select: { displayName: true, url: true, login: true } } },
    }),
    prisma.clip.count({ where }),
    // pasirinkimų sąrašams: visi laikotarpio klipai
    prisma.clip.findMany({ where: { createdAt: { gte: since } }, select: { gameName: true, channel: { select: { login: true, displayName: true } } } }),
  ]);

  const games = new Map<string, number>();
  const channels = new Map<string, { name: string; n: number }>();
  for (const c of window) {
    const g = c.gameName ?? "__none";
    games.set(g, (games.get(g) ?? 0) + 1);
    const ch = channels.get(c.channel.login) ?? { name: c.channel.displayName, n: 0 };
    ch.n++;
    channels.set(c.channel.login, ch);
  }

  return NextResponse.json({
    total,
    limit,
    games: [...games.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    channels: [...channels.entries()].map(([login, v]) => ({ login, name: v.name, n: v.n })).sort((a, b) => b.n - a.n),
    clips: rows.map((c) => ({
      id: c.id, title: c.title, views: c.views, hidden: c.hidden, thumbnailUrl: c.thumbnailUrl, embedUrl: c.embedUrl,
      durationSec: c.durationSec, createdAt: c.createdAt, platform: c.platform, platformId: c.platformId,
      channelName: c.channel.displayName, channelUrl: c.channel.url, channelLogin: c.channel.login,
      gameName: c.gameName, postedAt: c.postedAt,
    })),
  });
}
