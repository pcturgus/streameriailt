import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { notifyDiscord } from "@/lib/discord";

export const dynamic = "force-dynamic";

// POST { id, message } -> vartotojas tęsia pokalbį (kol administratorius nepažymėjo „išspręsta“)
export async function POST(req: Request) {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "Reikia prisijungti" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: string; message?: string } | null;
  const message = (body?.message ?? "").replace(/\r\n/g, "\n").trim();
  if (!body?.id) return NextResponse.json({ error: "Neteisingi duomenys" }, { status: 400 });
  if (message.length < 2) return NextResponse.json({ error: "Žinutė per trumpa" }, { status: 400 });
  if (message.length > 2000) return NextResponse.json({ error: "Žinutė per ilga (daugiausia 2000 simbolių)" }, { status: 400 });

  const m = await prisma.contactMessage.findFirst({ where: { id: body.id, userId: user.id }, select: { id: true, reply: true, resolvedAt: true } });
  if (!m) return NextResponse.json({ error: "Žinutė nerasta" }, { status: 404 });
  if (m.resolvedAt) return NextResponse.json({ error: "Pokalbis jau išspręstas. Galite parašyti naują žinutę." }, { status: 409 });
  if (!m.reply) return NextResponse.json({ error: "Palaukite administratoriaus atsakymo" }, { status: 409 });

  const recent = await prisma.contactEntry.count({ where: { fromAdmin: false, message: { userId: user.id }, createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
  if (recent >= 10) return NextResponse.json({ error: "Per daug žinučių, pabandykite vėliau" }, { status: 429 });

  await prisma.$transaction([
    prisma.contactEntry.create({ data: { messageId: m.id, fromAdmin: false, body: message } }),
    prisma.contactMessage.update({ where: { id: m.id }, data: { readAt: null } }), // admin skiltyje vėl „nauja“
  ]);
  await notifyDiscord(`💬 Atsakymas pokalbyje nuo ${user.displayName}: ${message.slice(0, 200)}${message.length > 200 ? "…" : ""}`);
  return NextResponse.json({ ok: true });
}
