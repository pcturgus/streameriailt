import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";
import { clearCounts } from "@/lib/adminops";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function target(id: string, adminId: string) {
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, displayName: true, isAdmin: true } });
  if (!u) return { error: NextResponse.json({ error: "Vartotojas nerastas" }, { status: 404 }) };
  if (u.id === adminId) return { error: NextResponse.json({ error: "Savo paskyros keisti negalima" }, { status: 400 }) };
  if (u.isAdmin) return { error: NextResponse.json({ error: "Administratoriaus paskyros čia keisti negalima" }, { status: 400 }) };
  return { u };
}

// PATCH /api/admin/users/:id { action: "block" | "unblock" } – užblokuotas vartotojas nebegali prisijungti
export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { action?: string } | null;
  if (body?.action !== "block" && body?.action !== "unblock") return NextResponse.json({ error: "Nežinomas veiksmas" }, { status: 400 });
  const t = await target(id, admin.id);
  if (t.error) return t.error;
  const block = body.action === "block";
  await prisma.user.update({ where: { id }, data: { blockedAt: block ? new Date() : null } });
  await logAdmin(admin, block ? "Užblokuotas vartotojas" : "Atblokuotas vartotojas", t.u!.displayName, block);
  return NextResponse.json({ ok: true });
}

// DELETE /api/admin/users/:id?channels=1 – ištrina paskyrą (ir, jei nurodyta, jo kanalus su statistika)
export async function DELETE(req: Request, { params }: Ctx) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const t = await target(id, admin.id);
  if (t.error) return t.error;
  const withChannels = new URL(req.url).searchParams.get("channels") === "1";

  let removed = 0;
  if (withChannels) {
    removed = (await prisma.channel.deleteMany({ where: { ownerId: id } })).count;
  } else {
    // kanalai lieka kataloge, bet nebepriklauso paskyrai
    await prisma.channel.updateMany({ where: { ownerId: id }, data: { ownerId: null, verified: false } });
  }
  await prisma.user.delete({ where: { id } });
  clearCounts();
  await logAdmin(admin, withChannels ? "Ištrinta paskyra su kanalais" : "Ištrinta paskyra", `${t.u!.displayName}${withChannels ? ` (kanalų: ${removed})` : ""}`, true);
  return NextResponse.json({ ok: true });
}
