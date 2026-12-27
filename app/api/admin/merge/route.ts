import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { creatorId } from "@/lib/identity";

export const dynamic = "force-dynamic";

const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });

// POST { channelIds: string[] } -> sujungia kūrėjus į vieną (pirmas sąraše – pagrindinis).
// Sujungiami VISI kanalai, kurie su pasirinktu kanalu jau buvo vienas kūrėjas (pvz. to paties vardo Kick ir Twitch).
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();
  const body = (await req.json().catch(() => null)) as { channelIds?: string[] } | null;
  const ids = [...new Set(body?.channelIds ?? [])].slice(0, 12);
  if (ids.length < 2) return NextResponse.json({ error: "Reikia bent dviejų kanalų" }, { status: 400 });

  const all = await prisma.channel.findMany({ select: { id: true, login: true, displayName: true, mergeKey: true, platform: true } });
  const byId = new Map(all.map((c) => [c.id, c]));
  const picked = ids.map((i) => byId.get(i));
  if (picked.some((c) => !c)) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });

  const targetKey = creatorId(picked[0]!);
  if (!targetKey) return NextResponse.json({ error: "Nepavyko nustatyti kūrėjo rakto" }, { status: 400 });
  let changed = 0;
  for (const c of picked.slice(1)) {
    const from = creatorId(c!);
    if (from === targetKey) continue;
    const group = all.filter((x) => creatorId(x) === from).map((x) => x.id);
    const r = await prisma.channel.updateMany({ where: { id: { in: group } }, data: { mergeKey: targetKey } });
    changed += r.count;
  }
  await logAdmin(admin, "Sujungti kūrėjai", picked.map((c) => `${c!.displayName} (${c!.platform})`).join(" + "));
  return NextResponse.json({ ok: true, changed });
}

// DELETE { channelId } -> atskiria kanalą nuo sujungimo (grįžta prie savo vardo)
export async function DELETE(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();
  const body = (await req.json().catch(() => null)) as { channelId?: string } | null;
  const ch = body?.channelId ? await prisma.channel.findUnique({ where: { id: body.channelId }, select: { displayName: true, platform: true, mergeKey: true } }) : null;
  if (!ch) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });
  await prisma.channel.update({ where: { id: body!.channelId! }, data: { mergeKey: null } });
  await logAdmin(admin, "Atskirtas kūrėjas", `${ch.displayName} (${ch.platform})`);
  return NextResponse.json({ ok: true });
}
