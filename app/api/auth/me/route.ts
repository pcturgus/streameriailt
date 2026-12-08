import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { isUnseen } from "@/lib/contactThread";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await currentUser();
    // kiek administratoriaus atsakymų vartotojas dar nematė (klaida neturi sugadinti prisijungimo)
    const unseenReplies = user
      ? await prisma.contactMessage
          .findMany({ where: { userId: user.id, reply: { not: null } }, select: { lastAdminAt: true, repliedAt: true, replySeenAt: true } })
          .then((rows) => rows.filter(isUnseen).length)
          .catch(() => 0)
      : 0;
    // ar vartotojas turi aktyvų VIP kanalą (rodoma nuoroda „VIP kortelė“)
    let hasVip = false;
    if (user) {
      try {
        const chs = await prisma.channel.findMany({ where: { ownerId: user.id }, select: { platform: true, login: true } });
        if (chs.length) {
          const now = new Date();
          hasVip = (await prisma.vipSponsor.count({
            where: { startsAt: { lte: now }, endsAt: { gt: now }, OR: chs.map((c) => ({ platform: c.platform, login: { equals: c.login, mode: "insensitive" as const } })) },
          })) > 0;
        }
      } catch { /* nekenkia prisijungimui */ }
    }
    return NextResponse.json({ user, unseenReplies, hasVip });
  } catch {
    return NextResponse.json({ user: null });
  }
}
