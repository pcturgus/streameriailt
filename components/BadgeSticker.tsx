"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { BADGES, BADGE_ORDER, RARITY_LABEL, durationText, pickInfos, scopeText, type BadgeInfo, type Design } from "@/lib/badges";

const PAL: Record<string, { f: string[]; o: string }> = {
  gold: { f: ["#fff7b0", "#ffd23a", "#ff9d00"], o: "#c25a00" },
  silver: { f: ["#ffffff", "#cfe3ff", "#8fa9d6"], o: "#3d56a0" },
  bronze: { f: ["#ffe0b8", "#ff9f55", "#d4561a"], o: "#7a2a08" },
  green: { f: ["#e6ff8a", "#5cf06b", "#10b04a"], o: "#0a6a2e" },
  cyan: { f: ["#d9fbff", "#53e0ff", "#1a8fe8"], o: "#0b4a9a" },
  pink: { f: ["#ffe0f4", "#ff7ad1", "#d02a9a"], o: "#7a1060" },
  purple: { f: ["#f0d8ff", "#b56cff", "#6b2bd8"], o: "#3a128a" },
  fire: { f: ["#fff3a0", "#ff9a1f", "#e02a10"], o: "#6a0818" },
  red: { f: ["#ffd0a0", "#ff5a3a", "#c4122a"], o: "#6a0818" },
  white: { f: ["#ffffff", "#f2f2f8", "#c9cbe0"], o: "#2b2f8a" },
  night: { f: ["#d3dcff", "#7a90ff", "#3a2fb0"], o: "#14126a" },
  rainbow: { f: ["#ff7ad1", "#ffd23a", "#5cf06b", "#53e0ff", "#b56cff"], o: "#2a1a6a" },
};
const FLAME = "M0 0C-11 -12 -9 -26 -1 -38C0 -27 12 -22 10 -8C9 -3 5 0 0 0Z";
const HEART = "M100 118C28 74 4 46 26 20C46 -2 80 8 100 32C120 8 154 -2 174 20C196 46 172 74 100 118Z";
const SPARK = "M0-7C1-2 2-1 7 0C2 1 1 2 0 7C-1 2 -2 1 -7 0C-2-1 -1-2 0-7Z";
const H = 124;

function bgFlames(id: string) {
  const pos = [[34, 66, 1, -14], [62, 60, 1.15, -6], [100, 56, 1.5, 0], [138, 60, 1.15, 6], [166, 66, 1, 14]];
  return pos.map((p, i) =>
    `<g transform="translate(${p[0]} ${p[1]}) rotate(${p[3]}) scale(${p[2]})"><path class="bs-fx" style="--d:-${(i * 0.17).toFixed(2)}s" d="${FLAME}" fill="url(#${id}f)" stroke="#07060f" stroke-width="3" stroke-linejoin="round"/>` +
    `<path class="bs-fx" style="--d:-${(i * 0.17).toFixed(2)}s" d="${FLAME}" fill="#fff08a" transform="scale(.5)"/></g>`).join("");
}
const bgHeart = (id: string) =>
  `<path d="${HEART}" fill="#07060f" stroke="#07060f" stroke-width="12" stroke-linejoin="round"/>` +
  `<path d="${HEART}" fill="url(#${id}h)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>` +
  `<ellipse cx="54" cy="34" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-30 54 34)"/>`;
const bgMoon = () => `<path d="M168 8A24 24 0 1 0 188 42A19 19 0 1 1 168 8Z" fill="#ffe9a0" stroke="#07060f" stroke-width="3" stroke-linejoin="round"/>`;
const sparkles = (list: [number, number, number][]) =>
  list.map((s, i) => `<g transform="translate(${s[0]} ${s[1]}) scale(${s[2]})"><path class="bs-sp bs-sp${(i % 3) + 1}" d="${SPARK}" fill="#fff"/></g>`).join("");
