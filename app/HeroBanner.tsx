"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Radio, Eye, TrendingUp, Activity, ChevronRight, Trophy, Flame, Users, Heart, Crown, Wrench,
} from "lucide-react";
import type { VipSponsor } from "@/lib/vip";
import VipModal from "./VipModal";

type Plat = "TWITCH" | "KICK" | "YOUTUBE";
export type LiveAvatar = { key: string; url: string; name: string; platform: Plat; href: string; viewers: number };
export type HeroStream = { login: string; platform: Plat; title: string; game: string; viewers: number };

const BRAND: Record<Plat, string> = {
  TWITCH: "M11.571 4.714h1.715v5.143H11.571zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z",
  KICK: "M1.333 0h21.334V24H1.333V0zm14.28 6.012h-3.21v3.818L8.683 6.012H5.068v11.976h3.615v-3.818l3.72 3.818h3.21l-4.733-4.858 4.733-7.136z",
  YOUTUBE: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};
const PCOLOR: Record<Plat, string> = { TWITCH: "#9146FF", KICK: "#53FC18", YOUTUBE: "#FF0000" };
const PLABEL: Record<Plat, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };

function Brand({ p, className = "w-5 h-5" }: { p: Plat; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden="true">
      <path d={BRAND[p]} />
    </svg>
  );
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

// Skaičius sklandžiai „užsiskaičiuoja“ iki naujos reikšmės
function AnimatedCounter({ value, duration = 1200 }: { value: number | null; duration?: number }) {
  const [shown, setShown] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    if (value === null) return;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setShown(value); fromRef.current = value; return; }
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      const v = from + (value - from) * (1 - Math.pow(1 - k, 3));
      fromRef.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  if (value === null) return <span>–</span>;
  return <span>{fmt(shown)}</span>;
}

// Magnetinis mygtukas (juda tik per transform, be perpiešimo)
function MagneticLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const move = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
    el.style.transition = "transform 120ms cubic-bezier(0.16,1,0.3,1), box-shadow 300ms ease";
    el.style.transform = `translate3d(${dx}px,${dy}px,0)`;
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 450ms cubic-bezier(0.16,1,0.3,1), box-shadow 300ms ease";
    el.style.transform = "translate3d(0,0,0)";
  };
  return (
    <a ref={ref} href={href} onMouseMove={move} onMouseLeave={leave} className={className}>
      {children}
    </a>
  );
}

