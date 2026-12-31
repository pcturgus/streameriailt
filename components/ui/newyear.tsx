"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Snow } from "@/components/ui/snow";

// Sezoninis fonas: nuo gruodžio 31 d. iki sausio 7 d. – Naujųjų metų tema (auksiniai burbuliukai, blizgučiai, fejerverkai,
// skaičiavimas iki vidurnakčio, kas pusminutį fejerverkai išrašo metus), kitu metu – sniegas. Laikas skaičiuojamas pagal Vilnių (žiemą UTC+2).
const OFFSET = 2 * 3600 * 1000;
const DAY = 86400000;
type Phase = { kind: "before" | "after"; year: number; midnight: number } | null;

function phaseAt(now: number): Phase {
  const y = new Date(now + OFFSET).getUTCFullYear();
  const thisMid = Date.UTC(y, 0, 1) - OFFSET;
  const nextMid = Date.UTC(y + 1, 0, 1) - OFFSET;
  if (now >= thisMid && now < thisMid + 7 * DAY) return { kind: "after", year: y, midnight: thisMid };
  if (now >= nextMid - DAY && now < nextMid) return { kind: "before", year: y + 1, midnight: nextMid };
  return null;
}

export function SeasonFx() {
  const path = usePathname();
  const [phase, setPhase] = useState<Phase | undefined>(undefined);
  const [now, setNow] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try { if (sessionStorage.getItem("ny-pill-hidden") === "1") setHidden(true); } catch {}
    const tick = () => { const t = Date.now(); setNow(t); setPhase(phaseAt(t)); };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    if (phase) el.dataset.season = "ny"; else delete el.dataset.season;
    return () => { delete el.dataset.season; };
  }, [phase]);

  if (path?.startsWith("/admin")) return null;
  if (phase === undefined) return null;      // dar nežinome (SSR) – nieko nerodome
  if (phase === null) return <Snow />;
  const left = Math.max(0, phase.midnight - now);
  const s = Math.floor(left / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <>
      <FireworksCanvas year={phase.year} />
      {!hidden && (
        <div className="ny-pill" role="status">
          <span aria-hidden="true">{phase.kind === "before" ? "🎆" : "🥂"}</span>
          {phase.kind === "before"
            ? <span>Iki <span className="ny-year">{phase.year}</span> liko <b className="ny-time">{hh}:{mm}:{ss}</b></span>
            : <span>Su Naujaisiais <span className="ny-year">{phase.year}</span>!</span>}
          <button type="button" aria-label="Paslėpti" onClick={() => { setHidden(true); try { sessionStorage.setItem("ny-pill-hidden", "1"); } catch {} }}>×</button>
        </div>
      )}
    </>
  );
}

const COLORS = ["#ffd36b", "#ff7ac8", "#6ee7ff", "#a78bfa", "#ffffff", "#fb923c"];
const CONF = ["#ffd36b", "#ff7ac8", "#6ee7ff", "#a78bfa", "#fb923c", "#86efac"];

