import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET /api/admin/search?q=  -> bendra paieška: kanalai, vartotojai, klipai, žinutės
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 2) return NextResponse.json({ channels: [], users: [], clips: [], messages: [] });
  const has = { contains: q, mode: "insensitive" as const };
  const [channels, users, clips, messages] = await Promise.all([
    prisma.channel.findMany({
      where: { OR: [{ login: has }, { displayName: has }] },
      orderBy: { createdAt: "desc" }, take: 8,
      select: { id: true, displayName: true, platform: true, status: true, avatarUrl: true },
    }),
    prisma.user.findMany({ where: { displayName: has }, take: 5, select: { id: true, displayName: true, avatarUrl: true } }),
    prisma.clip.findMany({ where: { title: has }, orderBy: { views: "desc" }, take: 5, select: { id: true, title: true, channel: { select: { displayName: true } } } }),
    prisma.contactMessage.findMany({
      where: { OR: [{ body: has }, { user: { displayName: has } }] }, orderBy: { createdAt: "desc" }, take: 4,
      select: { id: true, body: true, user: { select: { displayName: true } } },
    }),
  ]);
  return NextResponse.json({
    channels,
    users,
    clips: clips.map((c) => ({ id: c.id, title: c.title, channel: c.channel.displayName })),
    messages: messages.map((m) => ({ id: m.id, body: m.body.slice(0, 80), user: m.user.displayName })),
  });
}
