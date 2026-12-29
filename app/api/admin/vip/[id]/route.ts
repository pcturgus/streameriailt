import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { parseVipProfile } from "@/lib/vipProfile";
import { isVipKind, vipKind } from "@/lib/vip";
import { identity } from "@/lib/identity";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/admin/vip/:id { action: "extend", days } | { action: "end" } | { title?, game? }
export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as { action?: string; days?: number; title?: string; game?: string; profile?: Record<string, unknown>; settings?: { kind?: string; title?: string; game?: string; startsAt?: string; endsAt?: string } } | null;
  const v = await prisma.vipSponsor.findUnique({ where: { id } });
  if (!v) return NextResponse.json({ error: "Rėmėjas nerastas" }, { status: 404 });

  // To paties kūrėjo kitos platformos su ta pačia vieta (pridėtos kartu): extend / end / settings taikomi visoms
  const who = identity(v.login || v.displayName);
  const sibs = (await prisma.vipSponsor.findMany({ where: { startsAt: v.startsAt, endsAt: v.endsAt }, select: { id: true, login: true, displayName: true } }))
    .filter((x) => identity(x.login || x.displayName) === who)
    .map((x) => x.id);
  if (!sibs.includes(id)) sibs.push(id);

  if (b?.action === "end") {
    await prisma.vipSponsor.updateMany({ where: { id: { in: sibs } }, data: { endsAt: new Date() } });
    await logAdmin(admin, "VIP rėmėjas užbaigtas", v.displayName);
  } else if (b?.action === "extend") {
    const days = Math.round(Number(b.days));
    if (!Number.isFinite(days) || days < 1 || days > 365) return NextResponse.json({ error: "Trukmė nuo 1 iki 365 d." }, { status: 400 });
    const base = Math.max(v.endsAt.getTime(), Date.now());
    await prisma.vipSponsor.updateMany({ where: { id: { in: sibs } }, data: { endsAt: new Date(base + days * 86_400_000) } });
    await logAdmin(admin, "VIP rėmėjas pratęstas", `${v.displayName} +${days} d.`);
  } else if (b?.settings && typeof b.settings === "object") {
    const st = b.settings;
    const data: { kind?: string; title?: string | null; game?: string | null; startsAt?: Date; endsAt?: Date } = {};
    if (st.kind !== undefined) {
      if (!isVipKind(st.kind)) return NextResponse.json({ error: "Neteisingas tipas" }, { status: 400 });
      data.kind = st.kind;
    }
    if (typeof st.title === "string") data.title = st.title.trim().slice(0, 140) || null;
    if (typeof st.game === "string") data.game = st.game.trim().slice(0, 80) || null;
    if (st.startsAt) { const d = new Date(st.startsAt); if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Neteisinga pradžios data" }, { status: 400 }); data.startsAt = d; }
    if (st.endsAt) { const d = new Date(st.endsAt); if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Neteisinga pabaigos data" }, { status: 400 }); data.endsAt = d; }
    const from = data.startsAt ?? v.startsAt, to = data.endsAt ?? v.endsAt;
    if (to.getTime() <= from.getTime()) return NextResponse.json({ error: "Pabaiga turi būti po pradžios" }, { status: 400 });
    await prisma.vipSponsor.updateMany({ where: { id: { in: sibs } }, data });
    await logAdmin(admin, "VIP nustatymai pakeisti", `${v.displayName}${data.kind ? ` · ${vipKind(data.kind).label}` : ""}`);
  } else if (b?.profile && typeof b.profile === "object") {
    const parsed = parseVipProfile(b.profile);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await prisma.vipSponsor.update({ where: { id }, data: parsed.data });
    await logAdmin(admin, "VIP kortelė atnaujinta", v.displayName);
  } else if (typeof b?.title === "string" || typeof b?.game === "string") {
    await prisma.vipSponsor.update({
      where: { id },
      data: { ...(typeof b.title === "string" ? { title: b.title.trim().slice(0, 140) || null } : {}), ...(typeof b.game === "string" ? { game: b.game.trim().slice(0, 80) || null } : {}) },
    });
    await logAdmin(admin, "VIP rėmėjo tekstas pakeistas", v.displayName);
  } else {
    return NextResponse.json({ error: "Nežinomas veiksmas" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const v = await prisma.vipSponsor.findUnique({ where: { id }, select: { displayName: true } });
  if (!v) return NextResponse.json({ error: "Rėmėjas nerastas" }, { status: 404 });
  await prisma.vipSponsor.delete({ where: { id } });
  await logAdmin(admin, "VIP rėmėjas ištrintas", v.displayName);
  return NextResponse.json({ ok: true });
}
