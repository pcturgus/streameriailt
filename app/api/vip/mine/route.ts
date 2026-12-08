import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { parseVipProfile } from "@/lib/vipProfile";
import { refreshPublic } from "@/lib/publicData";

export const dynamic = "force-dynamic";

// Aktyvūs VIP, kurių kanalai priklauso prisijungusiam vartotojui (ownerId)
async function myVips(userId: string) {
  const channels = await prisma.channel.findMany({ where: { ownerId: userId }, select: { platform: true, login: true } });
  if (channels.length === 0) return [];
  const now = new Date();
  return prisma.vipSponsor.findMany({
    where: {
      startsAt: { lte: now }, endsAt: { gt: now },
      OR: channels.map((c) => ({ platform: c.platform, login: { equals: c.login, mode: "insensitive" as const } })),
    },
    select: { id: true, platform: true, displayName: true, avatarUrl: true, endsAt: true, about: true, schedule: true, discordUrl: true, instagramUrl: true, tiktokUrl: true, websiteUrl: true },
  });
}

// GET -> mano aktyvūs VIP kanalai su kortelės laukais
export async function GET() {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ items: [] });
  return NextResponse.json({ items: await myVips(user.id) });
}

// PATCH { id, profile } -> rėmėjas pats redaguoja savo kanalo vizitinę kortelę
export async function PATCH(req: Request) {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "Reikia prisijungti" }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { id?: string; profile?: Record<string, unknown> } | null;
  if (!b?.id || !b.profile || typeof b.profile !== "object") return NextResponse.json({ error: "Neteisingi duomenys" }, { status: 400 });
  const mine = await myVips(user.id);
  if (!mine.some((v) => v.id === b.id)) return NextResponse.json({ error: "Šio VIP kanalo redaguoti negalite" }, { status: 403 });
  const parsed = parseVipProfile(b.profile);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  await prisma.vipSponsor.update({ where: { id: b.id }, data: parsed.data });
  refreshPublic(true);
  return NextResponse.json({ ok: true });
}
