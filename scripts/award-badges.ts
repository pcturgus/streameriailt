import { PrismaClient } from "@prisma/client";
import { identity, creatorId } from "../lib/identity";
import { reportRun } from "../lib/health";
import { isoWeekLabel } from "../lib/badges";
import { notifyNewBadges, ownersByCreator, pushNotifications } from "../lib/notify";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

const prisma = new PrismaClient();

// ===== Ženkliukų taisyklės (skaičius galima keisti čia) =====
const VIEWER_STEPS: [number, string][] = [[25, "viewers25"], [50, "viewers50"], [100, "viewers100"], [250, "viewers250"], [500, "viewers500"], [1000, "viewers1000"]];
const STREAK_STEPS: [number, string][] = [[7, "streak7"], [14, "streak14"], [30, "streak30"], [100, "streak100"]];
const LIVE_CODES = [...VIEWER_STEPS.map((x) => x[1]), ...STREAK_STEPS.map((x) => x[1]), "weekend", "visur", "veteran"];
const ACTIVE_DAY_HOURS = 1; // diena serijai skaičiuojama, jei transliuota bent tiek valandų
const WEEKENDS_NEEDED = 4;
const VETERAN_DAYS = 180;
const STAT_DAYS = 130; // kiek dienų istorijos skaitome (serijai iki 100 d.)
const CLIP_KING_MIN_VIEWS = 50;
const RECORD_MIN_HOURS = 1; // rekordui skaičiuojamos tik dienos, kai transliuota bent tiek valandų
const RECORD_BEAT = 1.05; // rekordą perima tik pralenkęs bent 5 %
const MONTH_GRACE_DAYS = 3; // mėnesio apdovanojimai dalijami pirmomis mėnesio dienomis
const DAY = 86_400_000;

// Savaitės reitingas
const WEEK_MIN_DAYS = 3; // per savaitę bent tiek aktyvių dienų
const WEEK_MIN_HOURS = 4; // ir bent tiek valandų, kad vienkartinė transliacija neapvertų
const WEEK_DAY_MIN_H = 0.5;
const WEEK_DAY_CAP_H = 12;
const WEEK_SPIKE_MULT = 2;
const WEEK_SPIKE_FLOOR = 15;
const WEEK_AUD_FLOOR = 100;
const WEEK_WATCH_FLOOR = 5_000;

type Key = { login: string; displayName: string; mergeKey?: string | null; id: string };
const keyOf = (c: Key) => creatorId(c);
type Grant = { creator: string; code: string; period: string; expiresAt: Date | null };

function vilnius(d: Date) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vilnius", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { y: g("year"), m: g("month"), d: g("day") };
}

// Dabartinė serija: iš eilės einančios aktyvios dienos iki šiandien (arba iki vakar, jei šiandien dar netransliavo)
function currentStreak(days: Map<number, number>, today: number): number {
  let t = (days.get(today) ?? 0) >= ACTIVE_DAY_HOURS ? today : today - DAY;
  let n = 0;
  while ((days.get(t) ?? 0) >= ACTIVE_DAY_HOURS) {
    n++;
    t -= DAY;
  }
  return n;
}

