import { prisma } from "@/lib/db";
import { identity } from "@/lib/identity";
import { pickInfos, type BadgeInfo } from "@/lib/badges";

// Kūrėjo raktas: tas pats vardas skirtingose platformose duoda tą patį raktą
export const creatorKey = (ch: { login: string; displayName: string; id?: string }) => identity(ch.login || ch.displayName) || ch.id || "";

const activeWhere = () => ({ revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] });
const toInfo = (r: { code: string; period: string; expiresAt: Date | null }): BadgeInfo => ({
  code: r.code,
  period: r.period || undefined,
  expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
});

// Aktyvūs ženkliukai (nenuimti ir nepasibaigę) pagal kūrėjo raktą. Klaida neturi sugadinti puslapio.
export async function activeBadges(creators: string[], max = 3): Promise<Map<string, BadgeInfo[]>> {
  const out = new Map<string, BadgeInfo[]>();
  const keys = [...new Set(creators.filter(Boolean))];
  if (!keys.length) return out;
  try {
    const rows = await prisma.badge.findMany({
      where: { creator: { in: keys }, ...activeWhere() },
      select: { creator: true, code: true, period: true, expiresAt: true },
    });
    const by = new Map<string, BadgeInfo[]>();
    for (const r of rows) by.set(r.creator, [...(by.get(r.creator) ?? []), toInfo(r)]);
    for (const [k, infos] of by) out.set(k, pickInfos(infos, max));
  } catch {
    /* lentelė dar nesukurta arba laikina klaida */
  }
  return out;
}

// Visi aktyvūs ženkliukai (be apribojimo), kanalo puslapiui
export async function allBadges(creator: string): Promise<BadgeInfo[]> {
  if (!creator) return [];
  try {
    const rows = await prisma.badge.findMany({ where: { creator, ...activeWhere() }, select: { code: true, period: true, expiresAt: true } });
    return rows.map(toInfo);
  } catch {
    return [];
  }
}