function platIcons() {
  const y = 94, st = ' stroke="#07060f" stroke-width="2.5"';
  return `<g transform="translate(52 ${y})"><rect width="24" height="24" rx="6" fill="#53fc18"${st}/><path d="M7.5 5h3.4v5l4-5h4.2l-5 6 5.4 8h-4.2l-3.4-5v5H7.5z" fill="#07060f"/></g>` +
    `<g transform="translate(88 ${y})"><rect width="24" height="24" rx="6" fill="#ff1a1a"${st}/><path d="M9.8 7.2v9.6l8-4.8z" fill="#fff"/></g>` +
    `<g transform="translate(124 ${y})"><rect width="24" height="24" rx="6" fill="#9146ff"${st}/><path d="M6 5h13v9l-4 4h-3l-2 2v-2H6z" fill="#fff"/><path d="M11 8.2v4M15 8.2v4" stroke="#9146ff" stroke-width="1.8" stroke-linecap="round"/></g>`;
}

// SVG tekstas sudaromas iš mūsų pačių apibrėžimų (lib/badges.ts), vartotojo duomenų čia nėra
function svgInner(id: string, d: Design) {
  const pal = PAL[d.p] ?? PAL.gold;
  const grad =
    `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">${pal.f.map((c, i) => `<stop offset="${(i / (pal.f.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("")}</linearGradient>` +
    `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb01f"/><stop offset="1" stop-color="#e5251a"/></linearGradient>` +
    `<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9ee0"/><stop offset="1" stop-color="#e0309c"/></linearGradient>` +
    `<linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const text = d.l.map((l) =>
    `<text x="100" y="${l.y}" font-family="Lilita One, Impact, sans-serif" font-size="${l.s}" textLength="${l.w}" lengthAdjust="spacingAndGlyphs" text-anchor="middle">${l.t}</text>`).join("");
  const skew = d.skew ? ' transform="translate(13 0) skewX(-8)"' : "";
  const bg = d.bg === "flames" ? bgFlames(id) : d.bg === "heart" ? bgHeart(id) : d.bg === "moon" ? bgMoon() : "";
  const u = (extra: string) => `<use href="#${id}t" ${extra}/>`;
  const inner =
    bg + `<g${skew}>` +
    u('fill="#07060f" stroke="#07060f" stroke-width="15" stroke-linejoin="round"') +
    u(`fill="${pal.o}" stroke="${pal.o}" stroke-width="9" stroke-linejoin="round"`) +
    u(`fill="${pal.f[pal.f.length - 1]}" stroke="${pal.f[pal.f.length - 1]}" stroke-width="2" transform="translate(0 3)"`) +
    u(`fill="url(#${id}g)"`) +
    `<clipPath id="${id}c"><use href="#${id}t"/></clipPath><g clip-path="url(#${id}c)"><rect class="bs-sw" x="-60" y="0" width="34" height="${H}" fill="url(#${id}s)"/></g></g>` +
    (d.plat ? platIcons() : "") + sparkles(d.sp ?? [[12, 24, 1], [188, 100, 1.2], [180, 16, 0.8]]);
  const anim = d.a === "glw" ? "bs-wob" : `bs-${d.a}`;
  return `<defs>${grad}<g id="${id}t">${text}</g></defs><g class="bs-g1 ${anim}">${inner}</g>`;
}

export function BadgeSticker({ code, w = 80 }: { code: string; w?: number }) {
  const raw = useId();
  const def = BADGES[code];
  const html = useMemo(() => {
    if (!def) return "";
    const id = "bs" + raw.replace(/[^a-zA-Z0-9]/g, "");
    return svgInner(id, def.design);
  }, [def, raw]);
  if (!def) return null;
  const seed = [...raw].reduce((a, c) => a + c.charCodeAt(0), 0);
  const glow = def.design.a === "glw" ? " bs-glw" : "";
  return (
    <svg
      className={"bs-b" + glow}
      viewBox={`0 0 200 ${H}`}
      width={w}
      height={(w * H) / 200}
      role="img"
      aria-label={def.name}
      style={{ "--d": `-${((seed % 26) / 10).toFixed(1)}s`, "--g": (PAL[def.design.p] ?? PAL.gold).o } as CSSProperties}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const RAR_CLS: Record<string, string> = { common: "text-slate-300", rare: "text-sky-300", epic: "text-purple-300", legend: "text-amber-300" };

// Užvedus pelę (arba paspaudus telefone) ženkliukas gerokai padidėja ir šalia parodoma, už ką, už kokį laikotarpį ir kiek laiko jis bus
function BadgeHover({ info, children }: { info: BadgeInfo; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const def = BADGES[info.code];
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const below = r.top < 230;
    setPos({ x: Math.min(Math.max(r.left + r.width / 2, 160), window.innerWidth - 160), y: below ? r.bottom + 22 : r.top - 22, below });
  };
  const hide = () => setPos(null);
  useEffect(() => {
    if (!pos) return;
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [pos]);
  const scope = scopeText(info);
  return (
    <span ref={ref} tabIndex={0} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={() => (pos ? hide() : show())} className="relative inline-flex outline-none hover:z-10 focus:z-10">
      {children}
      {pos && createPortal(
        <span role="tooltip" style={{ position: "fixed", left: pos.x, top: pos.y, transform: `translate(-50%, ${pos.below ? "0" : "-100%"})` }}
          className="z-[100] pointer-events-none block w-72 rounded-xl border border-slate-600 bg-slate-950/95 px-4 py-3.5 text-left shadow-2xl">
          <span className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-white">{def.name}</span>
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${RAR_CLS[def.rarity]}`}>{RARITY_LABEL[def.rarity]}</span>
          </span>
          <span className="mt-1.5 block text-xs leading-snug text-slate-300">{def.how}</span>
          <span className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-slate-800 pt-2.5 text-[11px]">
            {scope && (<><span className="text-slate-500">Laikotarpis</span><span className="text-slate-200">{scope}</span></>)}
            <span className="text-slate-500">Kiek laiko</span><span className="text-slate-200">{durationText(info)}</span>
          </span>
        </span>,
        document.body
      )}
    </span>
  );
}