// Ar kiekvieną iš paskutinių N pasibaigusių savaitgalių buvo transliuota bent vieną dieną
function weekendsInARow(days: Map<number, number>, today: number): boolean {
  const dow = new Date(today).getUTCDay(); // 0 = sekmadienis
  const lastSunday = today - (dow === 0 ? 7 : dow) * DAY;
  for (let i = 0; i < WEEKENDS_NEEDED; i++) {
    const sun = lastSunday - i * 7 * DAY;
    if (!((days.get(sun) ?? 0) >= ACTIVE_DAY_HOURS || (days.get(sun - DAY) ?? 0) >= ACTIVE_DAY_HOURS)) return false;
  }
  return true;
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

async function insert(grants: Grant[]): Promise<number> {
  let n = 0;
  for (let i = 0; i < grants.length; i += 500) {
    const r = await prisma.badge.createMany({ data: grants.slice(i, i + 500), skipDuplicates: true }); // jau turimi ir nuimti adminų neatkuriami
    n += r.count;
  }
  return n;
}

// „Gyvi“ ženkliukai: tikrinami kas valandą. Kas nebeatitinka sąlygos, pašalinamas.
async function live(now: Date): Promise<string> {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const from = new Date(today - STAT_DAYS * DAY);
  const channels = await prisma.channel.findMany({
    where: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } },
    select: { id: true, login: true, displayName: true, mergeKey: true, platform: true, createdAt: true },
  });
  const creators = new Map<string, { platforms: Set<string>; created: Date }>();
  for (const c of channels) {
    const k = keyOf(c);
    const e = creators.get(k) ?? { platforms: new Set<string>(), created: c.createdAt };
    e.platforms.add(c.platform);
    if (c.createdAt < e.created) e.created = c.createdAt;
    creators.set(k, e);
  }
  const idToKey = new Map(channels.map((c) => [c.id, keyOf(c)]));

  // Dienos: to paties kūrėjo valandos keliose platformose nesidubliuoja (imama didesnė)
  const stats = await prisma.channelStat.findMany({
    where: { date: { gte: from }, channelId: { in: [...idToKey.keys()] } },
    select: { channelId: true, date: true, hoursStreamed: true, avgViewers: true, peakViewers: true },
  });
  const days = new Map<string, Map<number, number>>();
  for (const s of stats) {
    const k = idToKey.get(s.channelId)!;
    const h = s.hoursStreamed > 0 ? s.hoursStreamed : s.avgViewers > 0 || s.peakViewers > 0 ? 1 : 0;
    if (h <= 0) continue;
    const m = days.get(k) ?? new Map<number, number>();
    m.set(s.date.getTime(), Math.max(m.get(s.date.getTime()) ?? 0, h));
    days.set(k, m);
  }

  const ranking = await prisma.ranking.findMany({
    where: { period: "30d", qualified: true, channel: { status: "APPROVED" } },
    select: { avgViewers: true, channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
  });

  // Ką tikrinome šį kartą. Jei duomenų nėra (pvz. reitingas nepasiskaičiavo), nieko netriname.
  const sync = new Set<string>();
  if (ranking.length) VIEWER_STEPS.forEach(([, c]) => sync.add(c));
  if (stats.length) [...STREAK_STEPS.map((x) => x[1]), "weekend", "veteran"].forEach((c) => sync.add(c));
  if (channels.length) sync.add("visur");

  const want = new Map<string, Set<string>>();
  const add = (creator: string, code: string) => {
    if (!sync.has(code)) return;
    const set = want.get(creator) ?? new Set<string>();
    set.add(code);
    want.set(creator, set);
  };

  // Žiūrovų etapas: tik aukščiausias pagal 30 d. vidurkį
  for (const r of ranking) {
    const step = [...VIEWER_STEPS].reverse().find(([min]) => r.avgViewers >= min);
    if (step) add(keyOf(r.channel), step[1]);
  }

  const cutoffVeteran = now.getTime() - VETERAN_DAYS * DAY;
  const recent = today - 30 * DAY;
  for (const [k, info] of creators) {
    const d = days.get(k);
    if (d) {
      const n = currentStreak(d, today);
      const step = [...STREAK_STEPS].reverse().find(([min]) => n >= min);
      if (step) add(k, step[1]);
      if (weekendsInARow(d, today)) add(k, "weekend");
    }
    if (info.platforms.size >= 3) add(k, "visur");
    const activeRecently = !!d && [...d.entries()].some(([t, h]) => t >= recent && h >= ACTIVE_DAY_HOURS);
    if (info.created.getTime() <= cutoffVeteran && activeRecently) add(k, "veteran");
  }

  const grants: Grant[] = [];
  for (const [creator, codes] of want) for (const code of codes) grants.push({ creator, code, period: "", expiresAt: null });
  const added = await insert(grants);

  // Pašaliname tuos, kurie nebeatitinka (adminų paskirti ranka lieka)
  let removed = 0;
  if (sync.size) {
    const existing = await prisma.badge.findMany({ where: { period: "", manual: false, code: { in: [...sync] } }, select: { id: true, creator: true, code: true } });
    const stale = existing.filter((e) => !want.get(e.creator)?.has(e.code)).map((e) => e.id);
    for (let i = 0; i < stale.length; i += 500) {
      const r = await prisma.badge.deleteMany({ where: { id: { in: stale.slice(i, i + 500) } } });
      removed += r.count;
    }
  }

  // VIP: galioja tol, kol aktyvi VIP vieta. Adminų nuimtas ženkliukas (revokedAt) neatkuriamas.
  const sponsors = await prisma.vipSponsor.findMany({ where: { startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } });
  const vipKeys: string[] = [];
  for (const s of sponsors) {
    const creator = identity(s.login || s.displayName);
    if (!creator) continue;
    vipKeys.push(creator);
    await prisma.badge.upsert({
      where: { creator_code_period: { creator, code: "vip", period: "" } },
      create: { creator, code: "vip", period: "", expiresAt: s.endsAt },
      update: { expiresAt: s.endsAt },
    });
  }
  const vipGone = await prisma.badge.deleteMany({ where: { code: "vip", manual: false, creator: { notIn: vipKeys } } });
  removed += vipGone.count;

  return `gyvi: +${added} / -${removed}`;
}

