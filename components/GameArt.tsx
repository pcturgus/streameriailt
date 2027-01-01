"use client";
import { useEffect, useId, useState } from "react";

// Bendras (visos svetainės) žaidimų viršelių kešas naršyklėje; serveris kešuoja savaitei
const artCache = new Map<string, string | null>();
// Keli komponentai paleidžiant puslapį prašo viršelių vienu metu – sujungiame į vieną (ar kelias po 24) užklausą
const queued = new Set<string>();
const inflight = new Set<string>();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  const need = [...queued];
  queued.clear();
  for (let i = 0; i < need.length; i += 24) {
    const chunk = need.slice(i, i + 24);
    for (const n of chunk) inflight.add(n);
    try {
      const r = await fetch(`/api/game-art?names=${encodeURIComponent(chunk.join("|"))}`);
      if (r.ok) {
        const j = (await r.json()) as { art?: Record<string, string | null> };
        for (const n of chunk) if (j.art && n in j.art) artCache.set(n, j.art[n]);
      }
    } catch { /* laikina klaida – bandysime vėl kitą kartą */ }
    for (const n of chunk) inflight.delete(n);
    listeners.forEach((l) => l());
  }
}

function request(names: string[]) {
  let added = false;
  for (const n of names) {
    if (n && !artCache.has(n) && !inflight.has(n) && !queued.has(n)) { queued.add(n); added = true; }
  }
  if (added && !timer) timer = setTimeout(flush, 40);
}

