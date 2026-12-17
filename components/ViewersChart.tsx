"use client";
import { useState } from "react";
import { GrowBar } from "@/components/ui/motion";

type Bar = { label: string; v: number };
const nf = (n: number) => n.toLocaleString("lt-LT");

/** Žiūrovų per 30 dienų grafikas: užvedus pelę arba paspaudus (telefone) stulpelį parodomas skaičius */
export default function ViewersChart({ bars, max }: { bars: Bar[]; max: number }) {
  const [active, setActive] = useState<number | null>(null);
  const a = active === null ? null : bars[active];
  const pos = active === null ? 0 : active / (bars.length - 1);
  return (
    <div onMouseLeave={() => setActive(null)}>
      <div className="relative flex items-end gap-1 h-28">
        {bars.map((b, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${b.label}: ${b.v ? `${nf(b.v)} žiūrovų` : "netransliavo"}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(active === i ? null : i)}
            className="flex-1 h-full flex items-end cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-indigo-400 rounded-sm"
          >
            <GrowBar
              delay={i * 0.015}
              className={`w-full rounded-t-[3px] transition-[filter] ${active === i ? "brightness-125" : ""} ${b.v ? "bg-gradient-to-t from-indigo-600/70 to-violet-400/90 shadow-[0_0_12px_rgba(139,92,246,0.35)]" : "bg-white/[0.06]"}`}
              height={`${b.v ? Math.max(6, (b.v / max) * 100) : 4}%`}
            />
          </button>
        ))}
        {a && (
          <div
            className="pointer-events-none absolute bottom-full mb-2 z-10 whitespace-nowrap rounded-lg border border-white/15 bg-[#120d24] px-2.5 py-1.5 text-xs shadow-xl"
            style={{ left: `${pos * 100}%`, transform: `translateX(-${pos * 100}%)` }}
          >
            <span className="text-slate-400">{a.label}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span className="font-semibold text-white">{a.v ? `${nf(a.v)} žiūrovų` : "netransliavo"}</span>
          </div>
        )}
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 mt-2"><span>{bars[0].label}</span><span>{bars[bars.length - 1].label}</span></div>
    </div>
  );
}
