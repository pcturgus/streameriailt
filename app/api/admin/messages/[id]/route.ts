import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";

export const dynamic = "force-dynamic";

// PATCH { read: boolean } -> perskaityta / neperskaityta;  PATCH { reply: string } -> atsakymas vartotojui
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { read?: boolean; reply?: string } | null;

  if (typeof body?.reply === "string") {
    const reply = body.reply.replace(/\r\n/g, "\n").trim();
    if (!reply) return NextResponse.json({ error: "Atsakymas tuščias" }, { status: 400 });
    if (reply.length > 2000) return NextResponse.json({ error: "Atsakymas per ilgas (daugiausia 2000 simbolių)" }, { status: 400 });
    try {
      const m = await prisma.contactMessage.update({
        where: { id },
        data: { reply, repliedAt: new Date(), replySeenAt: null, readAt: new Date() },
        select: { user: { select: { displayName: true } } },
      });
      await logAdmin(admin, "Atsakyta į žinutę", m.user.displayName);
    } catch {
      return NextResponse.json({ error: "Žinutė nerasta" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.read !== "boolean") return NextResponse.json({ error: "Neteisingi duomenys" }, { status: 400 });
  try {
    await prisma.contactMessage.update({ where: { id }, data: { readAt: body.read ? new Date() : null } });
  } catch {
    return NextResponse.json({ error: "Žinutė nerasta" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

// DELETE -> ištrina žinutę
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  try {
    await prisma.contactMessage.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: "Žinutė nerasta" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
