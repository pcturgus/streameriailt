"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, animate } from "framer-motion";
import { GlassSelect } from "@/components/ui/glass-select";

/* Bendri pagalbiniai (kopija, kad šis failas būtų savarankiškas) */
export type Notify = (ok: boolean, text: string) => void;
type Plat = "TWITCH" | "KICK" | "YOUTUBE";
const PL: Record<Plat, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };
const PC: Record<Plat, string> = { TWITCH: "text-purple-400", KICK: "text-emerald-400", YOUTUBE: "text-red-400" };
const inp = "glass-input rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none";
const btn = "px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap";
const card = "glass-card rounded-2xl";

async function call<T = Record<string, unknown>>(url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, { method, headers: body !== undefined ? { "Content-Type": "application/json" } : undefined, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (r.status === 403) window.location.href = "/";
  const data = (await r.json().catch(() => ({}))) as T;
  return { ok: r.ok, status: r.status, data };
}

/* ================= ANIMUOTAS SKAIČIUS ================= */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = Math.round(value).toLocaleString("en-US"); prev.current = value; return; }
    const c = animate(prev.current, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString("en-US"); } });
    prev.current = value;
    return () => c.stop();
  }, [value]);
  return <span ref={ref} className={className}>0</span>;
}

/* ================= KANALO PASIRINKIMAS (paieška rašant) ================= */
type ChHit = { id: string; displayName: string; platform: Plat; status: string; avatarUrl: string | null };
export function ChannelPicker({ onPick, picked }: { onPick: (c: ChHit | null) => void; picked: ChHit | null }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<ChHit[]>([]);
  useEffect(() => {
    if (picked || q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(async () => {
      const r = await call<{ channels: ChHit[] }>(`/api/admin/search?q=${encodeURIComponent(q)}`);
      if (r.ok) setHits(r.data.channels);
    }, 200);
    return () => clearTimeout(t);
  }, [q, picked]);
  if (picked) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs">
        <span className="font-semibold text-white">{picked.displayName}</span><span className={PC[picked.platform]}>{PL[picked.platform]}</span>
        <button onClick={() => { onPick(null); setQ(""); }} className="ml-auto text-slate-400 hover:text-white" aria-label="Pakeisti kanalą">✕</button>
      </div>
    );
  }
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pradėkite rašyti kanalo vardą…" className={`${inp} w-full`} />
      {hits.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full rounded-xl border border-white/10 bg-[#0e0b1d] p-1 shadow-2xl">
          {hits.map((h) => (
            <li key={h.id}><button onClick={() => onPick(h)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white/[0.06]">
              <span className="text-white">{h.displayName}</span><span className={`${PC[h.platform]} text-[11px]`}>{PL[h.platform]}</span>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================= CTRL+K PAIEŠKA ================= */
type SearchRes = { channels: ChHit[]; users: { id: string; displayName: string }[]; clips: { id: string; title: string; channel: string }[]; messages: { id: string; body: string; user: string }[] };
export function SearchPalette({ open, onClose, onChannel, onGo }: { open: boolean; onClose: () => void; onChannel: (id: string) => void; onGo: (tab: "users" | "clips" | "messages") => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchRes | null>(null);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(""); setRes(null); setSel(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);
  useEffect(() => {
    if (!open || q.trim().length < 2) { setRes(null); return; }
    const t = setTimeout(async () => { const r = await call<SearchRes>(`/api/admin/search?q=${encodeURIComponent(q)}`); if (r.ok) { setRes(r.data); setSel(0); } }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const items = useMemo(() => {
    if (!res) return [] as { key: string; kind: string; title: string; sub: string; run: () => void }[];
    return [
      ...res.channels.map((c) => ({ key: `c${c.id}`, kind: "Kanalas", title: c.displayName, sub: PL[c.platform], run: () => onChannel(c.id) })),
      ...res.users.map((u) => ({ key: `u${u.id}`, kind: "Vartotojas", title: u.displayName, sub: "", run: () => onGo("users") })),
      ...res.clips.map((c) => ({ key: `k${c.id}`, kind: "Klipas", title: c.title, sub: c.channel, run: () => onGo("clips") })),
      ...res.messages.map((m) => ({ key: `m${m.id}`, kind: "Žinutė", title: m.body, sub: m.user, run: () => onGo("messages") })),
    ];
  }, [res, onChannel, onGo]);

  function key(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    if (e.key === "Enter" && items[sel]) { items[sel].run(); onClose(); }
    if (e.key === "Escape") onClose();
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-start justify-center bg-[#05030d]/75 px-4 pt-[12vh] sm:backdrop-blur-sm" onClick={onClose}>
          <motion.div initial={{ opacity: 0, y: -16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()} className="glass-panel w-full max-w-xl overflow-hidden !rounded-2xl">
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Ieškoti kanalo, vartotojo, klipo, žinutės…" aria-label="Paieška"
              className="w-full border-b border-white/10 bg-transparent px-5 py-4 text-sm text-white placeholder-slate-500 focus:outline-none" />
            <div className="max-h-80 overflow-y-auto p-2">
              {q.trim().length < 2 ? <p className="px-3 py-6 text-center text-xs text-slate-500">Įrašykite bent 2 raides. Rodyklės ↑ ↓ ir Enter.</p>
                : !res ? <p className="px-3 py-6 text-center text-xs text-slate-500">Ieškoma…</p>
                : items.length === 0 ? <p className="px-3 py-6 text-center text-xs text-slate-500">Nieko nerasta</p>
                : items.map((it, i) => (
                  <button key={it.key} onMouseEnter={() => setSel(i)} onClick={() => { it.run(); onClose(); }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors ${i === sel ? "bg-indigo-500/20" : ""}`}>
                    <span className="w-20 shrink-0 text-[10px] uppercase tracking-wide text-slate-500">{it.kind}</span>
                    <span className="min-w-0 flex-1 truncate text-white">{it.title}</span>
                    <span className="shrink-0 text-slate-500">{it.sub}</span>
                  </button>
                ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ================= KĄ REIKIA PADARYTI ================= */
type Expiring = { id: string; displayName: string; daysLeft: number | null };
export function TodoPanel({ openMessages, expiring, newest24, healthBad, onGo, onKeepAll, onOpen }: {
  openMessages: number; expiring: Expiring[]; newest24: number; healthBad: number;
  onGo: (tab: "messages" | "channels") => void; onKeepAll: () => void; onOpen: (id: string) => void;
}) {
  const soon = expiring.filter((c) => (c.daysLeft ?? 9) <= 0);
  const rows: { key: string; tone: string; icon: string; title: string; sub: string; actions: { label: string; run: () => void }[] }[] = [];
  if (openMessages > 0) rows.push({ key: "m", tone: "bg-rose-500/15 text-rose-300", icon: "✉", title: `${openMessages} neišspręstos žinutės`, sub: "Vartotojai laukia atsakymo", actions: [{ label: "Atidaryti", run: () => onGo("messages") }] });
  if (expiring.length > 0) rows.push({
    key: "e", tone: "bg-amber-500/15 text-amber-300", icon: "⏳",
    title: soon.length ? `${soon.length} kanalai bus pašalinti šiandien` : `${expiring.length} kanalai bus pašalinti per 3 dienas`,
    sub: expiring.slice(0, 4).map((c) => c.displayName).join(", ") + (expiring.length > 4 ? "…" : ""),
    actions: [{ label: "Palikti visus", run: onKeepAll }, { label: "Peržiūrėti", run: () => (expiring[0] ? onOpen(expiring[0].id) : onGo("channels")) }],
  });
  if (healthBad > 0) rows.push({ key: "h", tone: "bg-red-500/15 text-red-300", icon: "!", title: `${healthBad} fono darbai neveikia kaip turėtų`, sub: "Žr. „Fono darbų būklė“ žemiau", actions: [] });
  if (newest24 > 0) rows.push({ key: "n", tone: "bg-indigo-500/15 text-indigo-300", icon: "★", title: `${newest24} nauji kanalai per 24 val.`, sub: "Peržiūrėkite, ar nėra įtartinų", actions: [{ label: "Kanalai", run: () => onGo("channels") }] });
  return (
    <div className={`${card} p-5`}>
      <div className="mb-3 flex items-center gap-2">
        <h3 className="text-sm font-bold text-white">Ką reikia padaryti</h3>
        {rows.length > 0 && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">{rows.length}</span>}
      </div>
      {rows.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">✓</span>
          <div><div className="text-sm font-semibold text-white">Viskas tvarkoje</div><div className="text-xs text-slate-400">Nėra nei neatsakytų žinučių, nei šalinamų kanalų.</div></div>
        </motion.div>
      ) : (
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <motion.li key={r.key} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07, type: "spring", stiffness: 300, damping: 28 }}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 hover:border-white/20 transition-colors">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${r.tone}`}>{r.icon}</span>
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-white">{r.title}</div><div className="truncate text-xs text-slate-500">{r.sub}</div></div>
              <div className="flex gap-2">{r.actions.map((a) => <button key={a.label} onClick={a.run} className={`${btn} border-white/15 text-slate-200 hover:bg-white/[0.08]`}>{a.label}</button>)}</div>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================= ŽENKLIUKAI IR PRANEŠIMAI + DUBLIAI ================= */
type BadgeOpt = { code: string; name: string };
function BadgeGrant({ notify }: { notify: Notify }) {
  const [ch, setCh] = useState<ChHit | null>(null);
  const [opts, setOpts] = useState<BadgeOpt[]>([]);
  const [code, setCode] = useState("");
  const [days, setDays] = useState("31");
  useEffect(() => {
    if (!ch) return;
    call<{ options: BadgeOpt[] }>(`/api/admin/badges?channelId=${ch.id}`).then((r) => { if (r.ok) { setOpts(r.data.options); setCode((c) => c || r.data.options[0]?.code || ""); } });
  }, [ch]);
  async function grant() {
    if (!ch || !code) return notify(false, "Pasirinkite kanalą ir ženkliuką");
    const r = await call("/api/admin/badges", "POST", { channelId: ch.id, code, days: days ? Number(days) : undefined });
    notify(r.ok, r.ok ? "Ženkliukas paskirtas" : "Nepavyko");
  }
  return (
    <div className={`${card} p-5`}>
      <h3 className="text-sm font-bold text-white">Skirti ženkliuką ranka</h3>
      <p className="mb-3 text-xs text-slate-500">Pvz. už konkursą. Kūrėjas gaus pranešimą meniu per kitą ženkliukų atnaujinimą. Nuimti galima kanalo kortelėje.</p>
      <label className="text-[11px] text-slate-500">Kanalas</label>
      <div className="mb-3 mt-1"><ChannelPicker picked={ch} onPick={setCh} /></div>
      <label className="text-[11px] text-slate-500">Ženkliukas</label>
      <GlassSelect value={code} onChange={(e) => setCode(e.target.value)} className={`${inp} mb-3 mt-1 w-full`}>
        {opts.length === 0 && <option value="">Pirma pasirinkite kanalą</option>}
        {opts.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
      </GlassSelect>
      <label className="text-[11px] text-slate-500">Galioja dienų</label>
      <input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 4))} className={`${inp} mb-4 mt-1 w-full`} inputMode="numeric" />
      <button onClick={grant} className={`${btn} border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20`}>Skirti ženkliuką</button>
    </div>
  );
}

function NotifySend({ notify }: { notify: Notify }) {
  const [aud, setAud] = useState("channel");
  const [ch, setCh] = useState<ChHit | null>(null);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!title.trim()) return notify(false, "Įrašykite antraštę");
    if (aud === "channel" && !ch) return notify(false, "Pasirinkite kanalą");
    if (aud !== "channel" && !confirm(aud === "all" ? "Siųsti VISIEMS prisijungusiems kūrėjams?" : "Siųsti dabar gyvai transliuojantiems kūrėjams?")) return;
    setBusy(true);
    const r = await call<{ sent?: number; error?: string }>("/api/admin/notify", "POST", { audience: aud, channelId: ch?.id, title, link });
    setBusy(false);
    notify(r.ok, r.ok ? `Išsiųsta: ${r.data.sent ?? 0}` : r.data.error ?? "Nepavyko");
    if (r.ok) setTitle("");
  }
  return (
    <div className={`${card} p-5`}>
      <h3 className="text-sm font-bold text-white">Siųsti pranešimą kūrėjams</h3>
      <p className="mb-3 text-xs text-slate-500">Pranešimas atsiranda kūrėjo paskyros meniu. Gauti gali tik tie, kurie prisijungė savo paskyra.</p>
      <label className="text-[11px] text-slate-500">Kam</label>
      <GlassSelect value={aud} onChange={(e) => setAud(e.target.value)} className={`${inp} mb-3 mt-1 w-full`}>
        <option value="channel">Vienam kūrėjui</option><option value="live">Dabar gyvai transliuojantiems</option><option value="all">Visiems prisijungusiems kūrėjams</option>
      </GlassSelect>
      {aud === "channel" && <div className="mb-3"><ChannelPicker picked={ch} onPick={setCh} /></div>}
      <label className="text-[11px] text-slate-500">Antraštė</label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="pvz. Pridėkite visus savo kanalus" className={`${inp} mb-3 mt-1 w-full`} />
      <label className="text-[11px] text-slate-500">Nuoroda (nebūtina)</label>
      <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="/zenkliukai" className={`${inp} mb-4 mt-1 w-full`} />
      <button onClick={send} disabled={busy} className={`${btn} border-indigo-500/40 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50`}>{busy ? "Siunčiama…" : "Siųsti"}</button>
    </div>
  );
}

type DupCh = { id: string; name: string; platform: Plat };
type Dup = { merged: number; manual: { key: string; channels: (DupCh & { merged: boolean })[] }[]; owner: { who: string; channels: DupCh[] }[]; similar: { a: DupCh; b: DupCh }[] };
function Duplicates({ onOpen, notify }: { onOpen: (id: string) => void; notify: Notify }) {
  const [d, setD] = useState<Dup | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => call<Dup>("/api/admin/duplicates").then((r) => r.ok && setD(r.data));
  useEffect(() => { load(); }, []);
  const [mm, setMm] = useState<(ChHit | null)[]>([null, null, null]);
  async function merge(id: string, ids: string[], label: string): Promise<boolean> {
    if (!confirm(`Sujungti į vieną kūrėją?\n\n${label}\n\nReitinge, ženkliukuose ir pranešimuose jie bus skaičiuojami kaip vienas žmogus (pirmasis – pagrindinis). Atskirti galima bet kada. Reitingas atsinaujins per ~1 val.`)) return false;
    setBusy(id);
    const r = await call<{ error?: string }>("/api/admin/merge", "POST", { channelIds: ids });
    setBusy(null);
    notify(r.ok, r.ok ? "Sujungta. Reitingas atsinaujins per ~1 val." : r.data.error ?? "Nepavyko");
    load();
    return r.ok;
  }
  async function split(channelId: string) {
    setBusy(channelId);
    const r = await call("/api/admin/merge", "DELETE", { channelId });
    setBusy(null);
    notify(r.ok, r.ok ? "Atskirta" : "Nepavyko");
    load();
  }
  const chip = (c: DupCh) => (
    <button key={c.id} onClick={() => onOpen(c.id)} className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs hover:border-indigo-400/50">
      <span className="text-white">{c.name}</span> <span className={PC[c.platform]}>{PL[c.platform]}</span>
    </button>
  );
  const mergeBtn = (id: string, ids: string[], label: string) => (
    <button onClick={() => merge(id, ids, label)} disabled={busy === id} className={`${btn} ml-auto border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50`}>{busy === id ? "Jungiama…" : "Sujungti"}</button>
  );
  return (
    <div className={`${card} p-5 lg:col-span-2`}>
      <h3 className="text-sm font-bold text-white">Dubliai ir tie patys žmonės</h3>
      <p className="mb-4 text-xs text-slate-500">Tas pats vardas skirtingose platformose sujungiamas automatiškai. Čia matote atvejus, kai tas pats žmogus gali būti skaičiuojamas kaip keli, ir galite juos sujungti.</p>
      {!d ? <p className="text-xs text-slate-500">Kraunama…</p> : (
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-xs text-slate-300"><span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">{d.merged}</span> kūrėjai sujungti iš kelių platformų (automatiškai arba jūsų)</div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-1 text-xs font-semibold text-slate-200">Sujungti rankiniu būdu</div>
            <p className="mb-2 text-[11px] text-slate-500">Kai to paties žmogaus kanalai turi visiškai skirtingus vardus. Pasirinkite 2–3 kanalus; pirmasis tampa pagrindiniu.</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {mm.map((c, i) => (
                <div key={i}>
                  <div className="mb-1 text-[11px] text-slate-500">{i === 0 ? "Pagrindinis kanalas" : i === 1 ? "Antras kanalas" : "Trečias (nebūtina)"}</div>
                  <ChannelPicker picked={c} onPick={(x) => setMm(mm.map((y, j) => (j === i ? x : y)))} />
                </div>
              ))}
            </div>
            <div className="mt-3">
              <button
                disabled={new Set(mm.filter(Boolean).map((c) => c!.id)).size < 2 || busy === "mm"}
                onClick={async () => {
                  const picked = mm.filter(Boolean) as ChHit[];
                  const ok = await merge("mm", [...new Set(picked.map((c) => c.id))], picked.map((c) => `${c.displayName} (${PL[c.platform]})`).join(" + "));
                  if (ok) setMm([null, null, null]);
                }}
                className={`${btn} border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50`}
              >{busy === "mm" ? "Jungiama…" : "Sujungti pasirinktus"}</button>
            </div>
          </div>
          {d.manual.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-200">Jūsų sujungti ({d.manual.length})</div>
              <ul className="space-y-2">
                {d.manual.map((g) => (
                  <li key={g.key} className="flex flex-wrap items-center gap-2">
                    {g.channels.map((c) => (
                      <span key={c.id} className="inline-flex items-center gap-1">
                        {chip(c)}
                        {c.merged && <button onClick={() => split(c.id)} disabled={busy === c.id} title="Atskirti šį kanalą" className="text-[11px] text-amber-300 hover:text-amber-200 disabled:opacity-50">atskirti</button>}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-200">Vienas prisijungęs vartotojas, skirtingi vardai ({d.owner.length})</div>
            {d.owner.length === 0 ? <p className="text-xs text-slate-500">Tokių nėra.</p> : (
              <ul className="space-y-2">{d.owner.map((o, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2"><span className="text-xs text-slate-500">{o.who}:</span>{o.channels.map(chip)}{mergeBtn(`o${i}`, o.channels.map((c) => c.id), o.channels.map((c) => c.name).join(" + "))}</li>
              ))}</ul>
            )}
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-200">Panašūs vardai skirtingose platformose ({d.similar.length})</div>
            {d.similar.length === 0 ? <p className="text-xs text-slate-500">Panašių nerasta.</p> : (
              <ul className="space-y-2">{d.similar.map((s, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2">{chip(s.a)}<span className="text-slate-600">≈</span>{chip(s.b)}{mergeBtn(`s${i}`, [s.a.id, s.b.id], `${s.a.name} + ${s.b.name}`)}</li>
              ))}</ul>
            )}
            <p className="mt-2 text-[11px] text-slate-600">Prieš jungdami patikrinkite, ar tai tikrai tas pats žmogus: panašūs vardai kartais priklauso skirtingiems žmonėms.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function ToolsTab({ notify, openDrawer }: { notify: Notify; openDrawer: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <BadgeGrant notify={notify} />
      <NotifySend notify={notify} />
      <Duplicates onOpen={openDrawer} notify={notify} />
    </div>
  );
}
