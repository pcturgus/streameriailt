import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Prisijungusio vartotojo pranešimai (naujausi 30) ir neperskaitytų skaičius
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ items: [], unread: 0 });
    const [rows, unread] = await Promise.all([
      prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, type: true, title: true, link: true, createdAt: true, readAt: true } }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);
    return NextResponse.json({ items: rows.map((r) => ({ id: r.id, type: r.type, title: r.title, link: r.link, createdAt: r.createdAt.toISOString(), read: !!r.readAt })), unread });
  } catch {
    return NextResponse.json({ items: [], unread: 0 });
  }
}

// Pažymi visus kaip perskaitytus (iškviečiama uždarius meniu)
export async function POST() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ ok: false }, { status: 401 });
    await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
