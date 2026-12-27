import type { PrismaClient } from "@prisma/client";
import { identity } from "./identity";
import { BADGES } from "./badges";

export type NotifyRow = { userId: string; type: "badge" | "rank" | "clip" | "warn"; title: string; link?: string; key: string };

// Tas pats įvykis tam pačiam vartotojui sukuriamas tik kartą (unikalus userId + key)
export async function pushNotifications(prisma: PrismaClient, rows: NotifyRow[]): Promise<number> {
  if (!rows.length) return 0;
  try {
    const r = await prisma.notification.createMany({ data: rows, skipDuplicates: true });
    return r.count;
  } catch (e) {
    console.error("Pranešimų kūrimo klaida (nekenkia pagrindiniam darbui):", e);
    return 0;
  }
}

// Kūrėjo raktas -> kanalų savininkai (tik tie, kas prisijungė savo paskyra)
export async function ownersByCreator(prisma: PrismaClient): Promise<Map<string, { userId: string; channelId: string }[]>> {
  const chs = await prisma.channel.findMany({
    where: { ownerId: { not: null }, status: "APPROVED" },
    select: { id: true, login: true, displayName: true, ownerId: true },
  });
  const m = new Map<string, { userId: string; channelId: string }[]>();
  for (const c of chs) {
    const k = identity(c.login || c.displayName) || c.id;
    m.set(k, [...(m.get(k) ?? []), { userId: c.ownerId as string, channelId: c.id }]);
  }
  return m;
}

// Per šį paleidimą gauti ženkliukai -> pranešimai jų savininkams
export async function notifyNewBadges(prisma: PrismaClient, since: Date): Promise<number> {
  try {
    const fresh = await prisma.badge.findMany({ where: { grantedAt: { gte: since }, revokedAt: null }, select: { creator: true, code: true, period: true } });
    if (!fresh.length) return 0;
    const owners = await ownersByCreator(prisma);
    const rows: NotifyRow[] = [];
    for (const b of fresh) {
      const def = BADGES[b.code];
      if (!def) continue;
      for (const o of owners.get(b.creator) ?? []) {
        rows.push({ userId: o.userId, type: "badge", title: `Gavai ženkliuką „${def.name}“`, link: `/k/${o.channelId}`, key: `badge:${b.code}:${b.period}` });
      }
    }
    return pushNotifications(prisma, rows);
  } catch (e) {
    console.error("Ženkliukų pranešimų klaida:", e);
    return 0;
  }
}