// Eilutė ženkliukų (gyvose kortelėse prie vardo)
export default function BadgeRow({ items, w = 64, max = 2, className = "" }: { items: BadgeInfo[]; w?: number; max?: number; className?: string }) {
  const picked = pickInfos(items, max);
  if (!picked.length) return null;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {picked.map((i) => (
        <BadgeHover key={i.code} info={i}>
          <BadgeSticker code={i.code} w={w} />
        </BadgeHover>
      ))}
    </span>
  );
}

// Visi kanalo ženkliukai su paaiškinimais (kanalo puslapyje)
export function BadgeGrid({ items }: { items: BadgeInfo[] }) {
  const all = pickInfos(items, 50).sort((a, b) => BADGE_ORDER.indexOf(a.code) - BADGE_ORDER.indexOf(b.code));
  if (!all.length) return null;
  return (
    <div className="mt-6 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
      <h2 className="text-sm font-semibold text-white mb-3">Ženkliukai</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {all.map((i) => {
          const d = BADGES[i.code];
          const scope = scopeText(i);
          return (
            <div key={i.code} className="flex flex-col items-center gap-1.5 rounded-lg bg-black/50 border border-slate-800 px-2 py-3 text-center">
              <BadgeSticker code={i.code} w={110} />
              <span className="text-[11px] font-semibold text-slate-200">{d.name}</span>
              <span className="text-[10px] text-slate-500">{RARITY_LABEL[d.rarity]}</span>
              <span className="text-[10px] text-slate-400 leading-snug">{d.how}</span>
              {scope && <span className="text-[10px] text-slate-500">{scope}</span>}
              <span className="text-[10px] text-slate-500">{durationText(i)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
