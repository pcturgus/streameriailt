import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { BADGES } from "@/lib/badges";
import { VIP_KINDS, VIP_KIND_KEYS } from "@/lib/vip";
import { creatorId } from "@/lib/identity";
import { streamerPath } from "@/lib/streamerUrl";
import { getBoard, getLive } from "@/lib/publicData";

// Įvykių juostelė pagrindiniame puslapyje: kas prisijungė, kas pradėjo transliuoti, kas gavo ženkliuką, kas pakilo reitinge.
// Kaip ir kiti vieši duomenys – laikoma keše (žyma „public“), todėl lankytojai Neon bazės nežadina.
export type SiteEvent = {
  id: string;
  kind: "join" | "live" | "badge" | "rank" | "top" | "newrank";
  name: string;
  avatar: string | null;
  href: string;
  text: string; // tekstas po vardo
  at: string | null; // ISO laikas (reitingo įvykiams – null)
  badge?: string; // ženkliuko kodas iš lib/badges.ts – rodomas tikras ženkliukas
  game?: string; // žaidimas (tik „live“ įvykiams) – juostelė rodo jo viršelį
  note?: string; // papildomas paaiškinimas po ženkliuku (dovanotas VIP: „dovana už aktyvumą“)
};

const HOUR = 3600_000;

// Dovanotos VIP vietos ženkliukui: tai, ką adminas pasirinko („Savaitės pasirinkimas · dovana už aktyvumą“)
function giftNote(code: string): string | undefined {
  const k = VIP_KIND_KEYS.map((x) => VIP_KINDS[x]).find((x) => x.gift && x.badge === code);
  return k?.footer.split(" · ")[1];
}

const getTimed = unstable_cache(
  async () => {
    const now = Date.now();
    const [joins, badges, channels] = await Promise.all([
      prisma.channel.findMany({
        where: { status: "APPROVED", activatedAt: { gte: new Date(now - 72 * HOUR) } },
        orderBy: { activatedAt: "desc" },
        take: 8,
        select: { id: true, displayName: true, avatarUrl: true, activatedAt: true },
      }),
      prisma.badge.findMany({
        where: { revokedAt: null, grantedAt: { gte: new Date(now - 7 * 24 * HOUR) } },
        orderBy: { grantedAt: "desc" },
        take: 12,
        select: { id: true, creator: true, code: true, grantedAt: true },
      }),
      prisma.channel.findMany({
        where: { status: "APPROVED" },
        select: { id: true, login: true, displayName: true, mergeKey: true, avatarUrl: true, followers: true },
      }),
    ]);
    // ženkliuko kūrėjas -> jo kanalas (jei keli, imamas turintis daugiausia sekėjų)
    const byCreator = new Map<string, (typeof channels)[number]>();
    for (const c of channels) {
      const k = creatorId(c);
      const cur = byCreator.get(k);
      if (!cur || c.followers > cur.followers) byCreator.set(k, c);
    }
    const out: SiteEvent[] = [];
    for (const j of joins) {
      out.push({ id: `j-${j.id}`, kind: "join", name: j.displayName, avatar: j.avatarUrl, href: `/k/${j.id}`, text: "prisijungė prie Streameriai.Lt", at: j.activatedAt.toISOString() });
    }
    for (const b of badges) {
      const c = byCreator.get(b.creator);
      const def = BADGES[b.code];
      if (!c || !def) continue;
      out.push({ id: `b-${b.id}`, kind: "badge", name: c.displayName, avatar: c.avatarUrl, href: `/k/${c.id}`, text: "gavo ženkliuką", badge: b.code, note: giftNote(b.code), at: b.grantedAt.toISOString() });
    }
    return out;
  },
  ["site-events-v2"],
  { tags: ["public"], revalidate: 1800 }
);

export async function getEvents(): Promise<SiteEvent[]> {
  const now = Date.now();
  const [timed, live, board] = await Promise.all([getTimed().catch(() => [] as SiteEvent[]), getLive().catch(() => []), getBoard("30d").catch(() => [])]);

  // kas neseniai (per 3 val.) pradėjo transliuoti
  const seen = new Set<string>();
  const starts: SiteEvent[] = [];
  for (const s of live) {
    if (!s.startedAt) continue;
    const t = new Date(s.startedAt).getTime();
    if (now - t > 3 * HOUR) continue;
    const k = creatorId(s.channel);
    if (seen.has(k)) continue;
    seen.add(k);
    starts.push({ id: `l-${s.id}`, kind: "live", name: s.channel.displayName, avatar: s.channel.avatarUrl, href: streamerPath(s.channel), text: "pradėjo transliuoti", game: s.game || undefined, at: new Date(t).toISOString() });
  }
  const list = [...timed, ...starts].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "")).slice(0, 14);

  // reitingo naujienos: lyderis, didžiausi šuoliai, naujokai
  const rank: SiteEvent[] = [];
  const top = board[0];
  if (top) rank.push({ id: `t-${top.channelId}`, kind: "top", name: top.channel.displayName, avatar: top.channel.avatarUrl, href: `/k/${top.channel.id}`, text: "pirmauja mėnesio reitinge", at: null });
  const jumps = board
    .filter((r) => r.prevRank && r.prevRank - r.rank >= 3 && r.rank <= 50)
    .sort((a, b) => (b.prevRank! - b.rank) - (a.prevRank! - a.rank))
    .slice(0, 3);
  for (const r of jumps) rank.push({ id: `r-${r.channelId}`, kind: "rank", name: r.channel.displayName, avatar: r.channel.avatarUrl, href: `/k/${r.channel.id}`, text: `pakilo į ${r.rank} vietą reitinge (+${r.prevRank! - r.rank})`, at: null });
  const fresh = board.filter((r) => r.isNew && r.rank <= 50).slice(0, 2);
  for (const r of fresh) rank.push({ id: `n-${r.channelId}`, kind: "newrank", name: r.channel.displayName, avatar: r.channel.avatarUrl, href: `/k/${r.channel.id}`, text: `pirmą kartą pateko į reitingą – ${r.rank} vieta`, at: null });

  // įterpiame reitingo įvykius tarp laiko įvykių, kad juostelė būtų įvairi
  const out = [...list];
  rank.forEach((e, i) => out.splice(Math.min(out.length, 1 + i * 3), 0, e));
  return out.slice(0, 18);
}
