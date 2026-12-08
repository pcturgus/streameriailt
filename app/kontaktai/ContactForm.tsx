"use client";

import { useState } from "react";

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
      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-5">
        <p className="text-sm font-semibold text-emerald-300">Žinutė išsiųsta</p>
        <p className="text-xs text-slate-300 mt-1">Ačiū, {name}. Atsakymą pamatysite šiame puslapyje, skiltyje „Jūsų žinutės“, o svetainės viršuje atsiras ženkliukas.</p>
        <button onClick={() => setDone(false)} className="mt-4 text-xs text-indigo-300 hover:text-indigo-200 underline underline-offset-2">Rašyti dar vieną</button>
      </div>
    );
  }
  const field = "w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500";
  return (
    <form onSubmit={submit} className="rounded-xl bg-slate-900/60 border border-slate-800 p-5 space-y-4">
      <p className="text-xs text-slate-500">Rašote kaip <strong className="text-slate-300">{name}</strong></p>
      <div>
        <label htmlFor="cat" className="block text-xs text-slate-400 mb-1.5">Tema</label>
        <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
          {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="msg" className="block text-xs text-slate-400 mb-1.5">Žinutė</label>
        <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={7} maxLength={MAX} required minLength={10} placeholder="Aprašykite, kuo galime padėti..." className={field} />
        <div className="text-right text-[11px] text-slate-500 mt-1 tabular-nums">{message.length} / {MAX}</div>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Svetainė<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      {err && <p role="alert" className="text-xs text-red-300">{err}</p>}
      <button disabled={busy || message.trim().length < 10} className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors">{busy ? "Siunčiama..." : "Siųsti"}</button>
    </form>
  );
}
