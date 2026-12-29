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

// POST /api/admin/vip { input, platform?, days, startsAt?, title?, game? }
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { input?: string; platform?: string; days?: number; startsAt?: string; title?: string; game?: string; kind?: string } | null;
  const input = b?.input?.trim() ?? "";
  const days = Math.round(Number(b?.days));
  if (!input) return NextResponse.json({ error: "Įveskite kanalo nuorodą ar vardą" }, { status: 400 });
  if (!Number.isFinite(days) || days < 1 || days > 365) return NextResponse.json({ error: "Trukmė turi būti nuo 1 iki 365 dienų" }, { status: 400 });

  const platform = detectPlatform(input) ?? (b?.platform && b.platform in Platform ? (b.platform as Platform) : null);
  if (!platform) return NextResponse.json({ error: "Nepavyko nustatyti platformos – pasirinkite ją sąraše" }, { status: 400 });

  let ch;
  try { ch = await resolveChannel(platform, input); } catch { return NextResponse.json({ error: "Nepavyko pasiekti platformos" }, { status: 502 }); }
  if (!ch) return NextResponse.json({ error: "Kanalas nerastas" }, { status: 404 });

  const kind = isVipKind(b?.kind) ? b!.kind : "PAID";
  const startsAt = b?.startsAt && !Number.isNaN(Date.parse(b.startsAt)) ? new Date(b.startsAt) : new Date();
  const endsAt = new Date(startsAt.getTime() + days * 86_400_000);
  const row = await prisma.vipSponsor.create({
    data: {
      platform: ch.platform, login: ch.login, displayName: ch.displayName, avatarUrl: ch.avatarUrl, url: ch.url,
      title: b?.title?.trim().slice(0, 140) || null, game: b?.game?.trim().slice(0, 80) || null, kind, startsAt, endsAt,
    },
  });
  await logAdmin(admin, "Pridėta VIP vieta", `${ch.displayName} (${ch.platform}), ${vipKind(kind).label}, ${days} d.`);
  return NextResponse.json({ ok: true, id: row.id });
}
