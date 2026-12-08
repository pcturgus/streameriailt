import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { buildThread } from "@/lib/contactThread";

export const dynamic = "force-dynamic";
const PAGE = 20;

// GET /api/admin/messages?filter=open|unread|resolved|all&page=&q=   (count=1 grąžina tik neperskaitytų skaičių)
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const sp = new URL(req.url).searchParams;
  const unread = await prisma.contactMessage.count({ where: { readAt: null } });
  if (sp.get("count")) return NextResponse.json({ unread });

  const page = Math.max(1, Number(sp.get("page")) || 1);
  const q = sp.get("q")?.trim();
  const where = {
    ...(sp.get("filter") === "unread" ? { readAt: null } : {}),
    ...(sp.get("filter") === "open" ? { resolvedAt: null } : {}),
    ...(sp.get("filter") === "resolved" ? { resolvedAt: { not: null } } : {}),
    ...(q ? { OR: [{ body: { contains: q, mode: "insensitive" as const } }, { user: { displayName: { contains: q, mode: "insensitive" as const } } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE,
      include: { entries: { orderBy: { createdAt: "asc" as const } }, user: { select: { id: true, displayName: true, avatarUrl: true, accounts: { select: { provider: true } }, channels: { select: { id: true, displayName: true, platform: true } } } } },
    }),
  ]);
  return NextResponse.json({
    unread, total, page, totalPages: Math.max(1, Math.ceil(total / PAGE)),
    items: rows.map((m) => ({
      id: m.id, category: m.category, body: m.body, createdAt: m.createdAt, readAt: m.readAt, reply: m.reply, repliedAt: m.repliedAt, resolvedAt: m.resolvedAt,
      thread: buildThread(m).map((t) => ({ fromAdmin: t.fromAdmin, body: t.body, at: t.at })),
      user: { id: m.user.id, displayName: m.user.displayName, avatarUrl: m.user.avatarUrl, providers: m.user.accounts.map((a) => a.provider), channels: m.user.channels },
    })),
  });
}
