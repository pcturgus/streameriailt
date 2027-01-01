import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { PUBLIC_CHANNEL } from "@/lib/publicChannel";
import { activeBadges, allBadges, creatorKey } from "@/lib/badgeLookup";
import { creatorId, identity } from "@/lib/identity";

// Vieši duomenys laikomi Vercel keše, kad lankytojai nežadintų Neon bazės.
// Kešą atnaujina workeriai (POST /api/refresh) ir admin veiksmai; TTL – tik atsarginis variantas.
// SVARBU: iš kešo datos grįžta kaip tekstas (ISO), o ne Date.
const TAG_PUBLIC = "public";
const TAG_CHANNELS = "channels";
const TTL = 1800;
const CHANNEL_TTL = 6 * 3600;

// Po workerio: tik bendri sąrašai. Po admin ar VIP veiksmo: ir kanalų puslapiai.
export function refreshPublic(channelsToo = false) {
  revalidateTag(TAG_PUBLIC);
  if (channelsToo) revalidateTag(TAG_CHANNELS);
}

export const getLive = unstable_cache(
  async () => {
    const streams = await prisma.liveStream.findMany({
      where: { isLive: true, channel: { status: "APPROVED" } },
      include: { channel: { select: PUBLIC_CHANNEL } },
      orderBy: { viewers: "desc" },
    });
    const badges = await activeBadges(streams.map((s) => creatorKey(s.channel)));
    return streams.map((s) => ({ ...s, badges: badges.get(creatorKey(s.channel)) ?? [] }));
  },
  ["public-live-v2"],
  { tags: [TAG_PUBLIC], revalidate: TTL }
);

export const getBoard = unstable_cache(
  async (period: string) => {
    const rows = await prisma.ranking.findMany({
      where: { period, channel: { status: "APPROVED" } },
      include: { channel: { select: PUBLIC_CHANNEL } },
      orderBy: { rank: "asc" },
    });
    // Paskutinių 7 dienų žiūrovų vidurkiai (mažam grafikui)
    const now = new Date();
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));
    const ids = rows.map((r) => r.channelId);
    const stats = ids.length
      ? await prisma.channelStat.findMany({
          where: { channelId: { in: ids }, date: { gte: from } },
          select: { channelId: true, date: true, avgViewers: true },
        })
      : [];
    const spark = new Map<string, number[]>(ids.map((id): [string, number[]] => [id, Array(7).fill(0)]));
    for (const st of stats) {
      const idx = Math.round((st.date.getTime() - from.getTime()) / 86_400_000);
      if (idx >= 0 && idx < 7) spark.get(st.channelId)![idx] = st.avgViewers;
    }
    return rows.map((r) => ({ ...r, spark: spark.get(r.channelId) ?? [] }));
  },
  ["public-board-v1"],
  { tags: [TAG_PUBLIC], revalidate: TTL }
);

const CLIP_DAYS = 7;
const CLIP_MAX = 400; // kiek klipų siunčiame naršyklei (filtruojama ten)
export const getClips = unstable_cache(
  () =>
    prisma.clip.findMany({
      where: { createdAt: { gte: new Date(Date.now() - CLIP_DAYS * 86_400_000) }, hidden: false, channel: { status: "APPROVED" } },
      include: { channel: { select: PUBLIC_CHANNEL } },
      orderBy: { views: "desc" },
      take: CLIP_MAX,
    }),
  ["public-clips-v1"],
  { tags: [TAG_PUBLIC], revalidate: TTL }
);

// Ir suplanuoti rėmėjai: pradžia / pabaiga tikrinama jau po kešo
const getVipRows = unstable_cache(
  async () => {
    const rows = await prisma.vipSponsor.findMany({
      where: { endsAt: { gt: new Date() } },
      orderBy: { startsAt: "asc" },
      select: { id: true, platform: true, login: true, displayName: true, avatarUrl: true, url: true, title: true, game: true, kind: true, websiteUrl: true, discordUrl: true, instagramUrl: true, tiktokUrl: true, startsAt: true, endsAt: true, createdAt: true },
    });
    if (!rows.length) return [];
    // Kick API avataro neduoda: trūkstamą imame iš kanalų katalogo (to paties kūrėjo bet kurios platformos).
    // Katalogas taip pat duoda kūrėjo raktą (įskaitant admino sujungimus), pagal kurį jungiamos platformos.
    const chans = await prisma.channel
      .findMany({
        where: { OR: rows.map((r) => ({ login: { equals: r.login, mode: "insensitive" as const } })) },
        select: { id: true, platform: true, login: true, displayName: true, mergeKey: true, avatarUrl: true },
      })
      .catch(() => []);
    const exact = new Map(chans.map((c) => [`${c.platform}:${c.login.toLowerCase()}`, c]));
    return rows.map((r) => {
      const c = exact.get(`${r.platform}:${r.login.toLowerCase()}`);
      const other = chans.find((x) => x.login.toLowerCase() === r.login.toLowerCase() && x.avatarUrl);
      return { ...r, avatarUrl: r.avatarUrl || c?.avatarUrl || other?.avatarUrl || null, creator: c ? creatorId(c) : "" };
    });
  },
  ["public-vip-v5"],
  { tags: [TAG_PUBLIC], revalidate: TTL }
);

