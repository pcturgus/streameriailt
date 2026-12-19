"use client";

import { useEffect, useId, useRef } from "react";
import { PH, PIXEL, drawPixelBadge, newState, pixelWidth, type PixelState } from "@/components/pixelBadge";

// Vienas bendras laikrodis visiems ženkliukams: ~20 kadrų/s, piešia tik matomus
type Item = { cv: HTMLCanvasElement; code: string; st: PixelState; visible: boolean };
const items = new Set<Item>();
let timer: number | null = null;
const T0 = typeof performance !== "undefined" ? performance.now() : 0;

function tick() {
  if (document.hidden) return;
  const t = (performance.now() - T0) / 1000;
  items.forEach((it) => {
    if (!it.visible) return;
    const cx = it.cv.getContext("2d");
    if (cx) drawPixelBadge(cx, it.code, t, it.st);
  });
}
function start() { if (timer === null) timer = window.setInterval(tick, 80); }
function stop() { if (timer !== null && items.size === 0) { window.clearInterval(timer); timer = null; } }

export function PixelBadge({ code, scale = 2, name }: { code: string; scale?: number; name?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const raw = useId();
  const W = pixelWidth(code);
  const color = PIXEL[code]?.rarity === "legend" ? "rgba(255,200,60,.55)" : "rgba(160,130,255,.35)";

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !W) return;
    const seed = [...raw].reduce((a, c) => a + c.charCodeAt(0), 7);
    const it: Item = { cv, code, st: newState(seed * 37), visible: true };
    const cx = cv.getContext("2d");
    if (cx) drawPixelBadge(cx, code, 0, it.st);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      it.visible = false;
      io = new IntersectionObserver((es) => { for (const e of es) it.visible = e.isIntersecting; }, { rootMargin: "80px" });
      io.observe(cv);
    }
    items.add(it);
    start();
    return () => { io?.disconnect(); items.delete(it); stop(); };
  }, [code, W, raw]);

  if (!W) return null;
  return (
    <canvas
      ref={ref}
      width={W}
      height={PH}
      role="img"
      aria-label={name ?? PIXEL[code]?.text}
      className="bs-b"
      style={{ width: W * scale, height: PH * scale, imageRendering: "pixelated", filter: `drop-shadow(0 0 4px ${color})` }}
    />
  );
}
