import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

// PATCH { read: boolean } -> pažymi perskaityta / neperskaityta
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { read?: boolean } | null;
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
