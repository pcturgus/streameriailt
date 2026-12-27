"use client";
import { useState } from "react";
import { Share2, Check } from "lucide-react";

/** Pasidalinti kanalo puslapiu: telefone atsidaro sistemos meniu, kompiuteryje nukopijuojama nuoroda */
export default function ShareButton({ title, text, className = "" }: { title: string; text: string; className?: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
    } catch { return; /* žmogus atsisakė dalintis */ }
    try {
      await navigator.clipboard.writeText(url);
      setDone(true);
      window.setTimeout(() => setDone(false), 2200);
    } catch {
      window.prompt("Nukopijuokite nuorodą", url);
    }
  }
  return (
    <button type="button" onClick={share} className={`shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 bg-white/[0.05] text-sm font-semibold text-slate-100 hover:bg-white/10 transition-colors ${className}`}>
      {done ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
      {done ? "Nuoroda nukopijuota" : "Pasidalinti"}
    </button>
  );
}
