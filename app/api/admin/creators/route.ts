import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { creatorId, identity } from "@/lib/identity";
import { activeBadges } from "@/lib/badgeLookup";
import { VIEWER_TIERS } from "@/lib/badges";
import { STREAK_STEPS, VETERAN_DAYS, STAT_DAYS, DAY, currentStreak } from "@/lib/badgeRules";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Next = { label: string; have: number; target: number; left: number; unit: string; pct: number };

// GET /api/admin/creators -> kūrėjai su ženkliukais, progresu iki kito medalio ir VIP istorija (dovanojimui)
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const channels = await prisma.channel.findMany({
    where: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } },
    select: { id: true, login: true, displayName: true, mergeKey: true, platform: true, avatarUrl: true, followers: true, createdAt: true },
  });

  type Cr = { key: string; name: string; avatar: string | null; channelId: string; login: string; platform: string; platforms: Set<string>; ids: string[]; created: Date; followers: number };
  const creators = new Map<string, Cr>();
  const idToKey = new Map<string, string>();
  for (const c of channels) {
    const key = creatorId(c);
    if (!key) continue;
    idToKey.set(c.id, key);
    const cur = creators.get(key);
    const f = c.followers ?? 0;
    if (!cur) {
      creators.set(key, { key, name: c.displayName, avatar: c.avatarUrl, channelId: c.id, login: c.login, platform: c.platform, platforms: new Set([c.platform]), ids: [c.id], created: c.createdAt, followers: f });
    } else {
      cur.platforms.add(c.platform);
      cur.ids.push(c.id);
      if (c.createdAt < cur.created) cur.created = c.createdAt;
      if (f > cur.followers) Object.assign(cur, { name: c.displayName, avatar: c.avatarUrl ?? cur.avatar, channelId: c.id, login: c.login, platform: c.platform, followers: f });
    }
  }

  const from = new Date(today - STAT_DAYS * DAY);
  const [stats, rankings, vips] = await Promise.all([
    prisma.channelStat.findMany({
      where: { date: { gte: from }, channelId: { in: [...idToKey.keys()] } },
      select: { channelId: true, date: true, hoursStreamed: true, avgViewers: true, peakViewers: true },
    }),
    prisma.ranking.findMany({
      where: { period: "30d", channel: { status: "APPROVED" } },
      select: { channelId: true, rank: true, avgViewers: true, hours: true, growthPct: true, qualified: true },
    }),
    prisma.vipSponsor.findMany({ orderBy: { startsAt: "desc" }, take: 500, select: { login: true, displayName: true, kind: true, startsAt: true, endsAt: true } }),
  ]);

  // dienos (to paties kūrėjo valandos keliose platformose nesidubliuoja)
  const days = new Map<string, Map<number, number>>();
  for (const s of stats) {
    const k = idToKey.get(s.channelId);
    if (!k) continue;
    const h = s.hoursStreamed > 0 ? s.hoursStreamed : s.avgViewers > 0 || s.peakViewers > 0 ? 1 : 0;
    if (h <= 0) continue;
    const m = days.get(k) ?? new Map<number, number>();
    const t = s.date.getTime();
    m.set(t, Math.max(m.get(t) ?? 0, h));
    days.set(k, m);
  }

  const rank = new Map<string, { rank: number; avg: number; hours: number; growth: number | null; qualified: boolean }>();
  for (const r of rankings) {
    const k = idToKey.get(r.channelId);
    if (!k) continue;
    const cur = rank.get(k);
    if (!cur || r.rank < cur.rank) rank.set(k, { rank: r.rank, avg: r.avgViewers, hours: r.hours, growth: r.growthPct, qualified: r.qualified });
  }

  const vipBy = new Map<string, { active: { kind: string; endsAt: Date } | null; gifts90: number; lastGiftEnd: Date | null }>();
  const cut90 = now.getTime() - 90 * DAY;
  for (const v of vips) {
    const k = identity(v.login || v.displayName);
    if (!k) continue;
    const e = vipBy.get(k) ?? { active: null, gifts90: 0, lastGiftEnd: null };
    if (v.startsAt <= now && v.endsAt > now && (!e.active || v.kind === "PAID")) e.active = { kind: v.kind, endsAt: v.endsAt };
    if (v.kind !== "PAID") {
      if (v.startsAt.getTime() >= cut90) e.gifts90++;
      if (!e.lastGiftEnd || v.endsAt > e.lastGiftEnd) e.lastGiftEnd = v.endsAt;
    }
    vipBy.set(k, e);
  }

  const badges = await activeBadges([...creators.keys()], 40);

  const out = [...creators.values()].map((c) => {
    const r = rank.get(c.key) ?? null;
    const d = days.get(c.key);
    const streak = d ? currentStreak(d, today) : 0;
    let hours30 = 0, active30 = 0;
    if (d) for (const [t, h] of d) if (t > today - 30 * DAY) { hours30 += h; if (h >= 1) active30++; }

    const next: Next[] = [];
    if (r && r.qualified) {
      const tiers = VIEWER_TIERS.map(([n]) => n);
      const prev = [...tiers].reverse().find((n) => r.avg >= n) ?? 0;
      const nx = tiers.find((n) => n > r.avg);
      if (nx) next.push({ label: "Žiūrovai", have: r.avg, target: nx, left: nx - r.avg, unit: "žiūr.", pct: Math.max(0, Math.min(100, ((r.avg - prev) / (nx - prev)) * 100)) });
    }
    const sPrev = [...STREAK_STEPS].reverse().find(([n]) => streak >= n)?.[0] ?? 0;
    const sNext = STREAK_STEPS.find(([n]) => n > streak);
    if (sNext) next.push({ label: "Serija", have: streak, target: sNext[0], left: sNext[0] - streak, unit: "d.", pct: Math.max(0, Math.min(100, ((streak - sPrev) / (sNext[0] - sPrev)) * 100)) });
    const age = Math.floor((now.getTime() - c.created.getTime()) / DAY);
    if (age < VETERAN_DAYS) next.push({ label: "Veteranas", have: age, target: VETERAN_DAYS, left: VETERAN_DAYS - age, unit: "d.", pct: (age / VETERAN_DAYS) * 100 });

    const closest = next.length ? Math.min(...next.map((n) => 100 - n.pct)) : 100;
    const v = vipBy.get(c.key);
    return {
      key: c.key, name: c.name, avatarUrl: c.avatar, channelId: c.channelId, login: c.login, platform: c.platform, platforms: [...c.platforms],
      rank: r?.rank ?? null, avg: r?.avg ?? 0, hours: Math.round((r?.hours ?? hours30) * 10) / 10, growth: r?.growth ?? null, qualified: r?.qualified ?? false,
      streak, active30, followers: c.followers,
      badges: badges.get(c.key) ?? [],
      next, closest: Math.round(closest),
      vip: v?.active ? { kind: v.active.kind, endsAt: v.active.endsAt.toISOString() } : null,
      gifts90: v?.gifts90 ?? 0,
      lastGiftEnd: v?.lastGiftEnd ? v.lastGiftEnd.toISOString() : null,
    };
  });

  out.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.name.localeCompare(b.name));
  return NextResponse.json({ items: out.slice(0, 400), total: out.length });
}
