"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";

type Bubble = { fromAdmin: boolean; body: string; at: string };
type Item = { id: string; category: string; createdAt: string; resolved: boolean; canReply: boolean; unseen: boolean; thread: Bubble[] };
const CAT: Record<string, string> = { channel: "Kanalas", vip: "VIP vieta", bug: "Klaida", other: "Kita" };

function fmt(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("lt-LT", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function Followup({ id, onSent }: { id: string; onSent: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/contact/reply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, message: text }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (r.ok) { setText(""); onSent(); } else setErr(j.error ?? "Nepavyko išsiųsti");
    } catch {
      setErr("Nepavyko pasiekti serverio");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={send} className="mt-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder="Rašykite atsakymą..." className="glass-input w-full rounded-lg px-3 py-2 text-sm text-white focus:outline-none" />
      <div className="mt-1.5 flex items-center gap-3">
        <Button type="submit" size="sm" disabled={busy || text.trim().length < 2}>{busy ? "Siunčiama..." : "Siųsti"}</Button>
        {err && <span className="text-xs text-red-400">{err}</span>}
        <span className="ml-auto text-[11px] text-slate-500 tabular-nums">{text.length} / 2000</span>
      </div>
    </form>
  );
}

export default function MyMessages() {
  const [items, setItems] = useState<Item[] | null>(null);

  const load = useCallback(async (markSeen: boolean) => {
    try {
      const r = await fetch("/api/contact", { cache: "no-store" });
      const j = (await r.json()) as { items: Item[]; unseen: number };
      setItems(j.items ?? []);
      // atsakymai parodyti, todėl pažymime kaip matytus (ženkliukas viršuje išnyks kitą kartą)
      if (markSeen && j.unseen > 0) fetch("/api/contact/seen", { method: "POST" }).catch(() => {});
    } catch {
      setItems((v) => v ?? []);
    }
  }, []);
  useEffect(() => { load(true); }, [load]);

  if (!items || items.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold text-white mb-3">Jūsų žinutės</h2>
      <div className="space-y-3">
        {items.map((m, mi) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: Math.min(mi, 6) * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
            className={`glass-card rounded-xl p-4 ${m.unseen ? "!border-emerald-500/50 !bg-emerald-500/[0.07]" : ""}`}>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="px-1.5 py-0.5 rounded-md bg-white/[0.07] border border-white/10 text-slate-300">{CAT[m.category] ?? m.category}</span>
              <span>{fmt(m.createdAt)}</span>
              {m.resolved ? <span className="ml-auto text-emerald-300 font-semibold">Išspręsta</span> : m.unseen ? <span className="ml-auto text-emerald-300 font-semibold">Naujas atsakymas</span> : null}
            </div>
            <div className="mt-2 space-y-2">
              <AnimatePresence initial={false}>
              {m.thread.map((t, i) => (
                <motion.div key={i} layout initial={{ opacity: 0, x: t.fromAdmin ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  className={`max-w-[94%] rounded-2xl border p-3 ${t.fromAdmin ? "ml-auto rounded-br-md border-indigo-400/30 bg-gradient-to-br from-indigo-500/[0.16] to-violet-500/[0.08]" : "rounded-bl-md border-white/10 bg-white/[0.04]"}`}>
                  <div className={`text-[11px] font-semibold ${t.fromAdmin ? "text-indigo-300" : "text-slate-400"}`}>{t.fromAdmin ? "Administratorius" : "Jūs"} · {fmt(t.at)}</div>
                  <p className="mt-1 text-sm text-slate-100 whitespace-pre-wrap break-words">{t.body}</p>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
            {m.resolved ? (
              <p className="mt-3 text-[11px] text-slate-500">Pokalbis išspręstas. Jei reikia, parašykite naują žinutę viršuje.</p>
            ) : m.canReply ? (
              <Followup id={m.id} onSent={() => load(false)} />
            ) : (
              <p className="mt-3 text-[11px] text-slate-500">Dar laukiama atsakymo.</p>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
