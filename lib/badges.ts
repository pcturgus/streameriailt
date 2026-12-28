// Ženkliukų apibrėžimai: pavadinimai, aprašymai, retumas ir lipduko piešinys.
// Failas be priklausomybių, todėl jį galima naudoti ir serveryje, ir naršyklėje.

export type Rarity = "common" | "rare" | "epic" | "legend";
export type Anim = "bnc" | "wob" | "shk" | "beat" | "glw";
export type Line = { t: string; s: number; y: number; w: number };
export type Design = {
  p: string; // paletės raktas (žr. components/BadgeSticker.tsx)
  a: Anim;
  bg?: "flames" | "heart" | "moon";
  plat?: boolean; // po užrašu rodomi Kick, YouTube ir Twitch ženkleliai
  skew?: boolean;
  l: Line[];
  sp?: [number, number, number][];
};
export type BadgeDef = {
  code: string;
  name: string;
  how: string;
  rarity: Rarity;
  scope?: string; // už kokį laikotarpį skiriamas (mėnesio ženkliukams laikotarpis imamas iš įrašo)
  monthly?: boolean; // skiriamas mėnesio pabaigoje ir galioja iki kito mėnesio pabaigos
  weekly?: boolean; // skiriamas pirmadienį už praėjusią savaitę ir galioja vieną savaitę
  live?: boolean; // tikrinamas kas valandą: galioja, kol žmogus atitinka sąlygą
  manual?: boolean; // skiria adminas
  design: Design;
};

const L = (t: string, s: number, y: number, w?: number): Line => ({ t, s, y, w: w ?? Math.min(176, Math.round(0.52 * s * t.length)) });
const SP_CORNERS: [number, number, number][] = [[14, 30, 1.2], [186, 28, 1], [170, 104, 0.9]];
const HEART_SP: [number, number, number][] = [[14, 16, 1], [188, 20, 1], [100, 8, 0.8]];

