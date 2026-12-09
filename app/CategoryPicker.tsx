"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X, Check } from "lucide-react";

export type CatItem = { name: string; count: number };

/** Visų kategorijų langas su paieška (atidaromas iš „Daugiau“) */
export default function CategoryPicker({ open, onClose, items, value, onPick }: {
  open: boolean; onClose: () => void; items: CatItem[]; value: string; onPick: (name: string) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    setQ("");
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    input.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  if (!open || !mounted) return null;
  const s = q.trim().toLowerCase();
  const list = items.filter((i) => !s || i.name.toLowerCase().includes(s));
  // Portalas į body, kad lango neuždengtų prilipusi antraštė
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Kategorijos">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex w-full sm:max-w-md max-h-[85dvh] flex-col rounded-t-2xl sm:rounded-2xl border border-slate-700 bg-[#0D101B] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-slate-800 p-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti kategorijos..." className="w-full rounded-lg border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none" />
          </div>
          <button onClick={onClose} aria-label="Uždaryti" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-2">
          <button onClick={() => { onPick(""); onClose(); }} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${value === "" ? "bg-indigo-600/20 text-white" : "text-slate-300 hover:bg-white/5"}`}>
            <span>Visos kategorijos</span>{value === "" && <Check className="h-4 w-4 text-indigo-300" />}
          </button>
          {list.map((i) => (
            <button key={i.name} onClick={() => { onPick(i.name); onClose(); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${value === i.name ? "bg-indigo-600/20 text-white" : "text-slate-300 hover:bg-white/5"}`}>
              <span className="truncate">{i.name}</span>
              <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-slate-500">{i.count}{value === i.name && <Check className="h-4 w-4 text-indigo-300" />}</span>
            </button>
          ))}
          {list.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500">Tokios kategorijos nerasta</p>}
        </div>
      </div>
    </div>,
    document.body
  );
}
