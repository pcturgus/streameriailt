import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/admin/vip/:id { action: "extend", days } | { action: "end" } | { title?, game? }
export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as { action?: string; days?: number; title?: string; game?: string; profile?: Record<string, unknown> } | null;
  const v = await prisma.vipSponsor.findUnique({ where: { id } });
  if (!v) return NextResponse.json({ error: "Rėmėjas nerastas" }, { status: 404 });

  if (b?.action === "end") {
    await prisma.vipSponsor.update({ where: { id }, data: { endsAt: new Date() } });
    await logAdmin(admin, "VIP rėmėjas užbaigtas", v.displayName);
  } else if (b?.action === "extend") {
    const days = Math.round(Number(b.days));
    if (!Number.isFinite(days) || days < 1 || days > 365) return NextResponse.json({ error: "Trukmė nuo 1 iki 365 d." }, { status: 400 });
    const base = Math.max(v.endsAt.getTime(), Date.now());
    await prisma.vipSponsor.update({ where: { id }, data: { endsAt: new Date(base + days * 86_400_000) } });
    await logAdmin(admin, "VIP rėmėjas pratęstas", `${v.displayName} +${days} d.`);
  } else if (b?.profile && typeof b.profile === "object") {
    const p = b.profile;
    const text = (k: string, max: number) => (typeof p[k] === "string" ? (p[k] as string).replace(/\r\n/g, "\n").trim().slice(0, max) || null : null);
    const url = (k: string): string | null | "bad" => {
      const raw = typeof p[k] === "string" ? (p[k] as string).trim() : "";
      if (!raw) return null;
      try {
        const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
        return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 300) : "bad";
      } catch { return "bad"; }
    };
    const urls = { discordUrl: url("discordUrl"), instagramUrl: url("instagramUrl"), tiktokUrl: url("tiktokUrl"), websiteUrl: url("websiteUrl") };
    if (Object.values(urls).includes("bad")) return NextResponse.json({ error: "Neteisinga nuoroda (turi prasidėti https://)" }, { status: 400 });
    await prisma.vipSponsor.update({
      where: { id },
      data: { about: text("about", 600), schedule: text("schedule", 200), ...(urls as Record<string, string | null>) },
    });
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
