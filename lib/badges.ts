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
  monthly?: boolean; // skiriamas mėnesio pabaigoje ir galioja vieną mėnesį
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

  // Žiūrovų etapai
  { code: "viewers25", scope: "Vidurkis per paskutines 30 dienų", name: "25 žiūrovai", rarity: "common", how: "Vidutiniškai bent 25 žiūrovai per 30 dienų.",
    design: { p: "green", a: "wob", l: [L("25", 66, 72, 90), L("ŽIŪROVAI", 28, 106, 150)] } },
  { code: "viewers50", scope: "Vidurkis per paskutines 30 dienų", name: "50 žiūrovų", rarity: "common", how: "Vidutiniškai bent 50 žiūrovų per 30 dienų.",
    design: { p: "cyan", a: "wob", l: [L("50", 66, 72, 90), L("ŽIŪROVŲ", 30, 106, 150)] } },
  { code: "viewers100", scope: "Vidurkis per paskutines 30 dienų", name: "100 žiūrovų", rarity: "rare", how: "Vidutiniškai bent 100 žiūrovų per 30 dienų.",
    design: { p: "purple", a: "bnc", l: [L("100", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers250", scope: "Vidurkis per paskutines 30 dienų", name: "250 žiūrovų", rarity: "rare", how: "Vidutiniškai bent 250 žiūrovų per 30 dienų.",
    design: { p: "pink", a: "bnc", l: [L("250", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers500", scope: "Vidurkis per paskutines 30 dienų", name: "500 žiūrovų", rarity: "epic", how: "Vidutiniškai bent 500 žiūrovų per 30 dienų.",
    design: { p: "red", a: "glw", l: [L("500", 62, 70, 110), L("ŽIŪROVŲ", 32, 108, 150)] } },
  { code: "viewers1000", scope: "Vidurkis per paskutines 30 dienų", name: "1000 žiūrovų", rarity: "legend", how: "Vidutiniškai bent 1000 žiūrovų per 30 dienų.",
    design: { p: "gold", a: "glw", bg: "flames", l: [L("1000", 56, 80, 130), L("ŽIŪROVŲ", 28, 112, 140)] } },

  // Pastovumas ir įpročiai
  { code: "streak7", scope: "Dienos iš eilės", name: "Serija 7 d.", rarity: "common", how: "7 dienas iš eilės bent po valandą streamino.",
    design: { p: "gold", a: "wob", l: [L("SERIJA", 26, 48, 140), L("7 D.", 60, 104, 120)] } },
  { code: "streak14", scope: "Dienos iš eilės", name: "Serija 14 d.", rarity: "rare", how: "14 dienų iš eilės bent po valandą.",
    design: { p: "fire", a: "bnc", l: [L("SERIJA", 26, 48, 140), L("14 D.", 60, 104, 150)] } },
  { code: "streak30", scope: "Dienos iš eilės", name: "Serija 30 d.", rarity: "epic", how: "30 dienų iš eilės bent po valandą.",
    design: { p: "fire", a: "glw", bg: "flames", l: [L("SERIJA", 26, 48, 140), L("30 D.", 60, 104, 150)] } },
  { code: "streak100", scope: "Dienos iš eilės", name: "Serija 100 d.", rarity: "legend", how: "100 dienų iš eilės. Labai reta.",
    design: { p: "red", a: "glw", bg: "flames", l: [L("SERIJA", 26, 48, 140), L("100 D.", 60, 104, 160)] } },
  { code: "weekend", scope: "Paskutiniai 4 savaitgaliai", name: "Savaitgalis", rarity: "common", how: "Streamino kiekvieną savaitgalį per paskutines 4 savaites.",
    design: { p: "purple", a: "wob", l: [L("SAVAITGALIS", 32, 74, 176)] } },

  // Platformos ir bendruomenė
  { code: "visur", scope: "Dabartinė būsena (trys platformos)", name: "Visur", rarity: "epic", how: "Streamina bent trijose platformose: Kick, YouTube ir Twitch.",
    design: { p: "rainbow", a: "bnc", plat: true, l: [L("VISUR", 56, 76, 150)] } },
  { code: "veteran", scope: "Nuo prisijungimo prie svetainės", name: "Veteranas", rarity: "rare", how: "Kanalas svetainėje jau bent 6 mėnesius ir aktyvus.",
    design: { p: "purple", a: "wob", l: [L("VETERANAS", 40, 76, 178)] } },
  { code: "vip", scope: "Kol galioja VIP vieta", name: "VIP rėmėjas", rarity: "rare", how: "Turi aktyvią VIP vietą. Dingsta, kai VIP laikas pasibaigia.",
    design: { p: "white", a: "beat", bg: "heart", l: [L("VIP", 48, 66, 96), L("RĖMĖJAS", 19, 90, 86)], sp: HEART_SP } },

  // Ypatingi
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

// "2026-11" -> "2026 m. lapkritis"
export function monthLabel(period: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  return m && MONTHS[Number(m[2]) - 1] ? `${m[1]} m. ${MONTHS[Number(m[2]) - 1]}` : period;
}

// Už kokį laikotarpį skirtas ženkliukas
export function scopeText(info: BadgeInfo): string {
  const d = BADGES[info.code];
  if (info.period) return monthLabel(info.period);
  return d?.scope ?? "";
}

// Kiek laiko ženkliukas dar bus
export function durationText(info: BadgeInfo, now = Date.now()): string {
  if (!info.expiresAt) return "Lieka visam laikui";
  const t = new Date(info.expiresAt).getTime();
  const left = Math.ceil((t - now) / 86_400_000);
  const date = new Date(t).toLocaleDateString("lt-LT");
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
