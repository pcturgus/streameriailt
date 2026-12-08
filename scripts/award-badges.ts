import { PrismaClient } from "@prisma/client";
import { identity } from "../lib/identity";
import { reportRun } from "../lib/health";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

const prisma = new PrismaClient();

// ===== Ženkliukų taisyklės (skaičius galima keisti čia) =====
const VIEWER_STEPS: [number, string][] = [[25, "viewers25"], [50, "viewers50"], [100, "viewers100"], [250, "viewers250"], [500, "viewers500"], [1000, "viewers1000"]];
const STREAK_STEPS: [number, string][] = [[7, "streak7"], [14, "streak14"], [30, "streak30"], [100, "streak100"]];
const ACTIVE_DAY_HOURS = 1; // diena skaičiuojama serijai, jei transliuota bent tiek valandų
const MARATHON_HOURS = 8;
const WEEKENDS_NEEDED = 4;
const VETERAN_DAYS = 180;
const STAT_DAYS = 130; // kiek dienų istorijos skaitome (serijai iki 100 d.)
const CLIP_KING_MIN_VIEWS = 50;
const MONTH_GRACE_DAYS = 3; // mėnesio apdovanojimai dalijami pirmomis mėnesio dienomis
const DAY = 86_400_000;

type Key = { login: string; displayName: string; id: string };
const keyOf = (c: Key) => identity(c.login || c.displayName) || c.id;
type Grant = { creator: string; code: string; period: string; expiresAt: Date | null };

function vilnius(d: Date) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vilnius", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { y: g("year"), m: g("month"), d: g("day") };
}

function longestStreak(days: Map<number, number>): number {
  const ts = [...days.entries()].filter(([, h]) => h >= ACTIVE_DAY_HOURS).map(([t]) => t).sort((a, b) => a - b);
  let best = 0, cur = 0, prev = -1;
  for (const t of ts) {
    cur = prev >= 0 && t - prev === DAY ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = t;
  }
  return best;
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

async function insert(grants: Grant[]): Promise<number> {
  let n = 0;
  for (let i = 0; i < grants.length; i += 500) {
    const r = await prisma.badge.createMany({ data: grants.slice(i, i + 500), skipDuplicates: true }); // jau turimi ir nuimti adminų neatkuriami
    n += r.count;
  }
  return n;
}

async function permanent(now: Date): Promise<number> {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const from = new Date(today - STAT_DAYS * DAY);
  const channels = await prisma.channel.findMany({
    where: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } },
    select: { id: true, login: true, displayName: true, platform: true, createdAt: true },
  });
  const creators = new Map<string, { platforms: Set<string>; created: Date; ids: Set<string> }>();
  for (const c of channels) {
    const k = keyOf(c);
    const e = creators.get(k) ?? { platforms: new Set<string>(), created: c.createdAt, ids: new Set<string>() };
    e.platforms.add(c.platform);
    e.ids.add(c.id);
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

  const grants: Grant[] = [];
  const give = (creator: string, code: string) => grants.push({ creator, code, period: "", expiresAt: null });

  // Žiūrovų etapai (30 d. vidurkis iš reitingo)
  const ranking = await prisma.ranking.findMany({
    where: { period: "30d", channel: { status: "APPROVED" } },
    select: { avgViewers: true, channel: { select: { id: true, login: true, displayName: true } } },
  });
  for (const r of ranking) for (const [min, code] of VIEWER_STEPS) if (r.avgViewers >= min) give(keyOf(r.channel), code);

  const cutoffVeteran = now.getTime() - VETERAN_DAYS * DAY;
  const recent = today - 30 * DAY;
  for (const [k, info] of creators) {
    const d = days.get(k);
    if (d) {
      const best = longestStreak(d);
      for (const [min, code] of STREAK_STEPS) if (best >= min) give(k, code);
      if ([...d.values()].some((h) => h >= MARATHON_HOURS)) give(k, "marathon");
      if (weekendsInARow(d, today)) give(k, "weekend");
    }
    if (info.platforms.size >= 3) give(k, "visur");
    const activeRecently = !!d && [...d.entries()].some(([t, h]) => t >= recent && h >= ACTIVE_DAY_HOURS);
    if (info.created.getTime() <= cutoffVeteran && activeRecently) give(k, "veteran");
  }

  const added = await insert(grants);

  // VIP: galioja tol, kol aktyvi VIP vieta. Adminų nuimtas ženkliukas (revokedAt) neatkuriamas.
  const sponsors = await prisma.vipSponsor.findMany({ where: { startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } });
  for (const s of sponsors) {
    const creator = identity(s.login || s.displayName);
    if (!creator) continue;
    await prisma.badge.upsert({
      where: { creator_code_period: { creator, code: "vip", period: "" } },
      create: { creator, code: "vip", period: "", expiresAt: s.endsAt },
      update: { expiresAt: s.endsAt },
    });
  }
  return added;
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
    if (lt.d > MONTH_GRACE_DAYS) return "mėnesio apdovanojimų dar ne laikas";
    py = lt.m === 1 ? lt.y - 1 : lt.y;
    pm = lt.m === 1 ? 12 : lt.m - 1;
  }
  const period = `${py}-${String(pm).padStart(2, "0")}`;
  if (await prisma.badgeRun.findUnique({ where: { period } })) return `mėnuo ${period} jau apdovanotas`;

  const top = await prisma.ranking.findMany({
    where: { period: "30d", rank: { lte: 10 }, channel: { status: "APPROVED" } },
    select: { rank: true, channel: { select: { id: true, login: true, displayName: true } } },
    orderBy: { rank: "asc" },
  });
  if (!top.length) return "reitingas dar tuščias, mėnesio apdovanojimai nedalijami";

  const expiresAt = new Date(Date.UTC(py, pm + 1, 1)); // galioja visą kitą mėnesį
  const grants: Grant[] = [];
  const give = (creator: string, code: string) => grants.push({ creator, code, period, expiresAt });
  for (const r of top) give(keyOf(r.channel), r.rank === 1 ? "top1" : r.rank === 2 ? "top2" : r.rank === 3 ? "top3" : "top10");

  const rising = await prisma.ranking.findFirst({
    where: { period: "rising", rank: 1, channel: { status: "APPROVED" } },
    select: { channel: { select: { id: true, login: true, displayName: true } } },
  });
  if (rising) give(keyOf(rising.channel), "rising1");

  const clips = await prisma.clip.findMany({
    where: { hidden: false, createdAt: { gte: new Date(Date.UTC(py, pm - 1, 1)), lt: new Date(Date.UTC(py, pm, 1)) }, channel: { status: "APPROVED" } },
    select: { views: true, channel: { select: { id: true, login: true, displayName: true } } },
  });
  const views = new Map<string, number>();
  for (const c of clips) views.set(keyOf(c.channel), (views.get(keyOf(c.channel)) ?? 0) + c.views);
  const king = [...views.entries()].sort((a, b) => b[1] - a[1])[0];
  if (king && king[1] >= CLIP_KING_MIN_VIEWS) give(king[0], "clipking");

  const n = await insert(grants);
  await prisma.badgeRun.create({ data: { period } });
  return `mėnuo ${period}: išdalinta ${n} ženkliukų`;
}

async function run() {
  try {
    const now = new Date();
    const added = await permanent(now);
    const month = await monthly(now);
    const note = `nauji: ${added}; ${month}`;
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
