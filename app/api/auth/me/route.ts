import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await currentUser();
    // kiek administratoriaus atsakymų vartotojas dar nematė (klaida neturi sugadinti prisijungimo)
    const unseenReplies = user
      ? await prisma.contactMessage.count({ where: { userId: user.id, reply: { not: null }, replySeenAt: null } }).catch(() => 0)
      : 0;
    return NextResponse.json({ user, unseenReplies });
  } catch {
    return NextResponse.json({ user: null });
  }
}
