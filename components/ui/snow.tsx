"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Sniegas visam puslapiui. Canvas yra UŽ turiniu (z-index -5), todėl snaigės nekrenta ant transliacijų kortelių –
// kortelės jas uždengia. Sustoja, kai kortelė naršyklėje paslėpta; „mažiau judesio“ nustatymui – nejuda.
// Admin skydelyje sniego nerodome.
export function Snow() {
  const path = usePathname();
  if (path?.startsWith("/admin")) return null;
  return <SnowCanvas />;
}

function SnowCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 1, height = 1, raf = 0, running = false;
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
      // Tik šešiakampės snaigės – be jokių apvalių „burbuliukų“. Kritimo greitis ~2 kartus lėtesnis.
      if (plane === "far") {
        type = "crystal6"; radius = 2.4 + rand() * 1.2;
        fall = 6 + rand() * 5; op = 0.2 + rand() * 0.22; spin = (rand() - 0.5) * 0.2;
      } else if (plane === "mid") {
        type = "crystal6";
        radius = 2.8 + rand() * 2.4;
        fall = 10 + rand() * 8; op = 0.35 + rand() * 0.38;
        spin = (rand() - 0.5) * 0.6;
      } else {
        type = "crystal6"; radius = 4.5 + rand() * 2.5;
        fall = 16 + rand() * 8; op = 0.28 + rand() * 0.25; spin = (rand() - 0.5) * 0.4;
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
      const count = Math.min(mobile ? 22 : 70, Math.max(10, Math.round(area / (mobile ? 60000 : 38000)))); // ~2 kartus mažiau snaigių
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
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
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
        crystal(f);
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
        f.x += (sway + wind * depth) * 0.6 * dt;
        f.y += Math.max(4, f.fallSpeed - Math.abs(wind) * 0.08) * dt;
        f.rotation += (f.spinSpeed + wind * 0.018) * dt;
        const m = f.radius * 3 + 24;
        if (f.x > width + m) f.x = -m; else if (f.x < -m) f.x = width + m;
        if (f.y > height + m) { const n = create(-m - rand() * 20); n.x = rand() * width; flakes[i] = n; }
      }
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduce || running || document.hidden) return;
      running = true; last = performance.now(); raf = requestAnimationFrame(frame);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    start();
    window.addEventListener("resize", resize);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-[5] h-full w-full" />;
}
