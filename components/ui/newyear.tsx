"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Snow } from "@/components/ui/snow";

// Sezoninis fonas: nuo gruodžio 31 d. iki sausio 7 d. – Naujųjų metų tema (auksiniai burbuliukai, blizgučiai, fejerverkai,
// skaičiavimas iki vidurnakčio ir finalas), kitu metu – sniegas. Laikas skaičiuojamas pagal Vilnių (žiemą UTC+2).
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
  const [finale, setFinale] = useState(0); // finalo pabaigos laikas (ms), 0 = nėra
  const [hidden, setHidden] = useState(false);
  const prev = useRef<Phase>(null);

  useEffect(() => {
    try { if (sessionStorage.getItem("ny-pill-hidden") === "1") setHidden(true); } catch {}
    const tick = () => {
      const t = Date.now();
      const p = phaseAt(t);
      setNow(t);
      setPhase(p);
      // Finalas: laikrodis ką tik pasiekė nulį, arba atidaryta per pirmas 10 min. po vidurnakčio
      const justFlipped = prev.current?.kind === "before" && p?.kind === "after";
      const fresh = p?.kind === "after" && t - p.midnight < 10 * 60 * 1000 && prev.current === null;
      if (justFlipped) setFinale(t + 25000);
      else if (fresh) setFinale(Math.max(t + 1000, p.midnight + 25000));
      prev.current = p;
    };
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
      <FireworksCanvas finaleUntil={finale} />
      {!hidden && (
        <div className="ny-pill" role="status">
          <span aria-hidden="true">{phase.kind === "before" ? "🎆" : "🥂"}</span>
          {phase.kind === "before"
            ? <span>Iki {phase.year} liko <b className="ny-time">{hh}:{mm}:{ss}</b></span>
            : <span>Su Naujaisiais {phase.year}!</span>}
          <button type="button" aria-label="Paslėpti" onClick={() => { setHidden(true); try { sessionStorage.setItem("ny-pill-hidden", "1"); } catch {} }}>×</button>
        </div>
      )}
    </>
  );
}

const COLORS = ["#ffd36b", "#ff7ac8", "#6ee7ff", "#a78bfa", "#ffffff", "#fb923c"];

function FireworksCanvas({ finaleUntil }: { finaleUntil: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fin = useRef(finaleUntil);
  fin.current = finaleUntil;
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const R = (a: number, b: number) => a + Math.random() * (b - a);
    let W = 1, H = 1, raf = 0, running = false, last = performance.now(), t = 0, nextFw = 1.5;
    type Bub = { x: number; y: number; r: number; v: number; ph: number; a: number };
    type Spk = { x: number; y: number; r: number; ph: number; sp: number };
    type Rocket = { x: number; y: number; ty: number; vy: number; c: string };
    type Part = { x: number; y: number; vx: number; vy: number; life: number; dec: number; c: string };
    let bubbles: Bub[] = [], sparks: Spk[] = [];
    const rockets: Rocket[] = [], parts: Part[] = [];

    const populate = () => {
      const mobile = W < 640;
      const nb = Math.min(mobile ? 16 : 46, Math.round(W / 26));
      const ns = Math.min(mobile ? 20 : 54, Math.round(W / 24));
      bubbles = Array.from({ length: nb }, () => ({ x: R(0, W), y: R(0, H), r: R(1.5, 5), v: R(14, 38), ph: R(0, 6.28), a: R(0.15, 0.45) }));
      sparks = Array.from({ length: ns }, () => ({ x: R(0, W), y: R(0, H), r: R(0.8, 2.2), ph: R(0, 6.28), sp: R(0.8, 2.2) }));
    };
    const resize = () => {
      W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      cv.style.width = `${W}px`; cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduce) drawStatic();
    };
    const launch = (big: boolean) => {
      rockets.push({ x: R(W * 0.1, W * 0.9), y: H + 10, ty: R(H * 0.1, H * (big ? 0.55 : 0.45)), vy: -R(330, 470), c: COLORS[(Math.random() * 5) | 0] });
    };
    const burst = (x: number, y: number, c: string, big: boolean) => {
      const n = (big ? R(64, 92) : R(44, 66)) | 0, two = Math.random() < 0.4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + R(-0.05, 0.05), s = R(70, big ? 210 : 170) * (two && i % 2 ? 0.55 : 1);
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, dec: R(0.45, 0.8), c: two && i % 2 ? "#fff" : c });
      }
    };
    const drawBubbles = (dt: number, k: number) => {
      for (const b of bubbles) {
        b.y -= b.v * dt; b.x += Math.sin(t * 1.2 + b.ph) * 10 * dt;
        if (b.y < -10) { b.y = H + 10; b.x = R(0, W); }
        ctx.globalAlpha = b.a * k;
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r);
        g.addColorStop(0, "rgba(255,245,200,.9)"); g.addColorStop(0.6, "rgba(245,181,60,.35)"); g.addColorStop(1, "rgba(245,181,60,.05)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const drawSparks = (k: number) => {
      ctx.fillStyle = "#ffe9a8";
      for (const s of sparks) {
        ctx.globalAlpha = ((Math.sin(t * s.sp + s.ph) + 1) / 2) * 0.8 * k;
        ctx.fillRect(s.x - s.r, s.y - 0.4, s.r * 2, 0.8); ctx.fillRect(s.x - 0.4, s.y - s.r, 0.8, s.r * 2);
      }
      ctx.globalAlpha = 1;
    };
    const drawFw = (dt: number, big: boolean) => {
      nextFw -= dt;
      if (nextFw <= 0) { launch(big); if (big && Math.random() < 0.5) launch(big); nextFw = (big ? 0.22 : 3.2) * R(0.7, 1.4); }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.y += r.vy * dt; r.vy *= 0.985;
        ctx.fillStyle = "rgba(255,230,160,.8)"; ctx.fillRect(r.x - 1, r.y, 2, 8);
        if (r.y <= r.ty || r.vy > -60) { burst(r.x, r.y, r.c, big); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.vy += 90 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.dec * dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life) * 0.9; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.7, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const drawStatic = () => { ctx.clearRect(0, 0, W, H); drawBubbles(0, 1); drawSparks(1); };

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      ctx.clearRect(0, 0, W, H);
      const big = Date.now() < fin.current;
      drawBubbles(dt, 0.8); drawSparks(0.8); drawFw(dt, big);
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
