"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BADGES, BADGE_ORDER, RARITY_LABEL, durationText, pickInfos, scopeText, type BadgeInfo } from "@/lib/badges";
import { BadgePill } from "@/components/BadgePill";

// Ženkliukai – neoniniai piluliukai (žr. BadgePill.tsx). w – tik dydžio užuomina: nuo 100 – didelis (profilis), kitaip kompaktiškas

export function BadgeSticker({ code, w = 80 }: { code: string; w?: number }) {
  const def = BADGES[code];
  if (!def) return null;
  return <BadgePill code={code} size={w >= 100 ? "profile" : "card"} />;
}

const RAR_CLS: Record<string, string> = { common: "text-slate-300", rare: "text-sky-300", epic: "text-purple-300", legend: "text-amber-300" };

// Užvedus pelę (arba paspaudus telefone) ženkliukas gerokai padidėja ir šalia parodoma, už ką, už kokį laikotarpį ir kiek laiko jis bus
function BadgeHover({ info, children, className = "" }: { info: BadgeInfo; children: React.ReactNode; className?: string }) {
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
    <span ref={ref} tabIndex={0} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={() => (pos ? hide() : show())} className={`relative inline-flex outline-none hover:z-10 focus:z-10 ${className}`}>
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

// „+N“: likusių ženkliukų sąrašas užvedus pelę (arba paspaudus telefone)
function MoreChip({ list, className = "" }: { list: BadgeInfo[]; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const below = r.top < 300;
    setPos({ x: Math.min(Math.max(r.left + r.width / 2, 160), window.innerWidth - 160), y: below ? r.bottom + 10 : r.top - 10, below });
  };
  const hide = () => setPos(null);
  useEffect(() => {
    if (!pos) return;
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [pos]);
  return (
    <span ref={ref} tabIndex={0} role="button" aria-label={`Dar ${list.length} ženkliukai`} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={() => (pos ? hide() : show())} className={`bpill-more outline-none ${className}`}>
      +{list.length}
      {pos && createPortal(
        <span role="tooltip" style={{ position: "fixed", left: pos.x, top: pos.y, transform: `translate(-50%, ${pos.below ? "0" : "-100%"})` }}
          className="z-[100] pointer-events-none flex w-72 max-w-[calc(100vw-24px)] flex-col items-start gap-2 rounded-xl border border-slate-600 bg-slate-950/95 px-3.5 py-3 text-left shadow-2xl">
          {list.map((i) => (
            <span key={i.code} className="flex w-full flex-col items-start gap-0.5">
              <BadgePill code={i.code} size="card" />
              <span className="text-[11px] leading-snug text-slate-400">{BADGES[i.code]?.how}</span>
            </span>
          ))}
        </span>,
        document.body
      )}
    </span>
  );
}

// Eilutė ženkliukų (gyvose kortelėse prie vardo). Kas netelpa (daugiau nei max), sutraukiama į „+N“
export default function BadgeRow({ items, w = 64, max = 2, className = "" }: { items: BadgeInfo[]; w?: number; max?: number; className?: string }) {
  const all = pickInfos(items, 50);
  if (!all.length) return null;
  const shown = all.slice(0, max);
  const hidden = all.slice(max);
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      {shown.map((i, idx) => (
        <BadgeHover key={i.code} info={i} className={idx >= 1 ? "bp-x2" : ""}>
          <BadgeSticker code={i.code} w={w} />
        </BadgeHover>
      ))}
      {hidden.length > 0 && <MoreChip list={hidden} className="bp-more-d" />}
      {all.length > 1 && <MoreChip list={all.slice(1)} className="bp-more-m" />}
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