function FireworksCanvas({ year }: { year: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const yearRef = useRef(year);
  yearRef.current = year;
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const R = (a: number, b: number) => a + Math.random() * (b - a);
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    let W = 1, H = 1, zone = 0, textSide = 0, raf = 0, running = false, last = performance.now(), t = 0, nextFw = 1.5, nextText = 5;
    type Bub = { x: number; y: number; r: number; v: number; ph: number; a: number };
    type Spk = { x: number; y: number; r: number; ph: number; sp: number };
    type Conf = { x: number; y: number; w: number; h: number; v: number; ph: number; sw: number; rot: number; sr: number; c: string; a: number };
    type Rocket = { x: number; y: number; y0: number; ty: number; age: number; dur: number; c: string; text?: boolean };
    type Part = { x: number; y: number; vx: number; vy: number; life: number; dec: number; c: string; g: number; r: number };
    type Flash = { x: number; y: number; life: number; s: number };
    type Dot = { sx: number; sy: number; tx: number; ty: number; age: number; c: string };
    let bubbles: Bub[] = [], sparks: Spk[] = [], conf: Conf[] = [];
    const rockets: Rocket[] = [], parts: Part[] = [], dots: Dot[] = [], flashes: Flash[] = [];

    const newConf = (init: boolean): Conf => ({
      x: R(0, W), y: init ? R(-20, H) : R(-30, -5), w: R(5, 9), h: R(3, 6), v: R(26, 58), ph: R(0, 6.28),
      sw: R(0.8, 2.2), rot: R(0, 6.28), sr: R(-4, 4), c: CONF[(Math.random() * CONF.length) | 0], a: R(0.55, 0.9),
    });
    const populate = () => {
      const mobile = W < 640;
      bubbles = Array.from({ length: Math.min(mobile ? 16 : 46, Math.round(W / 26)) }, () => ({ x: R(0, W), y: R(0, H), r: R(1.5, 5), v: R(14, 38), ph: R(0, 6.28), a: R(0.15, 0.45) }));
      sparks = Array.from({ length: Math.min(mobile ? 20 : 54, Math.round(W / 24)) }, () => ({ x: R(0, W), y: R(0, H), r: R(0.8, 2.2), ph: R(0, 6.28), sp: R(0.8, 2.2) }));
      conf = Array.from({ length: Math.min(mobile ? 14 : 44, Math.round(W / 22)) }, () => newConf(true));
    };
    const resize = () => {
      W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
      // Fejerverkai tik šonuose: turinys užima ~1216 px per vidurį (max-w-7xl su paddingu), likusi vieta abipus – fejerverkams
      zone = W < 900 ? 0 : Math.max(0, (W - 1216) / 2 - 12);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      cv.style.width = `${W}px`; cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduce) drawStatic();
    };
    const launch = (text = false) => {
      let side = Math.random() < 0.5 ? 0 : 1;
      if (text) { textSide = 1 - textSide; side = textSide; }
      const x = text ? (side ? W - zone / 2 : zone / 2) : (side ? W - zone : 0) + R(zone * 0.15, zone * 0.85);
      const ty = text ? Math.max(H * 0.3, 120) : R(H * 0.08, H * 0.62);
      const y0 = H + 10;
      rockets.push({ x, y: y0, y0, ty, age: 0, dur: Math.max(0.7, (y0 - ty) / R(520, 720)), c: text ? "#ffd36b" : COLORS[(Math.random() * 5) | 0], text });
    };
    const burst = (x: number, y: number, c: string) => {
      const vs = Math.max(0.5, Math.min(1, zone / 300));
      flashes.push({ x, y, life: 1, s: 70 * vs });
      const kind = ["peony", "peony", "ring", "double", "willow", "multi", "ring"][(Math.random() * 7) | 0];
      const add = (n: number, speed: number, jit: number, col: () => string, dec: [number, number], g: number, r: number) => {
        const off = Math.random() * 6.283;
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * 6.283 + R(-0.03, 0.03), sp = speed * R(1 - jit, 1 + jit) * vs;
          parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, dec: R(dec[0], dec[1]), c: col(), g, r });
        }
      };
      if (kind === "ring") add(R(34, 46) | 0, 150, 0.03, () => c, [0.5, 0.65], 80, 1.9);
      else if (kind === "double") { add(R(34, 44) | 0, 175, 0.03, () => c, [0.5, 0.65], 80, 1.9); add(R(22, 30) | 0, 95, 0.03, () => "#ffffff", [0.5, 0.65], 80, 1.6); }
      else if (kind === "willow") add(R(50, 70) | 0, 120, 0.5, () => (Math.random() < 0.7 ? "#ffd36b" : "#ffe9a8"), [0.2, 0.34], 150, 1.5);
      else if (kind === "multi") add(R(56, 80) | 0, 130, 0.5, () => COLORS[(Math.random() * COLORS.length) | 0], [0.45, 0.8], 90, 1.7);
      else { const two = Math.random() < 0.4; add(R(44, 66) | 0, 120, 0.55, () => (two && Math.random() < 0.5 ? "#ffffff" : c), [0.45, 0.8], 90, 1.7); }
    };
    // Metų skaičius iš kibirkščių (pvz. „2027“)
    const writeYear = (ox: number, oy: number) => {
      const o = document.createElement("canvas"), w = 300, h = 100;
      o.width = w; o.height = h;
      const c = o.getContext("2d");
      if (!c) return;
      c.fillStyle = "#000"; c.font = "900 96px system-ui, Segoe UI, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(String(yearRef.current), w / 2, h / 2 + 4);
      const d = c.getImageData(0, 0, w, h).data, k = Math.min(zone * 0.92, 320) / w, cx = ox, cy = Math.max(H * 0.3, 120);
      for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
        if (d[(y * w + x) * 4 + 3] > 140) dots.push({ sx: ox, sy: oy, tx: cx + (x - w / 2) * k, ty: cy + (y - h / 2) * k, age: -R(0, 0.25), c: Math.random() < 0.2 ? "#fff" : "#ffd36b" });
      }
    };
    const drawBubbles = (dt: number) => {
      for (const b of bubbles) {
        b.y -= b.v * dt; b.x += Math.sin(t * 1.2 + b.ph) * 10 * dt;
        if (b.y < -10) { b.y = H + 10; b.x = R(0, W); }
        ctx.globalAlpha = b.a * 0.8;
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r);
        g.addColorStop(0, "rgba(255,245,200,.9)"); g.addColorStop(0.6, "rgba(245,181,60,.35)"); g.addColorStop(1, "rgba(245,181,60,.05)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const drawSparks = () => {
      ctx.fillStyle = "#ffe9a8";
      for (const s of sparks) {
        ctx.globalAlpha = ((Math.sin(t * s.sp + s.ph) + 1) / 2) * 0.64;
        ctx.fillRect(s.x - s.r, s.y - 0.4, s.r * 2, 0.8); ctx.fillRect(s.x - 0.4, s.y - s.r, 0.8, s.r * 2);
      }
      ctx.globalAlpha = 1;
    };
    const drawConf = (dt: number) => {
      for (let i = 0; i < conf.length; i++) {
        const c = conf[i];
        c.y += c.v * dt; c.x += Math.sin(t * c.sw + c.ph) * 22 * dt; c.rot += c.sr * dt;
        if (c.y > H + 12) { conf[i] = newConf(false); continue; }
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
        ctx.globalAlpha = c.a * (0.55 + 0.45 * Math.abs(Math.cos(c.rot * 1.7)));
        ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
      }
      ctx.globalAlpha = 1;
    };
    const drawFw = (dt: number) => {
      nextFw -= dt;
      if (nextFw <= 0) { launch(); nextFw = 3.4 * R(0.7, 1.4); }
      nextText -= dt;
      if (nextText <= 0) { launch(true); nextText = R(28, 45); }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.age += dt;
        const f = Math.min(1, r.age / r.dur);
        r.y = r.y0 + (r.ty - r.y0) * (1 - Math.pow(1 - f, 2.2));
        ctx.fillStyle = "rgba(255,230,160,.85)"; ctx.fillRect(r.x - 1, r.y, 2, 9);
        ctx.fillStyle = "rgba(255,200,120,.35)"; ctx.fillRect(r.x - 0.5, r.y + 9, 1, 14);
        if (f >= 1) { if (r.text) { flashes.push({ x: r.x, y: r.y, life: 1, s: 60 }); writeYear(r.x, r.y); } else burst(r.x, r.y, r.c); rockets.splice(i, 1); }
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fl = flashes[i]; fl.life -= dt * 4;
        if (fl.life <= 0) { flashes.splice(i, 1); continue; }
        const g = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.s);
        g.addColorStop(0, `rgba(255,240,200,${0.45 * fl.life})`); g.addColorStop(1, "rgba(255,200,120,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fl.x, fl.y, fl.s, 0, 6.283); ctx.fill();
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.vy += p.g * dt; const drag = Math.pow(0.4, dt); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.dec * dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life) * 0.9; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      for (let i = dots.length - 1; i >= 0; i--) {
        const p = dots[i]; p.age += dt;
        if (p.age < 0) continue;
        let a = 1, x: number, y: number;
        if (p.age < 1.1) { const e = ease(p.age / 1.1); x = p.sx + (p.tx - p.sx) * e; y = p.sy + (p.ty - p.sy) * e; }
        else if (p.age < 4) { x = p.tx + Math.sin(p.age * 5 + p.tx) * 0.6; y = p.ty + Math.cos(p.age * 4 + p.ty) * 0.6; a = 0.75 + 0.25 * Math.sin(p.age * 9 + p.tx * 0.3); }
        else { const f = (p.age - 4) / 1.6; if (f >= 1) { dots.splice(i, 1); continue; } x = p.tx; y = p.ty + f * f * 90; a = 1 - f; }
        ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const drawStatic = () => { ctx.clearRect(0, 0, W, H); drawBubbles(0); drawSparks(); };

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      ctx.clearRect(0, 0, W, H);
      drawBubbles(dt); drawSparks(); drawConf(dt);
      if (zone >= 80) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, zone, H); ctx.rect(W - zone, 0, zone, H); ctx.clip();
        drawFw(dt);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (reduce || running || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    resize(); start();
    window.addEventListener("resize", resize);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => { stop(); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-[5] h-full w-full" />;
}
