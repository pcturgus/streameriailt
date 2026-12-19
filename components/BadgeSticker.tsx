"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BADGES, BADGE_ORDER, RARITY_LABEL, durationText, pickInfos, scopeText, type BadgeInfo } from "@/lib/badges";
import { PixelBadge } from "@/components/PixelBadge";

// Ženkliukai piešiami pikseliais (žr. PixelBadge.tsx). w – tik dydžio užuomina: didesnis w = didesnis ženkliukas
const scaleFor = (w: number) => (w >= 100 ? 2 : w >= 54 ? 1.75 : 1.5);

export function BadgeSticker({ code, w = 80 }: { code: string; w?: number }) {
  const def = BADGES[code];
  if (!def) return null;
  return <PixelBadge code={code} scale={scaleFor(w)} name={def.name} />;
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
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
