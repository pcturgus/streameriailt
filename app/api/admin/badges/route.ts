import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { BADGES, BADGE_ORDER } from "@/lib/badges";
import { creatorKey } from "@/lib/badgeLookup";

export const dynamic = "force-dynamic";

const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });

async function creatorOf(channelId: string | null) {
  if (!channelId) return null;
  const ch = await prisma.channel.findUnique({ where: { id: channelId }, select: { id: true, login: true, displayName: true, mergeKey: true, platform: true } });
  return ch ? { key: creatorKey(ch), label: `${ch.displayName} (${ch.platform})` } : null;
}

// GET /api/admin/badges?channelId=...  -> kūrėjo ženkliukai (ir nuimti) + ką galima skirti
export async function GET(req: Request) {
  if (!(await requireAdmin())) return forbidden();
  const cr = await creatorOf(new URL(req.url).searchParams.get("channelId"));
  if (!cr) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });
  const now = Date.now();
  const rows = await prisma.badge.findMany({ where: { creator: cr.key }, orderBy: { grantedAt: "desc" } });
  return NextResponse.json({
    creator: cr.key,
    badges: rows.map((b) => ({
      id: b.id, code: b.code, name: BADGES[b.code]?.name ?? b.code, period: b.period, manual: b.manual,
      grantedAt: b.grantedAt, expiresAt: b.expiresAt, revoked: !!b.revokedAt,
      active: !b.revokedAt && (!b.expiresAt || b.expiresAt.getTime() > now),
    })),
    options: BADGE_ORDER.map((code) => ({ code, name: BADGES[code].name })),
  });
}

// POST { channelId, code, days? }  -> skiria ženkliuką (days neįrašius galioja 31 dieną)
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();
  const body = (await req.json().catch(() => null)) as { channelId?: string; code?: string; days?: number } | null;
  const cr = await creatorOf(body?.channelId ?? null);
  if (!cr) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });
  if (!body?.code || !(body.code in BADGES)) return NextResponse.json({ error: "Nežinomas ženkliukas" }, { status: 400 });
  const days = Number(body.days);
  const valid = Number.isFinite(days) && days > 0 ? Math.min(days, 366) : 31;
  const expiresAt = new Date(Date.now() + valid * 86_400_000);
  await prisma.badge.upsert({
    where: { creator_code_period: { creator: cr.key, code: body.code, period: "" } },
    create: { creator: cr.key, code: body.code, period: "", manual: true, expiresAt },
    update: { manual: true, revokedAt: null, grantedAt: new Date(), expiresAt },
  });
  await logAdmin(admin, "Paskirtas ženkliukas", `${BADGES[body.code].name} · ${cr.label}`);
  return NextResponse.json({ ok: true });
}

// DELETE { id }  -> nuima ženkliuką (automatika jo neatkurs)
export async function DELETE(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();
  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  const b = body?.id ? await prisma.badge.findUnique({ where: { id: body.id } }) : null;
  if (!b) return NextResponse.json({ error: "Ženkliukas nerastas" }, { status: 404 });
  await prisma.badge.update({ where: { id: b.id }, data: { revokedAt: new Date() } });
  await logAdmin(admin, "Nuimtas ženkliukas", `${BADGES[b.code]?.name ?? b.code} · ${b.creator}`);
  return NextResponse.json({ ok: true });
}
