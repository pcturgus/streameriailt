import { reportRun } from "../lib/health";
import { pushNotifications, type NotifyRow } from "../lib/notify";
import { PrismaClient, Platform } from "@prisma/client";
import { identity } from "../lib/identity";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

const prisma = new PrismaClient();

// ===== Reitingo taisyklės (viską galima keisti čia) =====
const PERIOD = "30d"; // pagrindinis reitingas (slenkantis langas)
const RISING = "rising"; // „Kylančių“ sąrašas
const NEWCOMERS = "new"; // „Naujokų“ sąrašas
const WINDOW_DAYS = 30;
const NEW_DAYS = 21; // kūrėjas laikomas naujoku, jei į svetainę pridėtas per tiek dienų

// Į reitingą patenka VISI, kas per 30 dienų transliavo. Kas atitinka šiuos reikalavimus, rikiuojamas pirmas,
// o kas transliavo mažiau, gauna vietą po jų (qualified = false) ir ženkliukų už reitingą negauna.
const MIN_DAYS = 2; // „pilnam“ reitingui: mažiausiai aktyvių dienų
const MIN_HOURS = 2; // „pilnam“ reitingui: mažiausiai transliuotų valandų
const NEW_MIN_DAYS = 1; // naujokams slenksčiai mažesni, kad greitai pasirodytų
const NEW_MIN_HOURS = 1;
const NEW_LIMIT = 50;

const MIN_DAY_HOURS = 0.5; // diena laikoma aktyvia nuo 30 min.
const DAY_HOURS_CAP = 12; // daugiau nei 12 val. per dieną neskaičiuojame
const LEGACY_DAY_HOURS = 1; // senoms dienoms, kai valandos dar nebuvo skaičiuojamos

// Nuoseklumas: tikimasi ~5 transliacijų dienų iš 7 ir ~2,5 val. per aktyvią dieną.
// Naujokai vertinami pagal laiką nuo savo pirmos transliacijos, o ne pagal visą mėnesį.
const ACTIVE_DAYS_SHARE = 5 / 7;
const TARGET_HOURS_PER_ACTIVE_DAY = 2.5;
const CONFIDENCE_DAYS = 7; // per tiek dienų nuoseklumas „įgauna“ pilną svorį

// Apsauga nuo vienadienių šuolių (raidai, botai): diena negali viršyti 2 × kanalo medianos (bent 15 žiūrovų)
const SPIKE_MIN_DAYS = 4;
const SPIKE_MULT = 2;
const SPIKE_FLOOR = 15;

// Taškų formulė (0–100), vienoda visoms platformoms:
//   40 %  vidutinis žiūrovų skaičius (tikras laiko svertinis vidurkis, šaknies skalė)
//   25 %  žiūrėtos valandos = žiūrovai × transliacijos valandos (logaritminė skalė)
//   30 %  nuoseklumas: aktyvios dienos ir transliuotos valandos
//    5 %  didžiausias pikas, apribotas iki 3 × vidurkio
const W = { audience: 0.4, reach: 0.25, consistency: 0.3, peak: 0.05 };
const PEAK_CAP = 3;
// Skalės „grindys“: kol svetainė maža, geriausias kanalas negauna dirbtinai pilnų taškų
const AUD_FLOOR = 300;
const WATCH_FLOOR = 20_000;
const PEAK_FLOOR = 300;

// Augimas ir „Kylančios“: paskutinės 7 dienos lyginamos su ankstesnėmis 7
const TREND_DAYS = 7;
const MIN_TREND_HOURS = 1;
const RISING_MIN_AVG = 5;
const RISING_MIN_GROWTH = 15; // kylančiais laikomi tik kanalai, išaugę bent 15 % (vienadienis šuolis neužtenka)
const RISING_SMOOTH = 20;
const RISING_LIMIT = 50;

// Vietos pokytis lyginamas su reitingu prieš savaitę
const MOVEMENT_DAYS = 7;
const HISTORY_KEEP_DAYS = 60;

type Entry = { date: Date; h: number; vh: number; peak: number };
type Creator = {
  key: string;
  channels: Map<string, { platform: Platform; watch: number }>;
  days: Map<number, Entry>;
  firstStat: Date | null;
  createdAt: Date;
};
type Row = {
  primaryId: string; alt: string[]; createdAt: Date;
  avg: number; hours: number; watch: number; peak: number; activeDays: number; consistency: number;
  growthPct: number | null; recentAvg: number | null; prevAvg: number | null; recentHours: number;
};