const defs: BadgeDef[] = [
  // Mėnesio reitingas
  { code: "top1", name: "Mėnesio TOP 1", rarity: "legend", monthly: true, how: "Užėmė 1 vietą praėjusio mėnesio bendrame reitinge.",
    design: { p: "gold", a: "bnc", bg: "flames", l: [L("MĖNESIO", 26, 48, 150), L("TOP 1", 60, 104, 150)] } },
  { code: "top2", name: "Mėnesio TOP 2", rarity: "epic", monthly: true, how: "Užėmė 2 vietą praėjusio mėnesio reitinge.",
    design: { p: "silver", a: "glw", l: [L("MĖNESIO", 26, 42, 150), L("TOP 2", 60, 98, 150)] } },
  { code: "top3", name: "Mėnesio TOP 3", rarity: "epic", monthly: true, how: "Užėmė 3 vietą praėjusio mėnesio reitinge.",
    design: { p: "bronze", a: "wob", l: [L("MĖNESIO", 26, 42, 150), L("TOP 3", 60, 98, 150)] } },
  { code: "top10", name: "Mėnesio TOP 10", rarity: "rare", monthly: true, how: "Pateko į praėjusio mėnesio pirmą dešimtuką (4–10 vietos).",
    design: { p: "cyan", a: "bnc", l: [L("MĖNESIO", 26, 42, 150), L("TOP 10", 60, 98, 170)] } },
  { code: "rising1", name: "Mėnesio augimas", rarity: "epic", monthly: true, how: "Didžiausias žiūrovų augimas: „Kylančių“ sąrašo pirma vieta mėnesio pabaigoje.",
    design: { p: "green", a: "bnc", l: [L("KYLA!", 70, 90, 160)], sp: SP_CORNERS } },

  // Savaitės reitingas
  { code: "week1", name: "Savaitės TOP 1", rarity: "epic", weekly: true, how: "Užėmė 1 vietą praėjusios savaitės reitinge.",
    design: { p: "pink", a: "bnc", l: [L("SAVAITĖS", 26, 42, 140), L("TOP 1", 60, 98, 150)] } },
  { code: "week2", name: "Savaitės TOP 2", rarity: "rare", weekly: true, how: "Užėmė 2 vietą praėjusios savaitės reitinge.",
    design: { p: "cyan", a: "wob", l: [L("SAVAITĖS", 26, 42, 140), L("TOP 2", 60, 98, 150)] } },
  { code: "week3", name: "Savaitės TOP 3", rarity: "rare", weekly: true, how: "Užėmė 3 vietą praėjusios savaitės reitinge.",
    design: { p: "green", a: "wob", l: [L("SAVAITĖS", 26, 42, 140), L("TOP 3", 60, 98, 150)] } },

  // Žiūrovų etapai
  { code: "viewers25", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "25 žiūrovai", rarity: "common", how: "Vidutiniškai bent 25 žiūrovai per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "green", a: "wob", l: [L("25", 66, 72, 90), L("ŽIŪROVAI", 28, 106, 150)] } },
  { code: "viewers50", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "50 žiūrovų", rarity: "common", how: "Vidutiniškai bent 50 žiūrovų per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "cyan", a: "wob", l: [L("50", 66, 72, 90), L("ŽIŪROVŲ", 30, 106, 150)] } },
  { code: "viewers100", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "100 žiūrovų", rarity: "rare", how: "Vidutiniškai bent 100 žiūrovų per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "purple", a: "bnc", l: [L("100", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers250", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "250 žiūrovų", rarity: "rare", how: "Vidutiniškai bent 250 žiūrovų per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "pink", a: "bnc", l: [L("250", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers500", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "500 žiūrovų", rarity: "epic", how: "Vidutiniškai bent 500 žiūrovų per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "red", a: "glw", l: [L("500", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers1000", live: true, scope: "Vidurkis per paskutines 30 dienų", name: "1000 žiūrovų", rarity: "legend", how: "Vidutiniškai bent 1000 žiūrovų per 30 dienų. Pasikeitus vidurkiui, ženkliukas keičiasi.",
    design: { p: "gold", a: "glw", bg: "flames", l: [L("1000", 56, 80, 130), L("ŽIŪROVŲ", 28, 112, 140)] } },

  // Pastovumas ir įpročiai
  { code: "streak7", live: true, scope: "Dienos iš eilės", name: "Serija 7 d.", rarity: "common", how: "Dabartinė serija: bent 7 dienas iš eilės po valandą. Praleidus dieną ženkliukas dingsta.",
    design: { p: "gold", a: "wob", l: [L("SERIJA", 26, 48, 140), L("7 D.", 60, 104, 120)] } },
  { code: "streak14", live: true, scope: "Dienos iš eilės", name: "Serija 14 d.", rarity: "rare", how: "Dabartinė serija: bent 14 dienas iš eilės po valandą. Praleidus dieną ženkliukas dingsta.",
    design: { p: "fire", a: "bnc", l: [L("SERIJA", 26, 48, 140), L("14 D.", 60, 104, 150)] } },
  { code: "streak30", live: true, scope: "Dienos iš eilės", name: "Serija 30 d.", rarity: "epic", how: "Dabartinė serija: bent 30 dienas iš eilės po valandą. Praleidus dieną ženkliukas dingsta.",
    design: { p: "fire", a: "glw", bg: "flames", l: [L("SERIJA", 26, 48, 140), L("30 D.", 60, 104, 150)] } },
  { code: "streak100", live: true, scope: "Dienos iš eilės", name: "Serija 100 d.", rarity: "legend", how: "Dabartinė serija: bent 100 dienas iš eilės po valandą. Praleidus dieną ženkliukas dingsta.",
    design: { p: "red", a: "glw", bg: "flames", l: [L("SERIJA", 26, 48, 140), L("100 D.", 60, 104, 160)] } },
  { code: "weekend", live: true, scope: "Paskutiniai 4 savaitgaliai", name: "Savaitgalis", rarity: "common", how: "Streamino kiekvieną savaitgalį per paskutines 4 savaites. Praleidus savaitgalį dingsta.",
    design: { p: "purple", a: "wob", l: [L("SAVAITGALIS", 32, 74, 176)] } },

  // Platformos ir bendruomenė
  { code: "visur", live: true, scope: "Dabartinė būsena (trys platformos)", name: "Visur", rarity: "epic", how: "Streamina bent trijose platformose: Kick, YouTube ir Twitch. Dingsta, jei vienas kanalas nebelieka svetainėje.",
    design: { p: "rainbow", a: "bnc", plat: true, l: [L("VISUR", 56, 76, 150)] } },
  { code: "veteran", live: true, scope: "Nuo prisijungimo prie svetainės", name: "Veteranas", rarity: "rare", how: "Kanalas svetainėje jau bent 6 mėnesius ir aktyvus. Dingsta, jei 30 dienų nestreamina.",
    design: { p: "purple", a: "wob", l: [L("VETERANAS", 40, 76, 178)] } },
  { code: "vip", scope: "Kol galioja VIP vieta", name: "VIP rėmėjas", rarity: "rare", how: "Turi aktyvią VIP vietą. Dingsta, kai VIP laikas pasibaigia.",
    design: { p: "white", a: "beat", bg: "heart", l: [L("VIP", 48, 66, 96), L("RĖMĖJAS", 19, 90, 86)], sp: HEART_SP } },

  // Ypatingi
  { code: "record", live: true, scope: "Visų laikų rekordas tarp visų kanalų", name: "Visų laikų rekordas", rarity: "legend", how: "Didžiausias žiūrovų pikas per visą svetainės istoriją tarp visų kanalų. Turi tik vienas kanalas; kai rekordą pagerina kitas (bent 5 %), ženkliukas pereina jam.",
    design: { p: "gold", a: "glw", bg: "flames", l: [L("REKORDAS", 30, 70, 160)] } },
  { code: "yearbest", scope: "Kalendoriniai metai", name: "Metų streameris", rarity: "legend", manual: true, how: "Metų pabaigoje adminas paskelbia geriausią streamerį. Vienas per metus.",
    design: { p: "gold", a: "glw", bg: "flames", l: [L("METŲ", 30, 48, 90), L("STREAMERIS", 34, 104, 176)] } },
  { code: "clipking", name: "Klipų karalius", rarity: "rare", monthly: true, how: "Jo klipai per mėnesį surinko daugiausia peržiūrų.",
    design: { p: "purple", a: "bnc", l: [L("KLIPŲ", 54, 66, 130), L("KARALIUS", 34, 104, 160)] } },
];

export const BADGES: Record<string, BadgeDef> = Object.fromEntries(defs.map((d) => [d.code, d]));
export const BADGE_ORDER: string[] = defs.map((d) => d.code);

export const RARITY_LABEL: Record<Rarity, string> = { common: "Dažnas", rare: "Retas", epic: "Epinis", legend: "Legendinis" };
const RARITY_WEIGHT: Record<Rarity, number> = { common: 1, rare: 2, epic: 3, legend: 4 };

// Šeimos: iš eilės einantys ženkliukai, rodomas tik aukščiausias (sąrašai nuo žemiausio iki aukščiausio)
const FAMILIES: string[][] = [
  ["top10", "top3", "top2", "top1"],
  ["viewers25", "viewers50", "viewers100", "viewers250", "viewers500", "viewers1000"],
  ["streak7", "streak14", "streak30", "streak100"],
  ["week3", "week2", "week1"],
];

// Palieka tik žinomus kodus, kiekvienos šeimos aukščiausią, išrikiuotus pagal retumą
export function pickBadges(codes: string[], max = 3): string[] {
  const set = new Set(codes.filter((c) => c in BADGES));
  for (const fam of FAMILIES) {
    const have = fam.filter((c) => set.has(c));
    for (const c of have.slice(0, -1)) set.delete(c);
  }
  return [...set]
    .sort((a, b) => RARITY_WEIGHT[BADGES[b].rarity] - RARITY_WEIGHT[BADGES[a].rarity] || BADGE_ORDER.indexOf(a) - BADGE_ORDER.indexOf(b))
    .slice(0, max);
}

// Ženkliukas su laikotarpiu ir galiojimu (taip jį grąžina API)
export type BadgeInfo = { code: string; period?: string; expiresAt?: string | null };

const MONTHS = ["sausis", "vasaris", "kovas", "balandis", "gegužė", "birželis", "liepa", "rugpjūtis", "rugsėjis", "spalis", "lapkritis", "gruodis"];

const DAY = 86_400_000;
const shortDate = (t: number) => new Date(t).toLocaleDateString("lt-LT", { month: "2-digit", day: "2-digit", timeZone: "UTC" });

// ISO savaitės pirmadienis ("2026-W49" -> Date)
export function isoWeekMonday(y: number, w: number): number {
  const jan4 = Date.UTC(y, 0, 4);
  const dow = (new Date(jan4).getUTCDay() + 6) % 7;
  return jan4 - dow * DAY + (w - 1) * 7 * DAY;
}

// Pirmadienio data (UTC, ms) -> "2026-W49"
export function isoWeekLabel(mondayMs: number): string {
  const thursday = new Date(mondayMs + 3 * DAY);
  const y = thursday.getUTCFullYear();
  const w = Math.floor((thursday.getTime() - Date.UTC(y, 0, 1)) / DAY / 7) + 1;
  return `${y}-W${String(w).padStart(2, "0")}`;
}

// "2026-11" -> "2026 m. lapkritis", "2026-W49" -> "2026 m. 49 sav. (11-30 – 12-06)"
export function periodLabel(period: string): string {
  const wk = /^(\d{4})-W(\d{2})$/.exec(period);
  if (wk) {
    const mon = isoWeekMonday(Number(wk[1]), Number(wk[2]));
    return `${wk[1]} m. ${Number(wk[2])} sav. (${shortDate(mon)} – ${shortDate(mon + 6 * DAY)})`;
  }
  const rec = /^rekordas:(\d+):(\d{4}-\d{2}-\d{2})$/.exec(period); // visų laikų rekordas: "rekordas:1240:2026-11-14"
  if (rec) return `${Number(rec[1]).toLocaleString("lt-LT")} žiūrovų (${rec[2]})`;
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  return m && MONTHS[Number(m[2]) - 1] ? `${m[1]} m. ${MONTHS[Number(m[2]) - 1]}` : period;
}
export const monthLabel = periodLabel;

// Už kokį laikotarpį skirtas ženkliukas
export function scopeText(info: BadgeInfo): string {
  if (info.period) return periodLabel(info.period);
  return BADGES[info.code]?.scope ?? "";
}

// Kiek laiko ženkliukas dar bus
export function durationText(info: BadgeInfo, now = Date.now()): string {
  if (!info.expiresAt) return BADGES[info.code]?.live ? "Kol atitinka sąlygą (tikrinama kas valandą)" : "Kol adminas nenuims";
  const t = new Date(info.expiresAt).getTime();
  const left = Math.ceil((t - now) / DAY);
  // Savaitės ir mėnesio ženkliukai baigiasi UTC vidurnaktį: rodome paskutinę galiojimo dieną, o ne pirmą dieną po jos
  const onBoundary = t % DAY === 0;
  const date = new Date(onBoundary ? t - 1 : t).toLocaleDateString("lt-LT", onBoundary ? { timeZone: "UTC" } : undefined);
  return left > 0 ? `Iki ${date} (liko ${left} d.)` : "Galiojimas baigėsi";
}

// pickBadges, bet išlaikant laikotarpį ir galiojimą
export function pickInfos(infos: BadgeInfo[], max = 3): BadgeInfo[] {
  const by = new Map<string, BadgeInfo>();
  for (const i of infos) {
    const cur = by.get(i.code);
    if (!cur || (cur.expiresAt && (!i.expiresAt || i.expiresAt > cur.expiresAt))) by.set(i.code, i);
  }
  return pickBadges([...by.keys()], max).map((c) => by.get(c)!);
}
