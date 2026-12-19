// Pikseliniai ženkliukai: piešiami ant <canvas>, animacija – bendras laikrodis (žr. PixelBadge.tsx)
// Čia tik duomenys ir piešimas, be React.

export type PixelDef = { text: string; pal: string; icon: string; fx: "bob" | "flicker" | "pulse"; rarity: "common" | "rare" | "epic" | "legend" };

export const PIXEL: Record<string, PixelDef> = {
  top1: { text: "MĖNESIO TOP 1", pal: "gold", icon: "trophy", fx: "flicker", rarity: "legend" },
  top2: { text: "MĖNESIO TOP 2", pal: "silver", icon: "trophy", fx: "flicker", rarity: "epic" },
  top3: { text: "MĖNESIO TOP 3", pal: "bronze", icon: "trophy", fx: "bob", rarity: "epic" },
  top10: { text: "MĖNESIO TOP 10", pal: "cyan", icon: "trophy", fx: "bob", rarity: "rare" },
  rising1: { text: "MĖNESIO AUGIMAS", pal: "green", icon: "arrow", fx: "bob", rarity: "epic" },
  week1: { text: "SAVAITĖS TOP 1", pal: "pink", icon: "trophy", fx: "flicker", rarity: "epic" },
  week2: { text: "SAVAITĖS TOP 2", pal: "cyan", icon: "trophy", fx: "bob", rarity: "rare" },
  week3: { text: "SAVAITĖS TOP 3", pal: "green", icon: "trophy", fx: "bob", rarity: "rare" },
  viewers25: { text: "25 ŽIŪROVAI", pal: "green", icon: "eye", fx: "bob", rarity: "common" },
  viewers50: { text: "50 ŽIŪROVŲ", pal: "cyan", icon: "eye", fx: "bob", rarity: "common" },
  viewers100: { text: "100 ŽIŪROVŲ", pal: "purple", icon: "eye", fx: "bob", rarity: "rare" },
  viewers250: { text: "250 ŽIŪROVŲ", pal: "pink", icon: "eye", fx: "bob", rarity: "rare" },
  viewers500: { text: "500 ŽIŪROVŲ", pal: "red", icon: "eye", fx: "flicker", rarity: "epic" },
  viewers1000: { text: "1000 ŽIŪROVŲ", pal: "gold", icon: "eye", fx: "flicker", rarity: "legend" },
  streak7: { text: "SERIJA 7 D.", pal: "gold", icon: "flame", fx: "flicker", rarity: "common" },
  streak14: { text: "SERIJA 14 D.", pal: "fire", icon: "flame", fx: "flicker", rarity: "rare" },
  streak30: { text: "SERIJA 30 D.", pal: "fire", icon: "flame", fx: "flicker", rarity: "epic" },
  streak100: { text: "SERIJA 100 D.", pal: "red", icon: "flame", fx: "flicker", rarity: "legend" },
  weekend: { text: "SAVAITGALIS", pal: "purple", icon: "moon", fx: "bob", rarity: "common" },
  visur: { text: "VISUR", pal: "rainbow", icon: "globe", fx: "bob", rarity: "epic" },
  veteran: { text: "VETERANAS", pal: "purple", icon: "chevron", fx: "bob", rarity: "rare" },
  vip: { text: "VIP RĖMĖJAS", pal: "white", icon: "heart", fx: "pulse", rarity: "rare" },
  yearbest: { text: "METŲ STREAMERIS", pal: "gold", icon: "crown", fx: "flicker", rarity: "legend" },
  clipking: { text: "KLIPŲ KARALIUS", pal: "purple", icon: "film", fx: "bob", rarity: "rare" },
};

type Cols = { a: string; b: string; c: string };
const PALS: Record<string, [string, string, string]> = {
  gold: ["#f0b400", "#7a5a00", "#ffdd66"], silver: ["#9aa7bd", "#46506a", "#dfe8f7"], bronze: ["#d4772a", "#6e3410", "#ffb27a"],
  cyan: ["#1aa8d8", "#0b4a6e", "#7be6ff"], green: ["#1f9d5c", "#0d4d2d", "#5fe39a"], pink: ["#e5337a", "#7a1240", "#ff86b6"],
  purple: ["#8a46e0", "#40187f", "#c79bff"], fire: ["#f0701c", "#7a2008", "#ffb347"], red: ["#d9342b", "#6e100c", "#ff8a80"],
  rainbow: ["#e5337a", "#7a1240", "#ff86b6"], white: ["#2b7fe0", "#133e78", "#74b4ff"],
};
const IC: Record<string, Cols> = {
  gold: { a: "#ffe27a", b: "#8a5a00", c: "#fff8d0" }, silver: { a: "#eef3ff", b: "#46506a", c: "#ffffff" }, bronze: { a: "#ffd0a0", b: "#6e3410", c: "#ffffff" },
  cyan: { a: "#c9f6ff", b: "#0b4a6e", c: "#ffffff" }, green: { a: "#a8f5c8", b: "#0d4d2d", c: "#ffffff" }, pink: { a: "#ffd0e4", b: "#7a1240", c: "#ffffff" },
  purple: { a: "#e6d2ff", b: "#40187f", c: "#ffffff" }, fire: { a: "#ffd27a", b: "#a01a08", c: "#fff2b0" }, red: { a: "#ffd0c8", b: "#6e100c", c: "#ffffff" },
  rainbow: { a: "#ffffff", b: "#2a1a6a", c: "#ffffff" }, white: { a: "#ff6b81", b: "#a01030", c: "#ffd0d8" },
};