// Mėnesio apdovanojimai: reitingo pirmas dešimtukas, didžiausias augimas, klipų karalius
async function monthly(now: Date): Promise<string> {
  const arg = process.argv.find((a) => a.startsWith("--month="))?.slice(8);
  const lt = vilnius(now);
  let py: number, pm: number; // apdovanojamas mėnuo (pm 1–12)
  if (arg && /^\d{4}-\d{2}$/.test(arg)) {
    py = Number(arg.slice(0, 4));
    pm = Number(arg.slice(5, 7));
  } else {
    if (lt.d > MONTH_GRACE_DAYS) return "mėnesio: ne laikas";
    py = lt.m === 1 ? lt.y - 1 : lt.y;
    pm = lt.m === 1 ? 12 : lt.m - 1;
  }
  const period = `${py}-${String(pm).padStart(2, "0")}`;
  if (await prisma.badgeRun.findUnique({ where: { period } })) return `mėnuo ${period} jau apdovanotas`;

  const top = await prisma.ranking.findMany({
    where: { period: "30d", qualified: true, rank: { lte: 10 }, channel: { status: "APPROVED" } },
    select: { rank: true, channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
    orderBy: { rank: "asc" },
  });
  if (!top.length) return "mėnesio: reitingas tuščias";

  const expiresAt = new Date(Date.UTC(py, pm + 1, 1)); // galioja visą kitą mėnesį
  const grants: Grant[] = [];
  const give = (creator: string, code: string) => grants.push({ creator, code, period, expiresAt });
  for (const r of top) give(keyOf(r.channel), r.rank === 1 ? "top1" : r.rank === 2 ? "top2" : r.rank === 3 ? "top3" : "top10");

  const rising = await prisma.ranking.findFirst({
    where: { period: "rising", rank: 1, channel: { status: "APPROVED" } },
    select: { channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
  });
  if (rising) give(keyOf(rising.channel), "rising1");

  const clips = await prisma.clip.findMany({
    where: { hidden: false, createdAt: { gte: new Date(Date.UTC(py, pm - 1, 1)), lt: new Date(Date.UTC(py, pm, 1)) }, channel: { status: "APPROVED" } },
    select: { views: true, channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
  });
  const views = new Map<string, number>();
  for (const c of clips) views.set(keyOf(c.channel), (views.get(keyOf(c.channel)) ?? 0) + c.views);
  const king = [...views.entries()].sort((a, b) => b[1] - a[1])[0];
  if (king && king[1] >= CLIP_KING_MIN_VIEWS) give(king[0], "clipking");

  const n = await insert(grants);
  await prisma.badgeRun.create({ data: { period } });
  return `mėnuo ${period}: ${n} ženkliukų`;
}

// Savaitės TOP 3: praėjusios savaitės (pirmadienis–sekmadienis) reitingas, skiriamas pirmą kartą paleidus savaitės pradžioje
async function weekly(now: Date): Promise<string> {
  const mondayOf = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
  const arg = process.argv.find((a) => a.startsWith("--week="))?.slice(7);
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const forced = arg && /^\d{4}-\d{2}-\d{2}$/.test(arg) ? Date.parse(arg + "T00:00:00Z") : NaN;
  const monday = Number.isFinite(forced) ? mondayOf(forced) : mondayOf(todayMs) - 7 * DAY;
  const period = isoWeekLabel(monday);
  if (await prisma.badgeRun.findUnique({ where: { period } })) return `savaitė ${period} jau apdovanota`;

  const stats = await prisma.channelStat.findMany({
    where: { date: { gte: new Date(monday), lt: new Date(monday + 7 * DAY) }, channel: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } } },
    select: { date: true, hoursStreamed: true, viewerHours: true, avgViewers: true, peakViewers: true, channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
  });

  // Kūrėjas = vienodas vardas visose platformose: valandos nesidubliuoja, žiūrovai sumuojasi
  const by = new Map<string, Map<number, { h: number; vh: number }>>();
  for (const s of stats) {
    if (!(s.avgViewers > 0 || s.peakViewers > 0 || s.hoursStreamed > 0)) continue;
    const hRaw = s.hoursStreamed > 0 ? s.hoursStreamed : 1;
    const h = Math.min(hRaw, WEEK_DAY_CAP_H);
    const vhRaw = s.viewerHours > 0 ? s.viewerHours : s.avgViewers * hRaw;
    const vh = vhRaw * (h / hRaw);
    const k = keyOf(s.channel);
    const m = by.get(k) ?? new Map<number, { h: number; vh: number }>();
    const e = m.get(s.date.getTime());
    if (e) { e.h = Math.max(e.h, h); e.vh += vh; } else m.set(s.date.getTime(), { h, vh });
    by.set(k, m);
  }

  const rows = [...by.entries()].map(([creator, m]) => {
    let list = [...m.values()];
    const active = list.filter((e) => e.h >= WEEK_DAY_MIN_H);
    if (active.length >= 3) { // apsauga nuo vienos dienos šuolių
      const limit = Math.max(WEEK_SPIKE_MULT * median(active.map((e) => e.vh / e.h)), WEEK_SPIKE_FLOOR);
      list = list.map((e) => ({ h: e.h, vh: Math.min(e.vh, limit * e.h) }));
    }
    const hours = list.reduce((a, e) => a + e.h, 0);
    const watch = list.reduce((a, e) => a + e.vh, 0);
    return { creator, hours, watch, avg: hours > 0 ? watch / hours : 0, activeDays: list.filter((e) => e.h >= WEEK_DAY_MIN_H).length };
  }).filter((r) => r.activeDays >= WEEK_MIN_DAYS && r.hours >= WEEK_MIN_HOURS);
  if (!rows.length) return `savaitė ${period}: per mažai duomenų`;

  const refAvg = Math.sqrt(Math.max(WEEK_AUD_FLOOR, ...rows.map((r) => r.avg)));
  const refWatch = Math.log1p(Math.max(WEEK_WATCH_FLOOR, ...rows.map((r) => r.watch)));
  const ranked = rows
    .map((r) => ({ ...r, score: 100 * (0.45 * (Math.sqrt(r.avg) / refAvg) + 0.25 * (Math.log1p(r.watch) / refWatch) + 0.3 * Math.min(1, r.activeDays / 5) * Math.min(1, r.hours / 10)) }))
    .sort((a, b) => b.score - a.score || b.watch - a.watch)
    .slice(0, 3);

  const expiresAt = new Date(monday + 14 * DAY); // galioja visą kitą savaitę
  const n = await insert(ranked.map((r, i) => ({ creator: r.creator, code: `week${i + 1}`, period, expiresAt })));
  await prisma.badgeRun.create({ data: { period } });
  return `savaitė ${period}: ${n} ženkliukų`;
}


// Visų laikų rekordas: didžiausias dienos žiūrovų pikas tarp visų kūrėjų. Turi vienas; perima tik pralenkęs bent 5 %.
// Adminas nuėmęs ženkliuką (revokedAt) kūrėją diskvalifikuoja. Skaičius ir data saugomi laukelyje period: "rekordas:1240:2026-11-14".
async function record(): Promise<string> {
  const rows = await prisma.channelStat.findMany({
    where: { peakViewers: { gt: 0 }, hoursStreamed: { gte: RECORD_MIN_HOURS }, channel: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } } },
    orderBy: { peakViewers: "desc" },
    take: 400,
    select: { peakViewers: true, date: true, channel: { select: { id: true, login: true, displayName: true, mergeKey: true } } },
  });
  if (!rows.length) return "rekordas: nėra duomenų";
  const disq = new Set((await prisma.badge.findMany({ where: { code: "record", revokedAt: { not: null } }, select: { creator: true } })).map((b) => b.creator));
  type Best = { peak: number; date: Date; name: string; channelId: string };
  const best = new Map<string, Best>(); // eilė: nuo didžiausio piko
  for (const r of rows) {
    const k = keyOf(r.channel);
    if (disq.has(k) || best.has(k)) continue;
    best.set(k, { peak: r.peakViewers, date: r.date, name: r.channel.displayName, channelId: r.channel.id });
  }
  const top = [...best.entries()][0];
  if (!top) return "rekordas: nėra tinkamų kūrėjų";

  const current = await prisma.badge.findFirst({ where: { code: "record", revokedAt: null, manual: false } });
  const cur = current ? best.get(current.creator) : undefined;
  let win: [string, Best] = top;
  if (current && cur && top[0] !== current.creator && top[1].peak < cur.peak * RECORD_BEAT) win = [current.creator, cur];

  const [creator, b] = win;
  const period = `rekordas:${b.peak}:${b.date.toISOString().slice(0, 10)}`;
  if (current && current.creator === creator) {
    if (current.period === period) return "rekordas: nepasikeitė";
    await prisma.badge.update({ where: { id: current.id }, data: { period, grantedAt: new Date() } }); // savo rekordą pagerino pats
    return `rekordas: ${b.name} pagerino savo (${b.peak})`;
  }
  if (current) await prisma.badge.delete({ where: { id: current.id } });
  await prisma.badge.create({ data: { creator, code: "record", period, expiresAt: null } });

  if (current) { // buvusiam rekordininkui pranešame, kas jį pralenkė
    try {
      const owners = (await ownersByCreator(prisma)).get(current.creator) ?? [];
      await pushNotifications(prisma, owners.map((o) => ({ userId: o.userId, type: "badge" as const, title: `${b.name} pagerino visų laikų rekordą (${b.peak} žiūrovų). Ženkliukas perėjo jam.`, link: `/k/${b.channelId}`, key: `recordlost:${current.creator}:${period}` })));
    } catch (e) {
      console.error("Rekordo pranešimo klaida:", e);
    }
  }
  return `rekordas: ${b.name} (${b.peak})`;
}

async function run() {
  try {
    const now = new Date();
    const startedAt = new Date(Date.now() - 1000);
    const parts = [await live(now), await monthly(now), await weekly(now), await record()];
    const notified = await notifyNewBadges(prisma, startedAt);
    const note = parts.join("; ") + (notified ? `; pranešimų: ${notified}` : "");
    console.log(`[${new Date().toLocaleTimeString("lt-LT")}] Ženkliukai: ${note}`);
    await reportRun(prisma, "badges", true, note);
  } catch (e) {
    console.error("Ženkliukų skyrimo klaida:", e);
    process.exitCode = 1;
    await reportRun(prisma, "badges", false, String(e));
  }
}

async function main() {
  await run();
  await prisma.$disconnect();
}
main();
