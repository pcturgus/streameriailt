import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { pushNotifications, type NotifyRow } from "@/lib/notify";

export const dynamic = "force-dynamic";

// POST { audience: "channel" | "all" | "live", channelId?, title, link? } -> pranešimas kūrėjų meniu
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { audience?: string; channelId?: string; title?: string; link?: string } | null;
  const title = b?.title?.trim().slice(0, 140);
  if (!title) return NextResponse.json({ error: "Įrašykite antraštę" }, { status: 400 });
  const link = b?.link?.trim();
  if (link && !/^\/[^/\\]/.test(link) && link !== "/" && !/^https:\/\//.test(link)) return NextResponse.json({ error: "Nuoroda turi prasidėti / arba https://" }, { status: 400 });

  let owners: { ownerId: string | null }[] = [];
  let label = "";
  if (b?.audience === "channel") {
    const ch = b.channelId ? await prisma.channel.findUnique({ where: { id: b.channelId }, select: { ownerId: true, displayName: true } }) : null;
    if (!ch) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });
    if (!ch.ownerId) return NextResponse.json({ error: "Šio kanalo savininkas dar neprisijungęs – pranešimo gauti negali" }, { status: 400 });
    owners = [{ ownerId: ch.ownerId }];
    label = ch.displayName;
  } else if (b?.audience === "live") {
    owners = await prisma.channel.findMany({ where: { status: "APPROVED", ownerId: { not: null }, live: { is: { isLive: true } } }, select: { ownerId: true } });
    label = "gyvai transliuojantiems";
  } else if (b?.audience === "all") {
    owners = await prisma.channel.findMany({ where: { status: "APPROVED", ownerId: { not: null } }, select: { ownerId: true } });
    label = "visiems kūrėjams";
  } else return NextResponse.json({ error: "Nežinoma auditorija" }, { status: 400 });

  const ids = [...new Set(owners.map((o) => o.ownerId as string))];
  const stamp = Date.now();
  const rows: NotifyRow[] = ids.map((userId) => ({ userId, type: "warn" as const, title, link: link || undefined, key: `admin:${stamp}` }));
  const sent = await pushNotifications(prisma as never, rows);
  await logAdmin(admin, "Išsiųstas pranešimas", `${label} · ${sent} gavėjų · ${title}`);
  return NextResponse.json({ ok: true, sent });
}