// To paties kūrėjo VIP vietos (kelios platformos) gauna bendrą `group`: sutampa vardas / katalogo kūrėjo raktas,
// arba vietos pridėtos kartu (tas pats tipas ir datos, sukurtos per kelias sekundes), pvz. Kick + YouTube, kur vardai skiriasi.
function groupVip<T extends { id: string; login: string; displayName: string; kind: string; startsAt: Date | string; endsAt: Date | string; createdAt: Date | string; creator?: string }>(rows: T[]): string[] {
  const parent = rows.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a: number, b: number) => { parent[find(a)] = find(b); };
  const seen = new Map<string, number>();
  rows.forEach((r, i) => {
    for (const k of [r.creator, identity(r.login), identity(r.displayName)]) {
      if (!k) continue;
      const j = seen.get(k);
      if (j === undefined) seen.set(k, i); else union(i, j);
    }
  });
  const t = (d: Date | string) => new Date(d).getTime();
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const a = rows[i], b = rows[j];
    if (a.kind === b.kind && t(a.startsAt) === t(b.startsAt) && t(a.endsAt) === t(b.endsAt) && Math.abs(t(a.createdAt) - t(b.createdAt)) < 15_000) union(i, j);
  }
  return rows.map((_, i) => rows[find(i)].id);
}
export async function getActiveVip() {
  const now = Date.now();
  const active = (await getVipRows())
    .filter((v) => v.kind !== "BOOST" && new Date(v.startsAt).getTime() <= now && new Date(v.endsAt).getTime() > now)
    .sort((a, b) => Number(a.kind !== "PAID") - Number(b.kind !== "PAID")) // mokami visada pirmi (rūšiavimas stabilus)
    .slice(0, 20);
  const groups = groupVip(active);
  return active.map(({ startsAt: _s, endsAt: _e, createdAt: _c, creator: _k, ...v }, i) => ({ ...v, group: groups[i] }));
}

// Šiuo metu pakelti (apmokėti) kanalai: raktai „PLATFORMA:vardas“, transliacijų sąraše jie rodomi pirmi su žyma „Reklama“
export async function getActiveBoosts() {
  const now = Date.now();
  const keys = (await getVipRows())
    .filter((v) => v.kind === "BOOST" && new Date(v.startsAt).getTime() <= now && new Date(v.endsAt).getTime() > now)
    .map((v) => `${v.platform}:${v.login.toLowerCase()}`);
  return [...new Set(keys)];
}

// Viskas, ko reikia kanalo puslapiui (išskyrus „gyvai“ būseną – ji imama iš getLive)
export const getChannelPage = unstable_cache(
  async (id: string) => {
    const ch = await prisma.channel.findUnique({
      where: { id },
      select: { id: true, status: true, platform: true, login: true, displayName: true, mergeKey: true, avatarUrl: true, url: true, verified: true, followers: true },
    });
    if (!ch || ch.status !== "APPROVED") return null;
    const now = new Date();
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29));
    const [vip, badgeInfos, stats, rank, rankTotal, clips, pool] = await Promise.all([
      prisma.vipSponsor.findFirst({
        where: { platform: ch.platform, login: { equals: ch.login, mode: "insensitive" }, kind: { not: "BOOST" }, startsAt: { lte: now }, endsAt: { gt: now } },
        select: { kind: true, about: true, schedule: true, discordUrl: true, instagramUrl: true, tiktokUrl: true, websiteUrl: true, endsAt: true },
      }).catch(() => null),
      allBadges(creatorKey(ch)),
      prisma.channelStat.findMany({ where: { channelId: id, date: { gte: from } }, orderBy: { date: "asc" } }),
      prisma.ranking.findUnique({ where: { channelId_period: { channelId: id, period: "30d" } } }),
      prisma.ranking.count({ where: { period: "30d" } }),
      prisma.clip.findMany({ where: { channelId: id, hidden: false }, orderBy: { views: "desc" }, take: 6 }),
      prisma.channel.findMany({
        where: { status: "APPROVED", id: { not: id }, NOT: { platformId: { startsWith: "seed-" } } },
        select: { id: true, platform: true, login: true, displayName: true, mergeKey: true },
      }),
    ]);
    // Kiti to paties kūrėjo kanalai (sujungti admino arba to paties vardo kitose platformose)
    const me = creatorId(ch);
    const others = pool.filter((c) => creatorId(c) === me).map((c) => ({ id: c.id, platform: c.platform, displayName: c.displayName }));
    return { ch, vip, badgeInfos, stats, rank, rankTotal, clips, others };
  },
  ["public-channel-v4"],
  { tags: [TAG_CHANNELS], revalidate: CHANNEL_TTL }
);
