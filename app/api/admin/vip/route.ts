import { NextResponse } from "next/server";
import { Platform } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { detectPlatform } from "@/lib/adminops";
import { resolveChannel } from "@/lib/resolve";
import { isVipKind, vipKind } from "@/lib/vip";

export const dynamic = "force-dynamic";

// GET /api/admin/vip -> visi rėmėjai su būsena (aktyvus / suplanuotas / pasibaigęs)
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const now = Date.now();
  const rows = await prisma.vipSponsor.findMany({ orderBy: { startsAt: "desc" }, take: 100 });
  return NextResponse.json({
    items: rows.map((r) => ({
      ...r,
      state: r.endsAt.getTime() <= now ? "expired" : r.startsAt.getTime() > now ? "scheduled" : "active",
    })),
  });
}

// POST /api/admin/vip { input, platform?, days, startsAt?, title?, game?, kind? }
// input: viena ar kelios nuorodos (kiekviena naujoje eilutėje, per tarpą ar kablelį), pvz. to paties kūrėjo Kick ir Twitch.
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { input?: string; platform?: string; days?: number; startsAt?: string; title?: string; game?: string; kind?: string } | null;
  const tokens = [...new Set((b?.input ?? "").split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean))].slice(0, 6);
  const days = Math.round(Number(b?.days));
  if (!tokens.length) return NextResponse.json({ error: "Įveskite kanalo nuorodą ar vardą" }, { status: 400 });
  if (!Number.isFinite(days) || days < 1 || days > 365) return NextResponse.json({ error: "Trukmė turi būti nuo 1 iki 365 dienų" }, { status: 400 });

  const kind = isVipKind(b?.kind) ? b!.kind : "PAID";
  const startsAt = b?.startsAt && !Number.isNaN(Date.parse(b.startsAt)) ? new Date(b.startsAt) : new Date();
  const endsAt = new Date(startsAt.getTime() + days * 86_400_000);
  const fallback = b?.platform && b.platform in Platform ? (b.platform as Platform) : null;

  const created: string[] = [];
  const failed: { input: string; error: string }[] = [];
  for (const input of tokens) {
    const platform = detectPlatform(input) ?? (tokens.length === 1 ? fallback : null);
    if (!platform) { failed.push({ input, error: "Nepavyko nustatyti platformos – įklijuokite pilną nuorodą" }); continue; }
    let ch;
    try { ch = await resolveChannel(platform, input); } catch { failed.push({ input, error: "Nepavyko pasiekti platformos" }); continue; }
    if (!ch) { failed.push({ input, error: "Kanalas nerastas" }); continue; }
    const dup = await prisma.vipSponsor.findFirst({
      where: { platform: ch.platform, login: { equals: ch.login, mode: "insensitive" }, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
      select: { id: true },
    });
    if (dup) { failed.push({ input, error: `${ch.displayName} (${ch.platform}) jau turi VIP vietą tuo laikotarpiu` }); continue; }
    let avatarUrl = ch.avatarUrl;
    if (!avatarUrl) {
      const known = await prisma.channel.findFirst({ where: { platform: ch.platform, login: { equals: ch.login, mode: "insensitive" }, avatarUrl: { not: null } }, select: { avatarUrl: true } }).catch(() => null);
      avatarUrl = known?.avatarUrl ?? null;
    }
    await prisma.vipSponsor.create({
      data: {
        platform: ch.platform, login: ch.login, displayName: ch.displayName, avatarUrl, url: ch.url,
        title: b?.title?.trim().slice(0, 140) || null, game: b?.game?.trim().slice(0, 80) || null, kind, startsAt, endsAt,
      },
    });
    created.push(`${ch.displayName} (${ch.platform})`);
  }
  if (!created.length) return NextResponse.json({ error: failed.map((f) => f.error).join("; ") || "Nepavyko pridėti", failed }, { status: failed.some((f) => f.error.includes("pasiekti")) ? 502 : 400 });
  await logAdmin(admin, "Pridėta VIP vieta", `${created.join(" + ")}, ${vipKind(kind).label}, ${days} d.`);
  return NextResponse.json({ ok: true, created, failed });
}
