import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// POST -> pažymi, kad vartotojas pamatė visus savo atsakymus
export async function POST() {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "Reikia prisijungti" }, { status: 401 });
  await prisma.contactMessage.updateMany({ where: { userId: user.id, reply: { not: null }, replySeenAt: null }, data: { replySeenAt: new Date() } });
  return NextResponse.json({ ok: true });
}