const agg = (arr: Entry[]) => {
  const h = arr.reduce((a, e) => a + e.h, 0);
  return h > 0 ? { avg: arr.reduce((a, e) => a + e.vh, 0) / h, hours: h } : null;
};
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

async function compute() {
  const now = new Date();
  const day = (o: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + o));
  const today = day(0);
  const from = day(-(WINDOW_DAYS - 1));
  const trendFrom = day(-(TREND_DAYS - 1));
  const prevFrom = day(-(2 * TREND_DAYS - 1));
  const newFrom = day(-NEW_DAYS);

  const stats = await prisma.channelStat.findMany({
    where: {
      date: { gte: from },
      channel: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } },
    },
    orderBy: { date: "asc" },
    include: { channel: { select: { id: true, platform: true, login: true, displayName: true, createdAt: true } } },
  });
  const firstSeen = new Map(
    (await prisma.channelStat.groupBy({ by: ["channelId"], _min: { date: true } })).map((g): [string, Date | null] => [g.channelId, g._min.date])
  );

  // 1) Tas pats kūrėjas (pagal vienodą vardą) keliose platformose sujungiamas į vieną
  const creators = new Map<string, Creator>();
  for (const s of stats) {
    if (!(s.avgViewers > 0 || s.peakViewers > 0 || s.hoursStreamed > 0)) continue;
    const ch = s.channel;
    const key = identity(ch.login || ch.displayName) || ch.id;
    let c = creators.get(key);
    if (!c) {
      c = { key, channels: new Map(), days: new Map(), firstStat: null, createdAt: ch.createdAt };
      creators.set(key, c);
    }
    const fs = firstSeen.get(ch.id) ?? null;
    if (fs && (!c.firstStat || fs < c.firstStat)) c.firstStat = fs;
    if (ch.createdAt < c.createdAt) c.createdAt = ch.createdAt;

    const hRaw = s.hoursStreamed > 0 ? s.hoursStreamed : LEGACY_DAY_HOURS;
    const h = Math.min(hRaw, DAY_HOURS_CAP);
    const vhRaw = s.viewerHours > 0 ? s.viewerHours : s.avgViewers * hRaw;
    const vh = vhRaw * (h / hRaw);

    const e = c.days.get(s.date.getTime());
    if (e) {
      e.h = Math.max(e.h, h); // vienalaikis transliavimas keliose platformose: valandos nesidubliuoja
      e.vh += vh; // o žiūrovai skirtingose platformose sumuojasi
      e.peak += s.peakViewers;
    } else {
      c.days.set(s.date.getTime(), { date: s.date, h, vh, peak: s.peakViewers });
    }
    const cc = c.channels.get(ch.id) ?? { platform: ch.platform, watch: 0 };
    cc.watch += vh;
    c.channels.set(ch.id, cc);
  }

  // 2) Rodikliai kiekvienam kūrėjui
  const rows: Row[] = [];
  for (const c of creators.values()) {
    let entries = [...c.days.values()].sort((a, b) => a.date.getTime() - b.date.getTime());

    const activeEntries = entries.filter((e) => e.h >= MIN_DAY_HOURS);
    if (activeEntries.length >= SPIKE_MIN_DAYS) {
      const limit = Math.max(SPIKE_MULT * median(activeEntries.map((e) => e.vh / e.h)), SPIKE_FLOOR);
      entries = entries.map((e) => ({ ...e, vh: Math.min(e.vh, limit * e.h) }));
    }

    const total = agg(entries);
    if (!total) continue;
    const activeDays = entries.filter((e) => e.h >= MIN_DAY_HOURS).length;

    const effStart = c.firstStat && c.firstStat > from ? c.firstStat : from;
    const effDays = Math.max(1, Math.min(WINDOW_DAYS, Math.floor((today.getTime() - effStart.getTime()) / 86_400_000) + 1));
    const expectedDays = Math.max(1, effDays * ACTIVE_DAYS_SHARE);
    const dayPart = Math.min(1, activeDays / expectedDays);
    const hoursPart = Math.min(1, total.hours / (expectedDays * TARGET_HOURS_PER_ACTIVE_DAY));
    const confidence = 0.5 + 0.5 * Math.min(1, effDays / CONFIDENCE_DAYS);
    const consistency = (0.5 * dayPart + 0.5 * hoursPart) * confidence;

    const recent = agg(entries.filter((e) => e.date >= trendFrom));
    const prev = agg(entries.filter((e) => e.date >= prevFrom && e.date < trendFrom));
    const trendOk = !!recent && !!prev && recent.hours >= MIN_TREND_HOURS && prev.hours >= MIN_TREND_HOURS && prev.avg > 0;

    // pagrindinis kanalas – ten, kur surinkta daugiausia žiūrėtų valandų
    const chans = [...c.channels.entries()].sort((a, b) => b[1].watch - a[1].watch);
    const primary = chans[0];
    const alt = [...new Set(chans.slice(1).map(([, v]) => v.platform).filter((p) => p !== primary[1].platform))];

    rows.push({
      primaryId: primary[0], alt, createdAt: c.createdAt,
      avg: total.avg, hours: total.hours, watch: entries.reduce((a, e) => a + e.vh, 0),
      peak: entries.reduce((m, e) => Math.max(m, e.peak), 0), activeDays, consistency,
      growthPct: trendOk ? ((recent!.avg - prev!.avg) / prev!.avg) * 100 : null,
      recentAvg: trendOk ? recent!.avg : null,
      prevAvg: trendOk ? prev!.avg : null,
      recentHours: recent?.hours ?? 0,
    });
  }

  const mainOk = (r: Row) => r.activeDays >= MIN_DAYS && r.hours >= MIN_HOURS;
  const newOk = (r: Row) => r.createdAt >= newFrom && r.activeDays >= NEW_MIN_DAYS && r.hours >= NEW_MIN_HOURS;
  const eligible = rows.filter((r) => mainOk(r) || newOk(r));
  if (!rows.length) {
    console.log("Reitingui kol kas nepakanka duomenų (per paskutines 30 dienų niekas netransliavo).");
    return;
  }

  // 3) Taškai: bendra skalė visiems (ir naujokams, ir įsitvirtinusiems), kad rezultatai būtų palyginami
  const cappedPeak = (r: Row) => Math.min(r.peak, PEAK_CAP * r.avg);
  const refAvg = Math.sqrt(Math.max(AUD_FLOOR, ...eligible.map((r) => r.avg)));
  const refWatch = Math.log1p(Math.max(WATCH_FLOOR, ...eligible.map((r) => r.watch)));
  const refPeak = Math.sqrt(Math.max(PEAK_FLOOR, ...eligible.map(cappedPeak)));
  const one = (x: number) => Math.min(1, x); // vienkartiniai šuoliai tų, kas nepatenka į „pilną“ reitingą, neiškreipia skalės
  const scored = rows.map((r) => {
    const partAudience =
      100 * (W.audience * one(Math.sqrt(r.avg) / refAvg) + W.reach * one(Math.log1p(r.watch) / refWatch) + W.peak * one(Math.sqrt(cappedPeak(r)) / refPeak));
    const partConsistency = 100 * W.consistency * r.consistency;
    return { ...r, partAudience, partConsistency, score: partAudience + partConsistency };
  });
  const byScore = (a: (typeof scored)[number], b: (typeof scored)[number]) => b.score - a.score || b.watch - a.watch;
  // pirmiausia atitinkantys reikalavimus (kaip anksčiau), po jų – visi kiti, kas transliavo per 30 d.
  const ranked = [...scored.filter(mainOk).sort(byScore), ...scored.filter((r) => !mainOk(r)).sort(byScore)];
  const newcomers = scored.filter(newOk).sort(byScore).slice(0, NEW_LIMIT);

  // 4) Vietos pokytis prieš savaitę
  const baseDate = await prisma.rankingHistory.findFirst({
    where: { date: { lte: day(-MOVEMENT_DAYS) } },
    orderBy: { date: "desc" },
    select: { date: true },
  });
  const base = baseDate
    ? new Map((await prisma.rankingHistory.findMany({ where: { date: baseDate.date } })).map((h) => [h.channelId, h.rank]))
    : null;

  // 5) „Kylančios“
  const rising = rows
    .filter((r) => r.growthPct !== null && r.growthPct >= RISING_MIN_GROWTH && r.recentAvg! >= RISING_MIN_AVG && r.prevAvg! >= RISING_MIN_AVG)
    .map((r) => ({ ...r, index: (r.recentAvg! - r.prevAvg!) / (r.prevAvg! + RISING_SMOOTH) }))
    .sort((a, b) => b.index - a.index)
    .slice(0, RISING_LIMIT);

  const r1 = (n: number) => Math.round(n * 10) / 10;
  const base_ = (r: (typeof scored)[number], period: string, i: number) => ({
    channelId: r.primaryId, period, rank: i + 1,
    score: r1(r.score), partAudience: r1(r.partAudience), partConsistency: r1(r.partConsistency),
    growthPct: r.growthPct === null ? null : r1(r.growthPct),
    avgViewers: Math.round(r.avg), hours: r1(r.hours), altPlatforms: r.alt.join(","),
  });

  await prisma.$transaction([
    prisma.ranking.deleteMany({}),
    prisma.ranking.createMany({
      data: [
        ...ranked.map((r, i) => ({
          ...base_(r, PERIOD, i),
          prevRank: base?.get(r.primaryId) ?? null,
          isNew: !!base && !base.has(r.primaryId),
          qualified: mainOk(r),
        })),
        ...newcomers.map((r, i) => base_(r, NEWCOMERS, i)),
        ...rising.map((r, i) => ({
          channelId: r.primaryId, period: RISING, rank: i + 1,
          score: r1(r.index * 100), growthPct: r1(r.growthPct!),
          avgViewers: Math.round(r.recentAvg!), prevAvgViewers: Math.round(r.prevAvg!), hours: r1(r.recentHours),
          altPlatforms: r.alt.join(","),
        })),
      ],
    }),
    // šiandienos nuotrauka ir senų valymas
    prisma.rankingHistory.deleteMany({ where: { OR: [{ date: today }, { date: { lt: day(-HISTORY_KEEP_DAYS) } }] } }),
    prisma.rankingHistory.createMany({ data: ranked.map((r, i) => ({ date: today, channelId: r.primaryId, rank: i + 1 })) }),
  ]);

  // Pranešimai savininkams: #1, patekimas į TOP 10 arba didelis šuolis (vienas pranešimas per savaitę)
  try {
    const owned = await prisma.channel.findMany({ where: { id: { in: ranked.map((r) => r.primaryId) }, ownerId: { not: null } }, select: { id: true, ownerId: true } });
    const ownerOf = new Map(owned.map((c) => [c.id, c.ownerId as string]));
    const week = Math.floor(Date.now() / (7 * 86_400_000));
    const rows: NotifyRow[] = [];
    ranked.forEach((r, i) => {
      const userId = ownerOf.get(r.primaryId);
      if (!userId) return;
      const now = i + 1;
      const prev = base?.get(r.primaryId) ?? null;
      const link = `/k/${r.primaryId}`;
      if (now === 1 && prev !== 1) rows.push({ userId, type: "rank", title: prev ? `Pakilai į #1 Lietuvos reitinge (buvo #${prev})` : "Esi #1 Lietuvos reitinge", link, key: `rank:${week}:top1` });
      else if (now <= 10 && (prev === null || prev > 10)) rows.push({ userId, type: "rank", title: `Pakilai į TOP 10 (dabar #${now})`, link, key: `rank:${week}:top10` });
      else if (prev !== null && prev - now >= 5) rows.push({ userId, type: "rank", title: `Pakilai ${prev - now} vietų: #${prev} → #${now}`, link, key: `rank:${week}:rise` });
    });
    await pushNotifications(prisma, rows);
  } catch (e) {
    console.error("Reitingo pranešimų klaida (nekenkia reitingui):", e);
  }

  console.log(
    `[${new Date().toLocaleTimeString("lt-LT")}] Reitingas (${WINDOW_DAYS} d.): ${ranked.length} kūrėjų, naujokų: ${newcomers.length}, kylančių: ${rising.length}, palyginimas su praeita savaite: ${base ? "yra" : "dar nėra istorijos"}`
  );
}

async function run() {
  try {
    await compute();
    await reportRun(prisma, "ranking", true);
  } catch (e) {
    console.error("Reitingo skaičiavimo klaida:", e);
    process.exitCode = 1; // GitHub darbas pažymimas kaip nepavykęs
    await reportRun(prisma, "ranking", false, String(e));
  }
}

async function main() {
  if (process.argv.includes("--loop")) {
    await run();
    setInterval(run, 60 * 60_000);
  } else {
    await run();
    await prisma.$disconnect();
  }
}
main();
