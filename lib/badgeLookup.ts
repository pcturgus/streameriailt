import { prisma } from "@/lib/db";
import { identity } from "@/lib/identity";
import { pickBadges } from "@/lib/badges";

// Kūrėjo raktas: tas pats vardas skirtingose platformose duoda tą patį raktą
export const creatorKey = (ch: { login: string; displayName: string; id?: string }) => identity(ch.login || ch.displayName) || ch.id || "";

// Aktyvūs ženkliukai (nenuimti ir nepasibaigę) pagal kūrėjo raktą. Klaida neturi sugadinti puslapio.
export async function activeBadgeCodes(creators: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const keys = [...new Set(creators.filter(Boolean))];
  if (!keys.length) return out;
  try {
    const now = new Date();
    const rows = await prisma.badge.findMany({
      where: { creator: { in: keys }, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      select: { creator: true, code: true },
    });
    const by = new Map<string, string[]>();
    for (const r of rows) by.set(r.creator, [...(by.get(r.creator) ?? []), r.code]);
    for (const [k, codes] of by) out.set(k, pickBadges(codes, 3));
  } catch {
    /* lentelė dar nesukurta arba laikina klaida */
  }
  return out;
}

// Visi aktyvūs kodai (be apribojimo), kanalo puslapiui
export async function allBadgeCodes(creator: string): Promise<string[]> {
  if (!creator) return [];
  try {
    const rows = await prisma.badge.findMany({
      where: { creator, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      select: { code: true },
    });
    return [...new Set(rows.map((r) => r.code))];
  } catch {
    return [];
  }
}
