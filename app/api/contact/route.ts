import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { notifyDiscord } from "@/lib/discord";
import { buildThread, isUnseen } from "@/lib/contactThread";

export const dynamic = "force-dynamic";

const CATEGORIES: Record<string, string> = { channel: "Kanalas", vip: "VIP", bug: "Klaida", other: "Kita" };
const MIN = 10;
const MAX = 2000;

// GET -> prisijungusio vartotojo pokalbiai ir kiek jų turi naujų atsakymų
export async function GET() {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ items: [], unseen: 0 });
  const rows = await prisma.contactMessage.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30,
    include: { entries: { orderBy: { createdAt: "asc" } } },
  });
  const items = rows.map((r) => ({
    id: r.id, category: r.category, createdAt: r.createdAt,
    resolved: !!r.resolvedAt,
    canReply: !r.resolvedAt && !!r.reply, // rašyti toliau galima po pirmo administratoriaus atsakymo
    unseen: isUnseen(r),
    thread: buildThread(r).map((t) => ({ fromAdmin: t.fromAdmin, body: t.body, at: t.at })),
  }));
  return NextResponse.json({ items, unseen: items.filter((i) => i.unseen).length });
}

// POST { category, message, website } -> išsaugo žinutę administratoriui. Reikia būti prisijungus.
export async function POST(req: Request) {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "Norėdami parašyti, prisijunkite" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { category?: string; message?: string; website?: string } | null;
  if (body?.website) return NextResponse.json({ ok: true }); // sukčių spąstai: žmogus šio lauko nemato
  const category = body?.category && body.category in CATEGORIES ? body.category : "other";
  const message = (body?.message ?? "").replace(/\r\n/g, "\n").trim();
  if (message.length < MIN) return NextResponse.json({ error: `Žinutė per trumpa (bent ${MIN} simbolių)` }, { status: 400 });
  if (message.length > MAX) return NextResponse.json({ error: `Žinutė per ilga (daugiausia ${MAX} simbolių)` }, { status: 400 });

  // ribos nuo piktnaudžiavimo: 3 per valandą ir 10 per parą
  const now = Date.now();
  const [hour, dayCount] = await Promise.all([
    prisma.contactMessage.count({ where: { userId: user.id, createdAt: { gte: new Date(now - 3_600_000) } } }),
    prisma.contactMessage.count({ where: { userId: user.id, createdAt: { gte: new Date(now - 86_400_000) } } }),
  ]);
  if (hour >= 3 || dayCount >= 10) return NextResponse.json({ error: "Per daug žinučių, pabandykite vėliau" }, { status: 429 });

  await prisma.contactMessage.create({ data: { userId: user.id, category, body: message } });
  await notifyDiscord(`📩 Nauja žinutė (${CATEGORIES[category]}) nuo ${user.displayName}: ${message.slice(0, 200)}${message.length > 200 ? "…" : ""}`);
  return NextResponse.json({ ok: true });
}
