"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";

// Spalvingas judantis fonas visam puslapiui. Dėmės – radial-gradient (be filter: blur), todėl lengvos ir telefonams.
const BLOBS = [
  { c: "rgba(124,58,237,0.6)", size: "70vmax", top: "-25%", left: "-20%", x: [0, 120, -40, 0], y: [0, 80, 160, 0], d: 26 },
  { c: "rgba(59,80,246,0.5)", size: "60vmax", top: "10%", left: "55%", x: [0, -140, -60, 0], y: [0, 120, -40, 0], d: 30 },
  { c: "rgba(192,38,211,0.36)", size: "55vmax", top: "55%", left: "-10%", x: [0, 160, 60, 0], y: [0, -120, -40, 0], d: 34 },
  { c: "rgba(6,182,212,0.3)", size: "50vmax", top: "70%", left: "60%", x: [0, -100, 40, 0], y: [0, -140, -60, 0], d: 28 },
  { c: "rgba(236,72,153,0.24)", size: "40vmax", top: "30%", left: "25%", x: [0, 80, -120, 0], y: [0, -60, 100, 0], d: 38 },
];

// Admin skydelyje spalvingo fono nerodome.
export function AuroraBg() {
  const path = usePathname();
  if (path?.startsWith("/admin")) return null;
  return <AuroraBgInner />;
}

function AuroraBgInner() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {BLOBS.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{ width: b.size, height: b.size, top: b.top, left: b.left, background: `radial-gradient(closest-side, ${b.c}, transparent)` }}
          animate={reduce ? undefined : { x: b.x, y: b.y, scale: [1, 1.15, 0.95, 1] }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      {/* tamsinimas, kad tekstas liktų lengvai skaitomas */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,9,18,0.45),rgba(7,9,18,0.8))]" />
      {/* subtilus tinklelis */}
      <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]" />
    </div>
  );
}

const scrollTimeline = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");

/**
 * Vaivorykštinė juosta viršuje + snaigė jos gale + „Į viršų“ mygtukas su žiedu.
 * Naujose naršyklėse juostą, snaigę ir žiedą judina pati naršyklė (CSS scroll-driven animacija) – slenkant JavaScript nedirba.
 * Kitur – atsarginis variantas: vienas atnaujinimas per kadrą.
 */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const [showTop, setShowTop] = useState(false);

  // slinkimas: tik „Į viršų“ slenkstis (būsena keičiasi retai) ir atsarginis judinimas senoms naršyklėms
  useEffect(() => {
    const css = scrollTimeline();
    let raf = 0;
    const update = () => {
      raf = 0;
      const d = document.documentElement;
      const y = d.scrollTop, max = d.scrollHeight - d.clientHeight;
      const p = max > 0 ? Math.min(1, y / max) : 0;
      if (!css) {
        if (bar.current) bar.current.style.transform = `scaleX(${p})`;
        if (head.current) head.current.style.transform = `translateX(calc(${p} * (100vw - 18px)))`;
        if (ring.current) ring.current.style.strokeDashoffset = String(100 - p * 100);
      }
      setShowTop(y > 700);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);

  return (
    <>
      <div ref={bar} aria-hidden="true" className="scroll-bar" />
      <div ref={head} aria-hidden="true" className="scroll-head"><span className="scroll-head-flake">❄</span></div>
      <AnimatePresence>
        {showTop && (
          <motion.button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Į viršų"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
            className="fixed bottom-5 right-5 z-[90] grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-[#0d0b20]/80 text-white shadow-[0_12px_30px_-10px_rgba(139,92,246,0.7)] sm:backdrop-blur-md"
          >
            <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="top-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" /><stop offset="55%" stopColor="#e879f9" /><stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
              <circle ref={ring} className="scroll-ring" cx="24" cy="24" r="21" fill="none" stroke="url(#top-ring)" strokeWidth="2.5" strokeLinecap="round" pathLength={100} strokeDasharray="100" />
            </svg>
            <ArrowUp className="relative h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
