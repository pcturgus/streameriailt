import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";

export const dynamic = "force-dynamic";

// PATCH /api/admin/clips/:id { hidden?: boolean, posted?: boolean } -> paslepia / rodo klipą arba pažymi, kad jau įkeltas į socialinius tinklus
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { hidden?: boolean; posted?: boolean } | null;
  const hasH = typeof body?.hidden === "boolean";
  const hasP = typeof body?.posted === "boolean";
  if (!hasH && !hasP) return NextResponse.json({ error: "Neteisingi duomenys" }, { status: 400 });
  try {
    const clip = await prisma.clip.update({
      where: { id },
      data: { ...(hasH ? { hidden: body!.hidden } : {}), ...(hasP ? { postedAt: body!.posted ? new Date() : null } : {}) },
      select: { title: true },
    });
    if (hasH) await logAdmin(admin, body!.hidden ? "Paslėptas klipas" : "Klipas vėl rodomas", clip.title);
    if (hasP) await logAdmin(admin, body!.posted ? "Klipas pažymėtas kaip paskelbtas" : "Klipo žyma „paskelbtas“ nuimta", clip.title);
  } catch {
    return NextResponse.json({ error: "Klipas nerastas" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