// 8x8 ikonos: a=pagrindinė, b=tamsi, c=šviesi, w=balta
const ICON: Record<string, string[]> = {
  trophy: ["a.aaaa.a", "aaaaaaaa", "aaaaaaaa", ".aaaaaa.", "..aaaa..", "...aa...", "..aaaa..", "..bbbb.."],
  arrow: ["...aa...", "..aaaa..", ".aaaaaa.", "aaaaaaaa", "..aaaa..", "..aaaa..", "..aaaa..", "........"],
  eye: ["........", "..bbbb..", ".bwwwwb.", "bwwbbwwb", "bwwbbwwb", ".bwwwwb.", "..bbbb..", "........"],
  flame: ["....a...", "...aa...", "..aaa.a.", ".aacaaa.", ".aacaaa.", ".aaccaa.", "..aaaa..", "...aa..."],
  moon: ["..aaaa..", ".aaa....", "aaa.....", "aaa.....", "aaa.....", ".aaa...a", "..aaaaaa", "...aaaa."],
  globe: ["..bbbb..", ".baacab.", "baaaccab", "bcaaaaab", "baacaaab", "bacaaaab", ".baaaab.", "..bbbb.."],
  chevron: ["aa....aa", ".aa..aa.", "..aaaa..", "........", "aa....aa", ".aa..aa.", "..aaaa..", "........"],
  heart: [".aa..aa.", "acaaaaaa", "acaaaaaa", "aaaaaaaa", ".aaaaaa.", "..aaaa..", "...aa...", "........"],
  crown: ["a..aa..a", "aa.aa.aa", "aaaaaaaa", "abaaaaba", "aaaaaaaa", "bbbbbbbb", "........", "........"],
  film: ["bbbbbbbb", "bwbaabwb", "bbbaabbb", "bwbaabwb", "bbbaabbb", "bwbaabwb", "bbbbbbbb", "........"],
};

// 5x7 pikselinis šriftas (su lietuviškomis raidėmis)
const F: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."], D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"], G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."], K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"], M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"], O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."], R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."], T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], V: ["#...#", "#...#", "#...#", ".#.#.", ".#.#.", "..#..", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"], X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."], Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."], "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"], "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."], "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."], "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."], "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."], " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};
const ACC: Record<string, [string, "caron" | "dot" | "mac" | "og"]> = {
  "Č": ["C", "caron"], "Š": ["S", "caron"], "Ž": ["Z", "caron"], "Ė": ["E", "dot"], "Ū": ["U", "mac"],
  "Ą": ["A", "og"], "Ę": ["E", "og"], "Į": ["I", "og"], "Ų": ["U", "og"],
};

