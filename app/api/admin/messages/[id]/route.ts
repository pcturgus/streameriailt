import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAdmin } from "@/lib/adminlog";

export const dynamic = "force-dynamic";

// PATCH { reply } -> atsakymas pokalbyje;  { resolved: boolean } -> išspręsta / atidaryti iš naujo;  { read: boolean }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { read?: boolean; reply?: string; resolved?: boolean } | null;

  if (typeof body?.reply === "string") {
    const reply = body.reply.replace(/\r\n/g, "\n").trim();
    if (!reply) return NextResponse.json({ error: "Atsakymas tuščias" }, { status: 400 });
    if (reply.length > 2000) return NextResponse.json({ error: "Atsakymas per ilgas (daugiausia 2000 simbolių)" }, { status: 400 });
    const m = await prisma.contactMessage.findUnique({ where: { id }, select: { reply: true, user: { select: { displayName: true } } } });
    if (!m) return NextResponse.json({ error: "Žinutė nerasta" }, { status: 404 });
    const now = new Date();
    // pirmas atsakymas saugomas pačioje žinutėje, tolesni kaip pokalbio įrašai
    const common = { readAt: now, lastAdminAt: now, resolvedAt: null };
    if (!m.reply) {
      await prisma.contactMessage.update({ where: { id }, data: { ...common, reply, repliedAt: now } });
    } else {
      await prisma.$transaction([
        prisma.contactEntry.create({ data: { messageId: id, fromAdmin: true, body: reply } }),
        prisma.contactMessage.update({ where: { id }, data: common }),
      ]);
    }
    await logAdmin(admin, "Atsakyta į žinutę", m.user.displayName);
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.resolved === "boolean") {
    try {
      const m = await prisma.contactMessage.update({
        where: { id },
        data: { resolvedAt: body.resolved ? new Date() : null, ...(body.resolved ? { readAt: new Date() } : {}) },
        select: { user: { select: { displayName: true } } },
      });
      await logAdmin(admin, body.resolved ? "Pokalbis išspręstas" : "Pokalbis atidarytas iš naujo", m.user.displayName);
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
