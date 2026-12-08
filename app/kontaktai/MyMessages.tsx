"use client";

import { useEffect, useState } from "react";

type Item = { id: string; category: string; body: string; createdAt: string; reply: string | null; repliedAt: string | null; unseen: boolean };
const CAT: Record<string, string> = { channel: "Kanalas", vip: "VIP vieta", bug: "Klaida", other: "Kita" };

function fmt(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("lt-LT", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export default function MyMessages() {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch("/api/contact", { cache: "no-store" });
        const j = (await r.json()) as { items: Item[]; unseen: number };
        if (!alive) return;
        setItems(j.items ?? []);
        // atsakymai parodyti – pažymime kaip matytus (ženkliukas viršuje išnyks kitą kartą)
        if (j.unseen > 0) fetch("/api/contact/seen", { method: "POST" }).catch(() => {});
      } catch {
        if (alive) setItems([]);
      }
    })();
    return () => { alive = false; };
  }, []);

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
              {m.unseen && <span className="ml-auto text-emerald-300 font-semibold">Naujas atsakymas</span>}
            </div>
            <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap break-words">{m.body}</p>
            {m.reply ? (
              <div className="mt-3 rounded-lg border border-indigo-500/30 bg-indigo-500/[0.07] p-3">
                <div className="text-[11px] text-indigo-300 font-semibold">Administratoriaus atsakymas · {fmt(m.repliedAt)}</div>
                <p className="mt-1 text-sm text-slate-100 whitespace-pre-wrap break-words">{m.reply}</p>
              </div>
            ) : (
              <p className="mt-3 text-[11px] text-slate-500">Dar laukiama atsakymo.</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
