"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CATS = [
  ["channel", "Kanalas (pridėti, pašalinti, problema)"],
  ["vip", "VIP vieta"],
  ["bug", "Klaida svetainėje"],
  ["other", "Kita"],
] as const;
const MAX = 2000;

export default function ContactForm({ name, initialCategory }: { name: string; initialCategory?: string }) {
  const [category, setCategory] = useState<string>(CATS.some(([v]) => v === initialCategory) ? (initialCategory as string) : "channel");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // spąstai botams
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, message, website }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (r.ok) { setDone(true); setMessage(""); }
      else setErr(j.error ?? "Nepavyko išsiųsti");
    } catch {
      setErr("Nepavyko pasiekti serverio");
    }
    setBusy(false);
  }

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className="glass-panel rounded-2xl !border-emerald-500/35 p-5">
        <p className="text-sm font-semibold text-emerald-300">Žinutė išsiųsta</p>
        <p className="text-xs text-slate-300 mt-1">Ačiū, {name}. Atsakymą pamatysite šiame puslapyje, skiltyje „Jūsų žinutės“, o svetainės viršuje atsiras ženkliukas.</p>
        <button onClick={() => setDone(false)} className="mt-4 text-xs text-indigo-300 hover:text-indigo-200 underline underline-offset-2">Rašyti dar vieną</button>
      </motion.div>
    );
  }
  const field = "glass-input w-full rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none";
  return (
    <motion.form onSubmit={submit} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }} className="glass-panel rounded-2xl p-5 space-y-4">
      <p className="text-xs text-slate-500">Rašote kaip <strong className="text-slate-300">{name}</strong></p>
      <div>
        <label htmlFor="cat" className="block text-xs text-slate-400 mb-1.5">Tema</label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id="cat" className="w-full h-10 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>{CATS.map(([v, l]) => <SelectItem key={v} value={v} className="text-sm">{l}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <label htmlFor="msg" className="block text-xs text-slate-400 mb-1.5">Žinutė</label>
        <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={7} maxLength={MAX} required minLength={10} placeholder="Aprašykite, kuo galime padėti..." className={field} />
        <div className="text-right text-[11px] text-slate-500 mt-1 tabular-nums">{message.length} / {MAX}</div>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Svetainė<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      <AnimatePresence>{err && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role="alert" className="text-xs text-red-300">{err}</motion.p>}</AnimatePresence>
      <Button size="lg" disabled={busy || message.trim().length < 10}>{busy ? "Siunčiama..." : "Siųsti"}</Button>
    </motion.form>
  );
}