export const PH = 14; // ženkliuko aukštis pikseliais
const ICW = 14;
const textW = (t: string) => t.length * 6 - 1;
export const pixelWidth = (code: string): number => {
  const d = PIXEL[code];
  return d ? ICW + 3 + textW(d.text) + 3 : 0;
};

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.floor(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function hsl(h: number, s: number, l: number): string {
  const S = s / 100, L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
}

export type Spark = { x: number; y: number; l: number };
export type PixelState = { sp: Spark[]; seed: number };
export const newState = (seed: number): PixelState => ({ sp: [], seed });

function rnd(st: PixelState): number {
  st.seed = (st.seed * 9301 + 49297) % 233280;
  return st.seed / 233280;
}

/** Nupiešia vieną kadrą (t – sekundės). Kanvas turi būti pixelWidth(code) x PH dydžio. */
export function drawPixelBadge(cx: CanvasRenderingContext2D, code: string, t: number, st: PixelState): void {
  const d = PIXEL[code];
  if (!d) return;
  const W = pixelWidth(code);
  const H = PH;
  const base = PALS[d.pal] ?? PALS.gold;
  let main = base[0], dark = base[1], light = base[2];
  let ic: Cols = IC[d.pal] ?? IC.gold;
  if (d.pal === "rainbow") {
    const h = (t * 10) % 360;
    main = hsl(h, 70, 50); dark = hsl(h, 65, 24); light = hsl(h, 85, 70);
    ic = { a: "#ffffff", b: dark, c: "#ffffff" };
  }
  const shadow = shade(dark, 0.55);
  const px = (x: number, y: number, c: string) => { cx.fillStyle = c; cx.fillRect(x, y, 1, 1); };
  cx.clearRect(0, 0, W, H);
  cx.fillStyle = "#0c0a14"; cx.fillRect(1, 0, W - 2, H); cx.fillRect(0, 1, W, H - 2);
  cx.fillStyle = main; cx.fillRect(1, 1, W - 2, H - 2);
  cx.fillStyle = light; cx.fillRect(2, 1, W - 4, 1);
  cx.fillStyle = dark; cx.fillRect(1, H - 3, W - 2, 2);
  cx.fillStyle = dark; cx.fillRect(1, 1, ICW - 1, H - 2);
  cx.fillStyle = shade(dark, 0.7); cx.fillRect(ICW - 1, 1, 1, H - 2);
  cx.fillStyle = light; cx.fillRect(2, 1, ICW - 3, 1);
  // ikona
  const by = d.fx === "bob" && Math.floor(t * 0.7) % 2 !== 0 ? -1 : 0;
  const flick = Math.floor(t * 1.1) % 2 === 0;
  const bm = ICON[d.icon] ?? ICON.crown;
  for (let y = 0; y < 8; y++) {
    const row = bm[y] ?? "";
    for (let x = 0; x < 8; x++) {
      const ch = row.charAt(x);
      if (ch === "." || ch === "") continue;
      let col = ch === "w" ? "#fff" : ch === "b" ? ic.b : ch === "c" ? ic.c : ic.a;
      if (d.fx === "flicker" && ch === "c" && flick) col = "#ffffff";
      if (d.fx === "flicker" && d.icon === "flame" && ch === "a" && flick) col = "#ffd27a";
      if (d.fx === "pulse" && ch === "a" && Math.floor(t * 0.9) % 2 === 0) col = "#ff93a3";
      const yy = 3 + y + by;
      if (yy < 1 || yy > H - 2) continue;
      px(3 + x, yy, col);
    }
  }
  // tekstas
  const pulse = d.fx === "pulse" && Math.floor(t * 0.9) % 2 === 0;
  const white = pulse ? "#fff4c2" : "#ffffff";
  let x = ICW + 2;
  const dy = 4;
  for (const ch of d.text) {
    const a = ACC[ch];
    const g = F[a ? a[0] : ch] ?? F.I;
    const acc = a ? a[1] : null;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r]?.charAt(c) === "#") px(x + c + 1, dy + r + 1, shadow);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r]?.charAt(c) === "#") px(x + c, dy + r, white);
    const A = (ax: number, ay: number) => { px(x + ax + 1, ay + 1, shadow); px(x + ax, ay, "#ffffff"); };
    if (acc === "caron") { A(1, dy - 2); A(3, dy - 2); A(2, dy - 1); }
    if (acc === "dot") A(2, dy - 2);
    if (acc === "mac") { A(1, dy - 2); A(2, dy - 2); A(3, dy - 2); }
    if (acc === "og") A(3, dy + 7);
    x += 6;
  }
  // blizgesio juosta
  const period = 16;
  const ph = ((t + (st.seed % 1000) * 0.016) % period) / period;
  const sx = Math.floor(-8 + (ph / 0.6) * (W + 12));
  if (ph < 0.6) {
    for (let y = 1; y < H - 1; y++) {
      const xx = sx + Math.floor((H - y) * 0.9);
      cx.fillStyle = "rgba(255,255,255,.38)"; cx.fillRect(xx, y, 2, 1);
      cx.fillStyle = "rgba(255,255,255,.18)"; cx.fillRect(xx + 2, y, 2, 1);
    }
  }
  // kibirkštys (retesni – daugiau)
  const leg = d.rarity === "legend", epic = d.rarity === "epic";
  if (rnd(st) < (leg ? 0.04 : epic ? 0.025 : 0.015) && st.sp.length < (leg ? 5 : 3)) {
    st.sp.push({ x: 2 + Math.floor(rnd(st) * (W - 4)), y: 1 + Math.floor(rnd(st) * (H - 2)), l: 0 });
  }
  for (let i = st.sp.length - 1; i >= 0; i--) {
    const s = st.sp[i];
    if (!s) continue;
    s.l += 0.25;
    if (s.l > 16) { st.sp.splice(i, 1); continue; }
    const al = s.l < 8 ? s.l / 8 : (16 - s.l) / 8;
    cx.fillStyle = `rgba(255,255,255,${(al * 0.95).toFixed(2)})`;
    cx.fillRect(s.x, s.y, 1, 1);
    if (s.l > 3 && s.l < 13) { cx.fillRect(s.x - 1, s.y, 1, 1); cx.fillRect(s.x + 1, s.y, 1, 1); cx.fillRect(s.x, s.y - 1, 1, 1); cx.fillRect(s.x, s.y + 1, 1, 1); }
  }
  cx.clearRect(0, 0, 1, 1); cx.clearRect(W - 1, 0, 1, 1); cx.clearRect(0, H - 1, 1, 1); cx.clearRect(W - 1, H - 1, 1, 1);
}
