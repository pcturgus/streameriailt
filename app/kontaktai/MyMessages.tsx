"use client";

import { useCallback, useEffect, useState } from "react";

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
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder="Rašykite atsakymą..." className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
      <div className="mt-1.5 flex items-center gap-3">
        <button type="submit" disabled={busy || text.trim().length < 2} className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-50">{busy ? "Siunčiama..." : "Siųsti"}</button>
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
        {items.map((m) => (
          <div key={m.id} className={`rounded-xl border p-4 ${m.unseen ? "border-emerald-500/50 bg-emerald-500/[0.06]" : "border-slate-800 bg-slate-900/60"}`}>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">{CAT[m.category] ?? m.category}</span>
              <span>{fmt(m.createdAt)}</span>
              {m.resolved ? <span className="ml-auto text-emerald-300 font-semibold">Išspręsta</span> : m.unseen ? <span className="ml-auto text-emerald-300 font-semibold">Naujas atsakymas</span> : null}
            </div>
            <div className="mt-2 space-y-2">
              {m.thread.map((t, i) => (
                <div key={i} className={`max-w-[94%] rounded-lg border p-3 ${t.fromAdmin ? "ml-auto border-indigo-500/30 bg-indigo-500/[0.07]" : "border-slate-800 bg-slate-950/60"}`}>
                  <div className={`text-[11px] font-semibold ${t.fromAdmin ? "text-indigo-300" : "text-slate-400"}`}>{t.fromAdmin ? "Administratorius" : "Jūs"} · {fmt(t.at)}</div>
                  <p className="mt-1 text-sm text-slate-100 whitespace-pre-wrap break-words">{t.body}</p>
                </div>
              ))}
            </div>
            {m.resolved ? (
              <p className="mt-3 text-[11px] text-slate-500">Pokalbis išspręstas. Jei reikia, parašykite naują žinutę viršuje.</p>
            ) : m.canReply ? (
              <Followup id={m.id} onSent={() => load(false)} />
            ) : (
              <p className="mt-3 text-[11px] text-slate-500">Dar laukiama atsakymo.</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