// Stiklinė Bento kortelė su pelės sekančiu „spotlight“ (be React perpiešimų)
function GlassCard({ children, className = "", delay = 0, visible, glow = "rgba(129,140,248,0.25)" }: {
  children: ReactNode; className?: string; delay?: number; visible: boolean; glow?: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const move = (e: React.MouseEvent) => {
    const c = card.current, s = spot.current;
    if (!c || !s) return;
    const r = c.getBoundingClientRect();
    s.style.opacity = "1";
    s.style.background = `radial-gradient(280px circle at ${e.clientX - r.left}px ${e.clientY - r.top}px, ${glow}, transparent 75%)`;
  };
  const leave = () => { if (spot.current) spot.current.style.opacity = "0"; };
  return (
    <div
      ref={card}
      onMouseMove={move}
      onMouseLeave={leave}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" }}
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D101B]/90 sm:bg-[#0D101B]/80 sm:backdrop-blur-xl transition-all duration-700 hover:border-white/[0.18] ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"} ${className}`}
    >
      <div ref={spot} aria-hidden="true" className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

const AV_SLOTS = 4;

type Props = {
  liveCount: number | null; // unikalių tiesiogiai transliuojančių kūrėjų
  viewers: number | null; // visi tiesioginiai žiūrovai
  counts: { TWITCH: number; KICK: number; YOUTUBE: number };
  streams: HeroStream[];
  avatars: LiveAvatar[]; // šiuo metu transliuojančių kūrėjų avatarai (po vieną kūrėjui)
  vipSponsors: VipSponsor[];
  vipUrl: string;
};

export default function HeroBanner({ liveCount, viewers, counts, streams, avatars, vipSponsors, vipUrl }: Props) {
  const [visible, setVisible] = useState(false);
  const [vipIndex, setVipIndex] = useState(0);
  const [vipOpen, setVipOpen] = useState(false);
  const [picked, setPicked] = useState<LiveAvatar[]>([]);
  const avRef = useRef<LiveAvatar[]>([]);
  const turn = useRef(0);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bento = useRef<HTMLDivElement>(null);
  const glare = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Avatarai: tik šiuo metu transliuojantys. Rodomi 4, kas ~5 s vienas pasikeičia kitu gyvu kūrėju.
  const avKey = avatars.map((a) => a.key).join("|");
  avRef.current = avatars;
  useEffect(() => {
    const a = [...avatars];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    setPicked(a.slice(0, AV_SLOTS));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avKey]);
  useEffect(() => {
    const t = setInterval(() => {
      const all = avRef.current;
      if (all.length <= AV_SLOTS) return;
      setPicked((cur) => {
        const free = all.filter((x) => !cur.some((c) => c.key === x.key));
        if (!free.length || !cur.length) return cur;
        const next = [...cur];
        next[turn.current++ % next.length] = free[Math.floor(Math.random() * free.length)];
        return next;
      });
    }, 5000);
    return () => clearInterval(t);
  }, []);

  // VIP rotacija kas 10 s (nepriklausomai nuo LIVE / OFFLINE)
  const vipCount = vipSponsors.length;
  useEffect(() => {
    if (vipCount <= 1) { setVipIndex(0); return; }
    const t = setInterval(() => setVipIndex((i) => (i + 1) % vipCount), 10000);
    return () => clearInterval(t);
  }, [vipCount]);

  // Sniego animacija (Canvas). Nereaguoja į pelę, stoja kai skiltis nematoma ar kortelė paslėpta.
  useEffect(() => {
    const cv = canvas.current, sec = section.current;
    if (!cv || !sec) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 1, height = 1, raf = 0, running = false, inView = true;
    let last = performance.now(), elapsed = 0;
    let seed = 424243;
    const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

    type Flake = {
      x: number; y: number; plane: "far" | "mid" | "near"; type: "micro" | "crystal6" | "dendrite" | "bokeh";
      radius: number; fallSpeed: number; baseOpacity: number; rotation: number; spinSpeed: number;
      phase: number; swayFreq: number; swayAmp: number; armMod: number[];
    };
    const create = (initialY: number | null): Flake => {
      const roll = rand();
      const plane: Flake["plane"] = roll < 0.34 ? "far" : roll > 0.91 ? "near" : "mid";
      let type: Flake["type"] = "micro", radius = 1.4, fall = 24, op = 0.45, spin = (rand() - 0.5) * 0.7;
      if (plane === "far") {
        type = rand() > 0.75 ? "crystal6" : "micro"; radius = 0.85 + rand() * 1.15;
        fall = 13 + rand() * 11; op = 0.16 + rand() * 0.24; spin = (rand() - 0.5) * 0.25;
      } else if (plane === "mid") {
        const s = rand();
        type = s < 0.45 ? "crystal6" : s < 0.8 ? "dendrite" : "micro";
        radius = type === "micro" ? 1.5 + rand() * 1.1 : 2.8 + rand() * 2.4;
        fall = 21 + rand() * 16; op = 0.35 + rand() * 0.38;
        spin = (rand() - 0.5) * (type === "micro" ? 0.2 : 0.85);
      } else {
        type = "bokeh"; radius = 5.5 + rand() * 4.5; fall = 38 + rand() * 20;
        op = 0.08 + rand() * 0.11; spin = (rand() - 0.5) * 0.15;
      }
      return {
        x: rand() * width, y: initialY !== null ? initialY : -12 - rand() * 40, plane, type, radius,
        fallSpeed: fall, baseOpacity: op, rotation: rand() * Math.PI * 2, spinSpeed: spin,
        phase: rand() * Math.PI * 2, swayFreq: 0.45 + rand() * 0.65,
        swayAmp: plane === "near" ? 14 + rand() * 14 : plane === "far" ? 5 + rand() * 7 : 9 + rand() * 13,
        armMod: Array.from({ length: 6 }, () => 0.78 + rand() * 0.42),
      };
    };

    let flakes: Flake[] = [];
    const populate = () => {
      const mobile = width < 640;
      const area = Math.max(width * height, 120000);
      const count = Math.min(mobile ? 40 : 135, Math.max(18, Math.round(area / (mobile ? 30000 : 18500))));
      const cols = Math.ceil(Math.sqrt(count * (width / Math.max(height, 1))));
      const rows = Math.ceil(count / Math.max(cols, 1));
      const cw = width / cols, ch = height / rows;
      const arr: Flake[] = [];
      for (let i = 0; i < count; i++) {
        const f = create(rand() * height);
        f.x = Math.max(0, Math.min(width, ((i % cols) + 0.5) * cw + (rand() - 0.5) * cw * 0.78));
        f.y = Math.max(0, Math.min(height, (Math.floor(i / cols) + 0.5) * ch + (rand() - 0.5) * ch * 0.78));
        arr.push(f);
      }
      const order = { far: 0, mid: 1, near: 2 };
      arr.sort((a, b) => order[a.plane] - order[b.plane]);
      flakes = arr;
    };

    const resize = () => {
      const r = sec.getBoundingClientRect();
      width = Math.max(1, Math.floor(r.width));
      height = Math.max(1, Math.floor(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(width * dpr);
      cv.height = Math.floor(height * dpr);
      cv.style.width = `${width}px`;
      cv.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduce) draw();
    };

    const crystal = (f: Flake) => {
      const r = f.radius;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rotation);
      ctx.strokeStyle = `rgba(226,238,255,${f.baseOpacity})`;
      ctx.lineWidth = Math.max(0.65, r * 0.22); ctx.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 3);
        const len = r * f.armMod[i];
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke();
        const bp = -len * 0.58, bl = len * 0.34;
        ctx.beginPath();
        ctx.moveTo(0, bp); ctx.lineTo(-bl * 0.72, bp - bl * 0.72);
        ctx.moveTo(0, bp); ctx.lineTo(bl * 0.72, bp - bl * 0.72);
        ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    };
    const dendrite = (f: Flake) => {
      const r = f.radius;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rotation);
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      g.addColorStop(0, `rgba(248,250,255,${Math.min(0.9, f.baseOpacity * 1.15)})`);
      g.addColorStop(0.65, `rgba(219,234,254,${f.baseOpacity * 0.75})`);
      g.addColorStop(1, "rgba(219,234,254,0)");
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, mod = f.armMod[i % 6];
        const rad = i % 2 === 0 ? r * mod : r * 0.48 * (2 - mod * 0.2);
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    };
    const soft = (f: Flake) => {
      ctx.save();
      const bokeh = f.type === "bokeh";
      const g = bokeh
        ? ctx.createRadialGradient(f.x, f.y, f.radius * 0.15, f.x, f.y, f.radius)
        : ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.35);
      if (bokeh) {
        g.addColorStop(0, `rgba(224,242,254,${f.baseOpacity * 0.45})`);
        g.addColorStop(0.75, `rgba(186,230,253,${f.baseOpacity})`);
        g.addColorStop(1, "rgba(186,230,253,0)");
      } else {
        g.addColorStop(0, `rgba(255,255,255,${f.baseOpacity})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
      }
      ctx.fillStyle = g; ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * (bokeh ? 1 : 1.35), 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        if (f.type === "crystal6") crystal(f); else if (f.type === "dendrite") dendrite(f); else soft(f);
      }
    };
    const gust = (t: number, x: number, y: number) =>
      Math.sin(t * 0.24 + y * 0.0025) * 14 + Math.cos(t * 0.53 - x * 0.003) * 6.5 + Math.sin(t * 1.35 + x * 0.012 + y * 0.009) * 3.2;

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now; elapsed += dt;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const wind = gust(elapsed, f.x, f.y);
        const depth = f.plane === "far" ? 0.55 : f.plane === "near" ? 1.35 : 1;
        const sway = Math.cos(elapsed * f.swayFreq + f.phase) * f.swayAmp * f.swayFreq;
        f.x += (sway + wind * depth) * dt;
        f.y += Math.max(8, f.fallSpeed - Math.abs(wind) * 0.14) * dt;
        f.rotation += (f.spinSpeed + wind * 0.018) * dt;
        const m = f.radius * 3 + 24;
        if (f.x > width + m) f.x = -m; else if (f.x < -m) f.x = width + m;
        if (f.y > height + m) { const n = create(-m - rand() * 20); n.x = rand() * width; flakes[i] = n; }
      }
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduce || running || !inView || document.hidden) return;
      running = true; last = performance.now(); raf = requestAnimationFrame(frame);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    start();
    window.addEventListener("resize", resize);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) start(); else stop(); });
    io.observe(sec);
    return () => {
      stop(); io.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // 3D pasvirimas dešiniajam Bento blokui (per refs – be perpiešimų)
  const tiltMove = (e: React.MouseEvent) => {
    const el = bento.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rx = (e.clientX - r.left) / r.width, ry = (e.clientY - r.top) / r.height;
    el.style.transition = "transform 100ms ease-out";
    el.style.transform = `rotateX(${(0.5 - ry) * 9}deg) rotateY(${(rx - 0.5) * 9}deg)`;
    if (glare.current) {
      glare.current.style.opacity = "0.45";
      glare.current.style.background = `radial-gradient(420px circle at ${rx * 100}% ${ry * 100}%, rgba(255,255,255,0.12), transparent 60%)`;
    }
  };
  const tiltLeave = () => {
    const el = bento.current;
    if (!el) return;
    el.style.transition = "transform 600ms cubic-bezier(0.16,1,0.3,1)";
    el.style.transform = "rotateX(0deg) rotateY(0deg)";
    if (glare.current) glare.current.style.opacity = "0";
  };

  const total = counts.TWITCH + counts.KICK + counts.YOUTUBE;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

  // VIP: tikri duomenys iš gyvų transliacijų, jei rėmėjo kanalas šiuo metu transliuoja
  const sponsor = vipCount > 0 ? vipSponsors[vipIndex % vipCount] : null;
  const liveMatch = sponsor
    ? streams.find((s) => s.platform === sponsor.platform && s.login.toLowerCase() === sponsor.login.toLowerCase())
    : undefined;
  const vipLive = !!liveMatch;
  const vipColor = sponsor ? PCOLOR[sponsor.platform] : "#fbbf24";

  const reveal = (d: number) => ({ transitionDelay: `${d}ms`, transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" });
  const rv = visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6";

  return (
    <>
    <section ref={section} className="relative w-full py-6 sm:py-7 lg:py-8 bg-[#06070D] overflow-hidden">
      {/* Atmosferinis fonas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage: "linear-gradient(to right, rgba(129,140,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(129,140,248,0.08) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)",
        }}
      />
      {/* Plona skiriamoji linija po bannerio */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      {/* Švelnus perėjimas į puslapio foną (be aštrios ribos) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#0B0F17]" />
      {/* Aurora sferos – tik dideliuose ekranuose (telefonuose didelis blur lėtina) */}
      <div aria-hidden="true" className="hb-orb pointer-events-none absolute -top-36 -left-24 h-[460px] w-[460px] rounded-full bg-indigo-600/20 blur-[130px] max-sm:hidden" />
      <div aria-hidden="true" className="hb-orb pointer-events-none absolute top-1/4 right-1/4 h-[340px] w-[340px] rounded-full bg-violet-600/15 blur-[120px] max-sm:hidden" />
      <div aria-hidden="true" className="hb-orb pointer-events-none absolute -bottom-32 right-12 h-[380px] w-[380px] rounded-full bg-emerald-500/10 blur-[130px] max-sm:hidden" />

      {/* Sniegas */}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* KAIRĖ */}
          <div className="lg:col-span-6 flex flex-col items-start text-left">
            <div style={reveal(0)} className={`relative inline-flex rounded-full p-[1.5px] overflow-hidden mb-3.5 transition-all duration-700 ${rv}`}>
              <span
                aria-hidden="true"
                className="hb-beam pointer-events-none absolute inset-[-150%]"
                style={{ background: "conic-gradient(from 0deg, transparent 0deg, transparent 260deg, #818CF8 310deg, #38BDF8 340deg, transparent 360deg)" }}
              />
              <div className="relative flex items-center gap-2.5 rounded-full bg-[#0C0F1D]/95 px-3.5 py-1">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500 shadow-[0_0_8px_#6366f1]" />
                </span>
                <span className="text-xs sm:text-sm font-medium tracking-wide text-indigo-200">Oficiali Lietuvos Turinio Kūrėjų Platforma</span>
              </div>
            </div>

            <h1 style={reveal(110)} className={`text-2xl sm:text-3xl xl:text-[2.25rem] font-extrabold tracking-tight leading-[1.1] mb-3 transition-all duration-700 ${rv}`}>
              <span className="block text-[#F8FAFC]">Atraskite ir Sekite Lietuvos</span>
              <span
                className="hb-aurora block mt-1.5 bg-gradient-to-r from-[#A78BFA] via-[#818CF8] via-[#38BDF8] to-[#C084FC] bg-clip-text text-transparent pb-1"
                style={{ filter: "drop-shadow(0 0 24px rgba(129,140,248,0.28))" }}
              >
                Tiesiogines Transliacijas
              </span>
            </h1>

            <p style={reveal(220)} className={`max-w-xl text-sm text-slate-400 leading-relaxed mb-3.5 transition-all duration-700 ${rv}`}>
              Vieninga platforma, sujungianti <span className="font-semibold text-white">Twitch</span>,{" "}
              <span className="font-semibold text-white">Kick</span> ir <span className="font-semibold text-white">YouTube</span>{" "}
              turinio kūrėjus Lietuvoje. Realaus laiko analitika, reitingai ir bendruomenė.
            </p>

            <div
              style={reveal(275)}
              className={`mb-3.5 inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/[0.11] via-amber-400/[0.07] to-orange-500/[0.11] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.12)] transition-all duration-700 hover:border-amber-300/55 hover:shadow-[0_0_26px_rgba(251,191,36,0.24)] ${rv}`}
            >
              <Wrench className="hb-wrench w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>BETA VERSIJA</span>
            </div>

            <div style={reveal(330)} className={`flex flex-wrap items-center gap-4 transition-all duration-700 ${rv}`}>
              <MagneticLink
                href="#transliacijos"
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#5850EC] via-[#6366F1] to-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_30px_rgba(99,102,241,0.5)] hover:shadow-[0_0_45px_rgba(99,102,241,0.8)]"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                <Activity className="w-5 h-5 text-indigo-100 transition-transform duration-300 group-hover:scale-110" />
                <span>Žiūrėti Tiesiogiai</span>
                <ChevronRight className="w-4 h-4 text-indigo-200 transition-transform duration-300 group-hover:translate-x-1" />
              </MagneticLink>

              <a
                href="#reitingas"
                className="group inline-flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 transition-all duration-300 hover:border-amber-400/35 hover:bg-white/[0.08] hover:text-white"
              >
                <Trophy className="w-4 h-4 text-amber-400 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
                <span>Top Reitingai</span>
              </a>
            </div>
          </div>

          {/* DEŠINĖ: 3D Bento */}
          <div className="lg:col-span-6 w-full" style={{ perspective: "1200px" }}>
            <div
              ref={bento}
              onMouseMove={tiltMove}
              onMouseLeave={tiltLeave}
              style={{ transformStyle: "preserve-3d", transition: "transform 600ms cubic-bezier(0.16,1,0.3,1)" }}
              className="relative grid grid-cols-2 gap-2.5"
            >
              <div ref={glare} aria-hidden="true" className="pointer-events-none absolute -inset-3 z-30 rounded-3xl opacity-0 transition-opacity duration-300" />

              {/* 1 kortelė */}
              <GlassCard delay={180} visible={visible} glow="rgba(129,140,248,0.28)" className="p-3">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-400/40 bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-sky-500/10 text-indigo-300 shadow-[0_0_22px_rgba(99,102,241,0.28)] transition-transform duration-300 group-hover:scale-105">
                  <Radio className="w-5 h-5 stroke-[2.1]" />
                </div>
                <div className="mb-1 text-xl sm:text-2xl font-extrabold tracking-tight text-white tabular-nums">
                  <AnimatedCounter value={liveCount} duration={1300} />
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-400">Šiuo metu transliuoja</p>
                {picked.length > 0 && (
                  <div className="absolute right-0 top-0 left-12 h-[72px]">
                    {picked.map((a, i) => (
                      <a
                        key={a.key}
                        href={a.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${a.name}, ${PLABEL[a.platform]}, žiūrovų: ${a.viewers}`}
                        className="hb-slot group/av"
                        style={{
                          left: `calc((100% - 34px) * ${i / Math.max(1, AV_SLOTS - 1)})`,
                          top: i % 2 ? 34 : 2,
                          ["--fd" as string]: `${5 + i * 0.9}s`,
                          ["--fdl" as string]: `-${i * 1.3}s`,
                          ["--fx" as string]: `${i % 2 ? -3 : 3}px`,
                          ["--fy" as string]: `${i % 2 ? 4 : -4}px`,
                        }}
                      >
                        <span className="hb-pop block h-full w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={a.url} alt="" referrerPolicy="no-referrer" className="relative block h-full w-full max-w-none rounded-full object-cover ring-1 ring-white/20 transition-all duration-300 ease-out group-hover/av:scale-[1.45] group-hover/av:ring-2 group-hover/av:ring-white/60 group-focus-visible/av:scale-[1.45]" style={{ boxShadow: "0 0 0 0 transparent" }} />
                          <span aria-hidden="true" className="hb-ring pointer-events-none absolute inset-0 rounded-full border-2 opacity-0 group-hover/av:opacity-100" style={{ borderColor: PCOLOR[a.platform] }} />
                          <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-[#0D101B] transition-transform duration-300 group-hover/av:translate-x-1.5 group-hover/av:translate-y-1.5 group-hover/av:scale-125" style={{ backgroundColor: PCOLOR[a.platform], color: a.platform === "KICK" ? "#000" : "#fff" }}>
                            <Brand p={a.platform} className="h-2.5 w-2.5" />
                          </span>
                          <span className="hb-dot absolute -left-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-[#0D101B]" />
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </GlassCard>

              {/* 2 kortelė */}
              <GlassCard delay={280} visible={visible} glow="rgba(16,185,129,0.25)" className="p-3">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/40 bg-gradient-to-br from-emerald-500/20 via-teal-500/15 to-cyan-500/10 text-emerald-300 shadow-[0_0_22px_rgba(16,185,129,0.25)] transition-transform duration-300 group-hover:scale-105">
                  <Eye className="w-5 h-5 stroke-[2.1]" />
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="mb-1 text-xl sm:text-2xl font-extrabold tracking-tight text-white tabular-nums">
                      <AnimatedCounter value={viewers} duration={1700} />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-400">Tiesioginiai Žiūrovai</p>
                  </div>
                </div>
              </GlassCard>

              {/* Gyvai pagal platformas */}
              <GlassCard delay={380} visible={visible} glow="rgba(168,85,247,0.22)" className="col-span-2 p-3">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  <span>Gyvai pagal platformas</span>
                </div>
                <div className="mb-3 flex h-2 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06] p-0.5">
                  {(["TWITCH", "KICK", "YOUTUBE"] as Plat[]).map((p) => (
                    <div
                      key={p}
                      style={{ width: visible ? `${pct(counts[p])}%` : "0%", backgroundColor: PCOLOR[p] }}
                      className="h-full rounded-full transition-all duration-700 ease-out"
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {(["TWITCH", "KICK", "YOUTUBE"] as Plat[]).map((p) => (
                    <div key={p} className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2 text-left sm:gap-3 sm:p-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8" style={{ backgroundColor: `${PCOLOR[p]}33`, color: PCOLOR[p] }}>
                        <Brand p={p} />
                      </div>
                      <div>
                        <div className="mb-1 text-lg font-extrabold leading-none text-white tabular-nums sm:text-xl">
                          <AnimatedCounter value={liveCount === null ? null : counts[p]} duration={1100} />
                        </div>
                        <div className="text-xs font-medium text-slate-400">{PLABEL[p]}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* VIP blokas */}
              <GlassCard delay={480} visible={visible} glow="rgba(251,191,36,0.22)" className="col-span-2 p-1.5 ring-1 ring-amber-400/25">
                {sponsor ? (
                  <div
                    key={sponsor.id}
                    className={`hb-vip-in relative overflow-hidden rounded-xl border border-amber-400/20 bg-gradient-to-br p-2.5 sm:p-3 ${
                      sponsor.platform === "TWITCH" ? "from-amber-950/55 via-[#171429]/90 to-purple-950/80"
                      : sponsor.platform === "KICK" ? "from-amber-950/45 via-[#131824]/90 to-emerald-950/70"
                      : "from-amber-950/45 via-[#1a1318]/90 to-red-950/70"
                    }`}
                  >
                    <div className="relative z-10 mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {vipLive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(225,29,72,0.6)]">
                            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />LIVE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-500/40 bg-slate-800/80 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />OFFLINE
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-300">
                          <Crown className="h-3 w-3 text-amber-300" />VIP RĖMĖJAS
                        </span>
                      </div>
                      {vipLive && liveMatch && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                          <Users className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{fmt(liveMatch.viewers)} žiūrovai</span>
                        </div>
                      )}
                    </div>

                    <div className="relative z-10 flex items-end justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-[#0B0E17] text-sm font-bold text-white shadow-[0_0_16px_rgba(251,191,36,0.3)]">
                          {sponsor.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={sponsor.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" />
                          ) : (
                            sponsor.displayName.slice(0, 2).toUpperCase()
                          )}
                          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0B0E17] ${vipLive ? "" : "opacity-45"}`} style={{ backgroundColor: vipColor }} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {sponsor.url ? (
                              <a href={sponsor.url} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-bold text-white hover:text-amber-200 sm:text-base">{sponsor.displayName}</a>
                            ) : (
                              <span className="truncate text-sm font-bold text-white sm:text-base">{sponsor.displayName}</span>
                            )}
                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase" style={{ backgroundColor: `${vipColor}25`, color: vipColor }}>
                              <Brand p={sponsor.platform} className="h-2.5 w-2.5" />
                              <span>{PLABEL[sponsor.platform]}</span>
                            </span>
                          </div>
                          {(vipLive ? liveMatch?.title : sponsor.title) && (
                            <p className="mt-0.5 truncate text-xs text-slate-300">{vipLive ? liveMatch?.title : sponsor.title}</p>
                          )}
                          {(vipLive ? liveMatch?.game : sponsor.game) && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">{vipLive ? liveMatch?.game : sponsor.game}</p>
                          )}
                        </div>
                      </div>
                      {vipLive && (
                        <div aria-hidden="true" className="pointer-events-none relative h-16 w-8 shrink-0">
                          <Heart className="hb-heart-1 absolute bottom-0 right-1 h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                          <Flame className="hb-heart-2 absolute bottom-0 right-3 h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <Heart className="hb-heart-3 absolute bottom-0 right-0 h-3 w-3 fill-indigo-400 text-indigo-400" />
                        </div>
                      )}
                    </div>

                    <div className="relative z-10 mt-2 flex items-center justify-between border-t border-white/[0.07] pt-2 text-[11px] text-amber-200/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Crown className="hb-crown h-3.5 w-3.5 shrink-0 fill-amber-400/25 text-amber-400" />Rezervuota tik VIP rėmėjams
                      </span>
                      <button type="button" onClick={() => setVipOpen(true)} className="font-semibold text-amber-300 underline underline-offset-2 transition-colors hover:text-amber-200">
                        Tapti VIP rėmėju
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative overflow-hidden rounded-xl border border-amber-400/20 bg-gradient-to-br from-amber-950/35 via-[#131524]/90 to-[#0C0F1C]/95 p-2.5 sm:p-3">
                    <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
                          <Crown className="hb-crown h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="mb-1 inline-flex items-center rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            VIP RĖMĖJŲ VIETA LAISVA
                          </div>
                          <p className="text-sm font-bold leading-snug text-white">Šiuo metu dar nėra aktyvių VIP rėmėjų</p>
                          <p className="mt-0.5 text-xs text-slate-400">Būkite pirmas kūrėjas, kurio transliacija bus rodoma pagrindiniame baneryje.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVipOpen(true)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-300/40 bg-gradient-to-r from-amber-500/25 via-amber-400/20 to-orange-500/25 px-3.5 py-2 text-xs font-bold text-amber-200 transition-all duration-200 hover:border-amber-300/70 hover:bg-amber-400/30 hover:text-white"
                      >
                        <Crown className="h-3.5 w-3.5 text-amber-300" /><span>Tapti VIP rėmėju</span>
                      </button>
                    </div>
                    <div className="relative z-10 mt-2 flex items-center justify-between border-t border-white/[0.07] pt-2 text-[11px] text-amber-200/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Crown className="hb-crown h-3.5 w-3.5 shrink-0 fill-amber-400/25 text-amber-400" />Rezervuota tik VIP rėmėjams
                      </span>
                      <span className="text-slate-400">Vietų skaičius ribotas</span>
                    </div>
                  </div>
                )}
              </GlassCard>
            </div>
          </div>
        </div>
      </div>
    </section>
    <VipModal open={vipOpen} onClose={() => setVipOpen(false)} discordUrl={vipUrl} />
    </>
  );
}