/** Grąžina funkciją pavadinimas -> viršelio URL (null, kol neįkelta arba nerasta). Klausia /api/game-art po ≤24 pavadinimus. */
export function useGameArt(names: (string | null | undefined)[]): (name: string | null | undefined) => string | null {
  const key = [...new Set(names.map((n) => (n ?? "").trim()).filter((n) => n && n !== "Kita"))].sort().join("|");
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((x) => x + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  useEffect(() => { request(key ? key.split("|") : []); }, [key]);
  return (n) => (n ? artCache.get(n.trim()) ?? null : null);
}

/* Kategorijos piktograma pagal žaidimo pavadinimą */
const CAT_EMOJI: [RegExp, string][] = [
  [/just chatting|pokalb|chat/i, "💬"], [/counter|cs2|cs:?go/i, "🔫"], [/valorant/i, "🎯"], [/fortnite/i, "🪂"],
  [/gta|grand theft/i, "🚗"], [/minecraft/i, "⛏️"], [/league of legends|lol\b/i, "🧙"], [/dota/i, "🛡️"],
  [/rust/i, "🪓"], [/apex|pubg|warzone|call of duty|battlefield/i, "🎖️"], [/slots|casino|poker|gambl/i, "🎰"],
  [/music|muzik|dj/i, "🎵"], [/irl|travel|kelion/i, "🌍"], [/sport|fifa|ea sports fc|nba|nhl|football|krepš/i, "⚽"],
  [/racing|f1|assetto|forza|iracing|euro truck/i, "🏎️"], [/horror|phasmo|dead by/i, "👻"], [/art|piešim|creative/i, "🎨"],
  [/talk|podcast/i, "🎙️"], [/world of warcraft|wow\b|rpg|elden|souls|diablo|path of exile/i, "⚔️"], [/kita|other/i, "🎮"],
];
function catEmoji(name: string) {
  for (const [re, e] of CAT_EMOJI) if (re.test(name)) return e;
  return "🎮";
}

/* Kategorijos viršelis: tikras žaidimo paveikslėlis arba spalvota plytelė su emoji */
export function CatArt({ name, src, mini = false }: { name: string; src: string | null | undefined; mini?: boolean | "md" }) {
  const [bad, setBad] = useState(false);
  if (!name) return <SpecialArt kind="all" />;
  if (/^(žaidimai|zaidimai|gaming|games)$/i.test(name.trim())) return <SpecialArt kind="games" />;
  if (src && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />;
  }
  let h = 0;
  for (const ch of name || "visos") h = (h * 31 + ch.charCodeAt(0)) % 360;
  return (
    <span className="absolute inset-0 grid place-items-center" style={{ background: name ? `linear-gradient(150deg, hsl(${h} 70% 38%), hsl(${(h + 50) % 360} 65% 18%))` : "linear-gradient(150deg, #f97316, #db2777 55%, #6d28d9)" }}>
      <span className={`${mini === "md" ? "text-[20px]" : mini ? "text-[10px]" : "text-[38px]"} drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-110`}>{name ? catEmoji(name) : "🔥"}</span>
    </span>
  );
}

/* Nuosavi viršeliai kategorijoms, kurių neturi Twitch/Kick („Visos“, „Žaidimai“) – mūsų spalvomis */
function SpecialArt({ kind }: { kind: "all" | "games" }) {
  const id = useId().replace(/:/g, "");
  const g = (k: string) => `${k}-${id}`;
  const games = kind === "games";
  return (
    <svg viewBox="0 0 88 116" className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110" aria-hidden="true">
      <defs>
        <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={games ? "#1e1b4b" : "#2a1248"} />
          <stop offset="1" stopColor="#0a0a1f" />
        </linearGradient>
        <radialGradient id={g("glowA")} cx="0.15" cy="0.1" r="0.75">
          <stop offset="0" stopColor={games ? "#22d3ee" : "#f472b6"} stopOpacity="0.55" />
          <stop offset="1" stopColor={games ? "#22d3ee" : "#f472b6"} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g("glowB")} cx="0.95" cy="0.95" r="0.8">
          <stop offset="0" stopColor={games ? "#8b5cf6" : "#6366f1"} stopOpacity="0.7" />
          <stop offset="1" stopColor={games ? "#8b5cf6" : "#6366f1"} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g("ink")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={games ? "#67e8f9" : "#fda4af"} />
          <stop offset="0.5" stopColor={games ? "#a5b4fc" : "#c4b5fd"} />
          <stop offset="1" stopColor={games ? "#c084fc" : "#818cf8"} />
        </linearGradient>
        <linearGradient id={g("glass")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.03" />
        </linearGradient>
        <filter id={g("blur")} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        <pattern id={g("grid")} width="11" height="11" patternUnits="userSpaceOnUse">
          <path d="M11 0H0V11" fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="88" height="116" fill={`url(#${g("bg")})`} />
      <rect width="88" height="116" fill={`url(#${g("grid")})`} />
      <rect width="88" height="116" fill={`url(#${g("glowA")})`} />
      <rect width="88" height="116" fill={`url(#${g("glowB")})`} />

      {games ? (
        <g transform="translate(44 50)">
          {/* švytėjimas po pultu */}
          <path d="M-22 -10 C-30 -10 -34 -3 -35 6 C-36 16 -33 22 -27 22 C-22 22 -19 16 -15 12 L15 12 C19 16 22 22 27 22 C33 22 36 16 35 6 C34 -3 30 -10 22 -10 Z" fill={`url(#${g("ink")})`} opacity="0.55" filter={`url(#${g("blur")})`} />
          {/* pultas */}
          <path d="M-22 -10 C-30 -10 -34 -3 -35 6 C-36 16 -33 22 -27 22 C-22 22 -19 16 -15 12 L15 12 C19 16 22 22 27 22 C33 22 36 16 35 6 C34 -3 30 -10 22 -10 Z" fill={`url(#${g("glass")})`} stroke={`url(#${g("ink")})`} strokeWidth="2.2" strokeLinejoin="round" />
          {/* kryžmė */}
          <path d="M-21 -1 v8 M-25 3 h8" stroke="#e0e7ff" strokeWidth="2.6" strokeLinecap="round" />
          {/* mygtukai */}
          <circle cx="19" cy="-1" r="2.3" fill="#67e8f9" />
          <circle cx="25" cy="4" r="2.3" fill="#f472b6" />
          <circle cx="13" cy="4" r="2.3" fill="#a3e635" />
          <circle cx="19" cy="9" r="2.3" fill="#fbbf24" />
          {/* lazdelės */}
          <circle cx="-8" cy="7" r="3.4" fill="none" stroke="#c7d2fe" strokeWidth="1.6" />
          <circle cx="8" cy="7" r="3.4" fill="none" stroke="#c7d2fe" strokeWidth="1.6" />
          <rect x="-4" y="-5" width="8" height="2.4" rx="1.2" fill="#ffffff" opacity="0.35" />
        </g>
      ) : (
        <g transform="translate(44 48)">
          <g filter={`url(#${g("blur")})`} opacity="0.55">
            <rect x="-24" y="-24" width="48" height="48" rx="10" fill={`url(#${g("ink")})`} />
          </g>
          {/* 4 plytelės – „visos kategorijos“ */}
          <rect x="-24" y="-24" width="21" height="21" rx="6" fill="#f472b6" fillOpacity="0.9" />
          <rect x="3" y="-24" width="21" height="21" rx="6" fill={`url(#${g("glass")})`} stroke="#c4b5fd" strokeWidth="1.6" />
          <rect x="-24" y="3" width="21" height="21" rx="6" fill={`url(#${g("glass")})`} stroke="#a5b4fc" strokeWidth="1.6" />
          <rect x="3" y="3" width="21" height="21" rx="6" fill="#818cf8" fillOpacity="0.9" />
          <rect x="-21" y="-21" width="15" height="4" rx="2" fill="#ffffff" opacity="0.35" />
          <rect x="6" y="6" width="15" height="4" rx="2" fill="#ffffff" opacity="0.3" />
          {/* LIVE taškas */}
          <circle cx="13.5" cy="-13.5" r="4" fill="#ef4444" />
          <circle cx="13.5" cy="-13.5" r="7" fill="none" stroke="#ef4444" strokeOpacity="0.45" strokeWidth="1.5" />
        </g>
      )}

      {/* žvaigždutės */}
      <g fill="#ffffff">
        <path d="M14 18 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2z" opacity="0.8" />
        <path d="M74 26 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8z" opacity="0.6" />
        <circle cx="70" cy="80" r="1" opacity="0.5" />
        <circle cx="18" cy="74" r="0.8" opacity="0.4" />
      </g>
      {/* viršutinis blizgesys */}
      <path d="M0 0 H88 V34 C60 26 30 26 0 40 Z" fill="#ffffff" opacity="0.05" />
    </svg>
  );
}

/* Mažas kategorijos viršelis sąrašams (išskleidžiamas meniu ir pan.) */
export function MiniArt({ name, src, size = "sm" }: { name: string; src: string | null | undefined; size?: "sm" | "md" | "lg" | "xl" | "xxl" }) {
  const box = size === "xxl" ? "h-[82px] w-[60px] rounded-[9px]" : size === "xl" ? "h-[66px] w-[48px] rounded-[8px]" : size === "lg" ? "h-[60px] w-[44px] rounded-[7px]" : size === "md" ? "h-[44px] w-[32px] rounded-[6px]" : "h-[22px] w-[16px] rounded-[4px]";
  return (
    <span className={`group relative inline-block shrink-0 overflow-hidden ring-1 ring-white/15 ${box}`}>
      <CatArt name={name} src={src} mini={size === "sm" ? true : size === "md" ? "md" : "md"} />
    </span>
  );
}
