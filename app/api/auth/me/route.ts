import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { isUnseen } from "@/lib/contactThread";
import { allBadges, creatorKey } from "@/lib/badgeLookup";
import type { BadgeInfo } from "@/lib/badges";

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
    // paskyros meniu: vartotojo kanalas, vieta reitinge ir jo ženkliukai
    let channel: { id: string; displayName: string; platform: string; rank: number | null; total: number } | null = null;
    let badges: BadgeInfo[] = [];
    if (user) {
      try {
        const mine = await prisma.channel.findMany({ where: { ownerId: user.id, status: "APPROVED" }, select: { id: true, platform: true, login: true, displayName: true, mergeKey: true } });
        if (mine.length) {
          const [rks, total] = await Promise.all([
            prisma.ranking.findMany({ where: { period: "30d", channelId: { in: mine.map((c) => c.id) } }, select: { channelId: true, rank: true } }),
            prisma.ranking.count({ where: { period: "30d" } }),
          ]);
          const rankOf = new Map(rks.map((r) => [r.channelId, r.rank]));
          const best = [...mine].sort((a, b) => (rankOf.get(a.id) ?? 1e9) - (rankOf.get(b.id) ?? 1e9))[0];
          channel = { id: best.id, displayName: best.displayName, platform: best.platform as string, rank: rankOf.get(best.id) ?? null, total };
          badges = await allBadges(creatorKey(best));
        }
      } catch { /* meniu veiks ir be šių duomenų */ }
    }
    let unreadNotifications = 0;
    if (user) unreadNotifications = await prisma.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0);
    return NextResponse.json({ user, unseenReplies, hasVip, channel, badges, unreadNotifications });
  } catch {
    return NextResponse.json({ user: null });
  }
}
