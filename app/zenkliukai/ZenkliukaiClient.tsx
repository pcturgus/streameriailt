"use client";
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

type Ch = { id: string; name: string; login: string; platform: string; rank: number };
const SITE = "https://streameriai.lt";
const PL: Record<string, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };

function CodeBox({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); } catch { window.prompt("Nukopijuokite", value); return; }
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  }
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-xs font-semibold text-slate-300">{label}</div>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white transition-colors">
          {done ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}{done ? "Nukopijuota" : "Kopijuoti"}
        </button>
      </div>
      <textarea readOnly value={value} rows={3} onFocus={(e) => e.currentTarget.select()} className="glass-input w-full rounded-xl px-3 py-2 text-xs text-slate-200 font-mono resize-none" />
    </div>
  );
}

export default function ZenkliukaiClient({ channels, initialId, fromMe }: { channels: Ch[]; initialId: string; fromMe: boolean }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(initialId);
  const cur = channels.find((c) => c.id === sel) ?? null;
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return channels.filter((c) => c.name.toLowerCase().includes(t) || c.login.toLowerCase().includes(t)).slice(0, 8);
  }, [q, channels]);

  const img = cur ? `${SITE}/zenkliukas/${cur.id}` : "";
  const link = cur ? `${SITE}/k/${cur.id}` : "";
  const alt = cur ? `${cur.name} – #${cur.rank} Lietuvos streamerių reitinge (Streameriai.Lt)` : "";

  return (
    <main className="min-h-screen text-slate-100">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <a href="/" className="glass-input inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-indigo-300 hover:text-white transition-colors">← Grįžti į Streameriai.Lt</a>
        <div className="glass-panel mt-6 rounded-2xl px-5 py-6 sm:px-8 sm:py-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">Ženkliukas tavo kanalui</h1>
          <p className="text-sm text-slate-300 leading-relaxed">Parodyk savo vietą Lietuvos streamerių reitinge. Įdėk ženkliuką į Twitch „Apie“ skiltį, Kick ar YouTube aprašymą, Discord ar savo svetainę. Jis <b>atsinaujina pats</b>: kai pasikeičia tavo vieta, pasikeičia ir paveikslėlis, nieko daryti iš naujo nereikia.</p>

          {fromMe && cur && <p className="mt-4 text-xs text-emerald-300">Radome tavo kanalą: {cur.name}.</p>}

          <label className="block mt-6 text-xs font-semibold text-slate-300 mb-1.5" htmlFor="kanalas">Surask savo kanalą</label>
          <input id="kanalas" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Įrašyk kanalo vardą" autoComplete="off" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-slate-100" />
          {results.length > 0 && (
            <ul className="mt-2 rounded-xl border border-white/10 divide-y divide-white/5 overflow-hidden">
              {results.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => { setSel(c.id); setQ(""); }} className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-white/[0.06] transition-colors">
                    <span className="truncate">{c.name} <span className="text-xs text-slate-400">· {PL[c.platform] ?? c.platform}</span></span>
                    <span className="text-xs font-semibold text-amber-300 shrink-0">#{c.rank}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {q.trim() && results.length === 0 && <p className="mt-2 text-xs text-slate-400">Tokio kanalo reitinge nėra. Ženkliukas prieinamas kanalams, kurie transliavo per pastarąsias 30 dienų.</p>}

          {cur ? (
            <div className="mt-7">
              <div className="text-xs font-semibold text-slate-300 mb-2">Tavo ženkliukas</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/zenkliukas/${cur.id}`} alt={alt} width={300} height={80} className="rounded-2xl max-w-full h-auto" style={{ width: 300 }} />
              <CodeBox label="Nuoroda į paveikslėlį (Twitch skydeliams, Discord)" value={img} />
              <CodeBox label="HTML kodas (svetainei ar aprašymui)" value={`<a href="${link}" target="_blank"><img src="${img}" width="300" alt="${alt}"></a>`} />
              <CodeBox label="Markdown (Kick, Discord, GitHub)" value={`[![${alt}](${img})](${link})`} />
              <p className="mt-5 text-xs text-slate-400 leading-relaxed">Twitch: Kanalas → Apie → Skydeliai → pridėk paveikslėlio skydelį, įklijuok paveikslėlio nuorodą, o skydelio nuorodoje įrašyk {link}.</p>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
