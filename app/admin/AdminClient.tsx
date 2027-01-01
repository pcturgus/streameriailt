"use client";

import { VIP_KINDS, VIP_KIND_KEYS, vipKind } from "@/lib/vip";
import { useCallback, useEffect, useState } from "react";
import ScheduleEditor from "@/components/ScheduleEditor";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { GlassSelect } from "@/components/ui/glass-select";
import BadgeRow from "@/components/BadgeSticker";
import type { BadgeInfo } from "@/lib/badges";
import { parseSchedule, serializeSchedule } from "@/lib/vipSchedule";
import { CountUp, SearchPalette, TodoPanel, ToolsTab } from "./extras";

type Plat = "TWITCH" | "KICK" | "YOUTUBE";
type Status = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
type Ch = {
  id: string; platform: Plat; login: string; displayName: string; avatarUrl: string | null; url: string;
  status: Status; verified: boolean; platformVerified: boolean; followers: number; createdAt: string; activatedAt: string;
  lastLive: string | null; isLive: boolean; daysLeft: number | null; ownerName: string | null; adminNote: string | null;
  removedReason: string | null; removedAt: string | null;
};
type Counts = { active: number; removed: number; blocked: number; live: number; users: number; new24h: number };
type ListData = { items: Ch[]; total: number; page: number; totalPages: number; counts: Counts };
type Health = { job: string; label: string; status: "ok" | "stale" | "error" | "never"; lastRunAt: string | null; lastOkAt: string | null; lastError: string | null; note: string | null; every: number };
type Overview = {
  counts: Counts; expiring: Ch[]; newest: Ch[]; rankingDate: string | null;
  health: Health[];
  platforms: { platform: Plat; live: number; channels: number }[];
  series: { date: string; active: number; hours: number; viewers: number; newChannels: number }[];
  openMessages: number; days: number;
};
type VipRow = { id: string; platform: Plat; login: string; displayName: string; avatarUrl: string | null; url: string | null; title: string | null; game: string | null; about: string | null; schedule: string | null; discordUrl: string | null; instagramUrl: string | null; tiktokUrl: string | null; websiteUrl: string | null; kind: string; startsAt: string; endsAt: string; state: "active" | "scheduled" | "expired" };
type Detail = {
  channel: Ch & { platformId: string; language: string };
  liveTitle: string | null; rank: number | null; rankTotal: number; score: number | null;
  avgViewers: number | null; hours30: number; peak30: number; clips: number;
};
type Clip = {
  id: string; title: string; views: number; hidden: boolean; thumbnailUrl: string | null; embedUrl: string | null;
  durationSec: number; createdAt: string; platform: Plat; platformId: string; channelName: string; channelUrl: string; channelLogin: string;
  gameName: string | null; postedAt: string | null;
};
type ClipMeta = { total: number; limit: number; games: { name: string; n: number }[]; channels: { login: string; name: string; n: number }[] };
type UserRow = { id: string; displayName: string; avatarUrl: string | null; isAdmin: boolean; blockedAt: string | null; createdAt: string; providers: string[]; channels: { id: string; displayName: string; platform: Plat; status: Status }[] };
type LogRow = { id: string; adminName: string; action: string; target: string; createdAt: string };
type Notify = (ok: boolean, text: string) => void;
type Shared = { refreshKey: number; notify: Notify; bump: () => void; openDrawer: (id: string) => void };
type Tab = "overview" | "channels" | "creators" | "clips" | "vip" | "users" | "messages" | "tools" | "logs";

const PL: Record<Plat, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };
const PC: Record<Plat, string> = { TWITCH: "text-purple-400", KICK: "text-emerald-400", YOUTUBE: "text-red-400" };
const ST: Record<Status, { label: string; cls: string }> = {
  APPROVED: { label: "Patvirtintas", cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  EXPIRED: { label: "Pašalintas", cls: "bg-slate-500/10 text-slate-400 border-slate-500/30" },
  REJECTED: { label: "Užblokuotas", cls: "bg-red-500/10 text-red-400 border-red-500/30" },
  PENDING: { label: "Laukia", cls: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
};
const inp = "glass-input rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none";
const btn = "px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap";
const card = "glass-card rounded-xl";

function ago(iso: string | null): string {
  if (!iso) return "–";
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000));
  if (m < 1) return "ką tik";
  if (m < 60) return `prieš ${m} min.`;
  const h = Math.floor(m / 60);
  if (h < 24) return `prieš ${h} val.`;
  return `prieš ${Math.floor(h / 24)} d.`;
}
const REASON: Record<string, string> = {
  AUTO: "automatiškai (per ilgai netransliavo)", ADMIN: "pašalino administratorius",
  BLOCKED: "užblokavo administratorius", CLEANUP: "išvalyta (ne žaidimų kategorija)",
};
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("lt-LT") : "–");
const fmt = (n: number) => n.toLocaleString("en-US");

async function call<T = Record<string, unknown>>(url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (r.status === 403) window.location.href = "/";
  const data = (await r.json().catch(() => ({}))) as T;
  return { ok: r.ok, status: r.status, data };
}

function StatusBadge({ c }: { c: Ch }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`px-2 py-0.5 rounded-md border text-[11px] ${ST[c.status].cls}`}>{ST[c.status].label}</span>
      {c.isLive && <span className="px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[11px] text-red-300 font-semibold">GYVAI</span>}
      {c.status === "APPROVED" && c.daysLeft !== null && c.daysLeft <= 3 && (
        <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
          {c.daysLeft <= 0 ? "bus pašalintas netrukus" : `pašalinimas po ${c.daysLeft} d.`}
        </span>
      )}
    </div>
  );
}

function Avatar({ c }: { c: { displayName: string; avatarUrl: string | null } }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (c.avatarUrl) return <img src={c.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-700" />;
  return <div className="w-9 h-9 rounded-lg bg-slate-800 shrink-0 flex items-center justify-center text-xs font-bold text-white">{c.displayName[0]}</div>;
}

function Pg({ page, totalPages, total, set }: { page: number; totalPages: number; total: number; set: (n: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
      <span>Puslapis {page} iš {totalPages} ({total})</span>
      <div className="flex gap-1">
        <button disabled={page <= 1} onClick={() => set(page - 1)} className="glass-input px-3 py-1.5 rounded-md hover:bg-white/[0.08] transition-colors disabled:opacity-40">‹ Atgal</button>
        <button disabled={page >= totalPages} onClick={() => set(page + 1)} className="glass-input px-3 py-1.5 rounded-md hover:bg-white/[0.08] transition-colors disabled:opacity-40">Toliau ›</button>
      </div>
    </div>
  );
}

/* ================= APŽVALGA ================= */
const HS = {
  ok: { dot: "bg-emerald-400", text: "text-emerald-300", label: "Veikia" },
  error: { dot: "bg-red-400", text: "text-red-300", label: "Paskutinis paleidimas nepavyko" },
  stale: { dot: "bg-amber-400", text: "text-amber-300", label: "Seniai nepasileido" },
  never: { dot: "bg-slate-500", text: "text-slate-400", label: "Dar nepasileido" },
} as const;

// Paprasta stulpelinė diagrama (be bibliotekų)
function Bars({ title, unit, color, data }: { title: string; unit: string; color: string; data: { label: string; v: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  const last = data[data.length - 1]?.v ?? 0;
  return (
    <div className="rounded-lg bg-white/[0.03] border border-white/[0.08] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[11px] font-semibold text-slate-300">{title}</div>
        <div className="text-[11px] text-slate-500">šiandien: <span className="text-slate-200 font-semibold">{fmt(last)}</span></div>
      </div>
      <div className="mt-2 flex items-end gap-[3px] h-16" role="img" aria-label={title}>
        {data.map((d, i) => (
          <motion.div key={d.label} title={`${d.label}: ${fmt(d.v)} ${unit}`} className="flex-1 rounded-sm min-h-[2px]" initial={{ height: "3%" }} animate={{ height: `${Math.max(3, (d.v / max) * 100)}%` }} transition={{ duration: 0.6, delay: Math.min(i, 40) * 0.01, ease: [0.2, 0.8, 0.2, 1] }} style={{ backgroundColor: color, opacity: d.v ? 0.9 : 0.25 }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-600"><span>{data[0]?.label.slice(5)}</span><span>{data[data.length - 1]?.label.slice(5)}</span></div>
    </div>
  );
}

function OverviewTab({ refreshKey, notify, bump, openDrawer, go }: Shared & { go: (t: Tab) => void }) {
  const [d, setD] = useState<Overview | null>(null);
  const [days, setDays] = useState(14);
  useEffect(() => { call<Overview>(`/api/admin/overview?days=${days}`).then((r) => r.ok && setD(r.data)); }, [refreshKey, days]);
  async function keepAll() {
    if (!d) return;
    const rs = await Promise.all(d.expiring.map((c) => call(`/api/admin/channels/${c.id}`, "PATCH", { action: "keep" })));
    notify(rs.every((r) => r.ok), `Palikta kanalų: ${rs.filter((r) => r.ok).length} (dar 14 d.)`);
    bump();
  }

  async function quick(id: string, action: string) {
    const r = await call(`/api/admin/channels/${id}`, "PATCH", { action });
    notify(r.ok, r.ok ? "Atlikta" : "Nepavyko");
    bump();
  }
  if (!d) return <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div>;
  const cards: [string, number][] = [
    ["Patvirtinti kanalai", d.counts.active], ["Gyvai dabar", d.counts.live], ["Nauji per 24 val.", d.counts.new24h],
    ["Pašalinti", d.counts.removed], ["Užblokuoti", d.counts.blocked], ["Vartotojai", d.counts.users],
  ];
  const bad = d.health.filter((h) => h.status !== "ok");
  const serie = (k: "active" | "hours" | "viewers" | "newChannels") => d.series.map((x) => ({ label: x.date, v: x[k] }));
  return (
    <div className="space-y-6">
      <TodoPanel openMessages={d.openMessages} expiring={d.expiring} newest24={d.counts.new24h} healthBad={bad.length}
        onGo={(t) => go(t)} onKeepAll={keepAll} onOpen={openDrawer} />
      {bad.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4">
          <div className="text-sm font-semibold text-red-200">Dėmesio: {bad.length} {bad.length === 1 ? "fono darbas neveikia" : "fono darbai neveikia"} kaip turėtų</div>
          <ul className="mt-1.5 space-y-0.5 text-xs text-red-200/90">
            {bad.map((h) => <li key={h.job}>• {h.label}: {HS[h.status].label.toLowerCase()}{h.lastRunAt ? ` (paskutinį kartą ${ago(h.lastRunAt)})` : ""}</li>)}
          </ul>
          <p className="mt-2 text-[11px] text-red-200/70">Patikrinkite GitHub → Actions ir cron-job.org. Jei darbai niekada nebuvo paleisti po atnaujinimo, palaukite kelias minutes.</p>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map(([l, v]) => (
          <motion.div key={l} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 22 }} className={`${card} p-4`}><CountUp value={v} className="text-2xl font-bold text-white" /><div className="text-[11px] text-slate-400 mt-0.5">{l}</div></motion.div>
        ))}
      </div>

      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between gap-3 mb-1">
          <h3 className="text-sm font-semibold text-white">Augimas per {d.days} d.</h3>
          <div className="inline-flex rounded-lg border border-white/10 bg-black/20 p-0.5" role="group" aria-label="Laikotarpis">
            {[14, 30, 90].map((n) => <button key={n} onClick={() => setDays(n)} aria-pressed={days === n} className={`px-3 py-1 text-[11px] rounded-md transition-colors ${days === n ? "bg-indigo-500/30 text-white" : "text-slate-400 hover:text-white"}`}>{n} d.</button>)}
          </div>
        </div>
        <p className="text-[11px] text-slate-500 mb-1">Duomenys iš dienos statistikos. „Žiūrovų suma“ – visų kanalų vidutinių žiūrovų suma per dieną (apytikslė bendra auditorija).</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Bars title="Transliavę kanalai" unit="kan." color="#818CF8" data={serie("active")} />
          <Bars title="Žiūrovų suma (vid.)" unit="žiūr." color="#34D399" data={serie("viewers")} />
          <Bars title="Transliuota valandų" unit="val." color="#38BDF8" data={serie("hours")} />
          <Bars title="Nauji kanalai" unit="kan." color="#FBBF24" data={serie("newChannels")} />
        </div>
      </div>

      <div className={`${card} p-4`}>
        <h3 className="text-sm font-semibold text-white mb-1">Fono darbų būklė</h3>
        <p className="text-[11px] text-slate-500 mb-3">Kiekvienas darbas užsirašo, kada paskutinį kartą pasileido ir ar pavyko. Raudona – nepavyko, geltona – seniai nepasileido.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {d.health.map((h) => (
            <div key={h.job} className="rounded-lg bg-white/[0.03] border border-white/[0.08] p-3">
              <div className={`flex items-center gap-2 text-xs font-semibold ${HS[h.status].text}`}><span className={`w-2 h-2 rounded-full ${HS[h.status].dot}`} />{h.label}</div>
              <div className="text-[11px] text-slate-400 mt-1.5">{HS[h.status].label}</div>
              <div className="text-[11px] text-slate-500">Paskutinį kartą pavyko: {ago(h.lastOkAt)}</div>
              {h.note && <div className="text-[11px] text-slate-600 truncate" title={h.note}>{h.note}</div>}
              {h.lastError && <div className="text-[11px] text-red-300/80 truncate" title={h.lastError}>Klaida: {h.lastError}</div>}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-500">
          {d.platforms.map((p) => <span key={p.platform} className={PC[p.platform]}>{PL[p.platform]}: gyvai {p.live} · stebima {p.channels}</span>)}
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Reitingas paskutinį kartą perskaičiuotas: {day(d.rankingDate)}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${card} p-4`}>
          <h3 className="text-sm font-semibold text-white mb-3">Reikia dėmesio – netrukus bus pašalinti ({d.expiring.length})</h3>
          {d.expiring.length === 0 ? <p className="text-xs text-slate-500">Nėra kanalų, kuriems liko mažiau nei 3 dienos.</p> : (
            <ul className="divide-y divide-white/[0.06]">
              {d.expiring.map((c) => (
                <li key={c.id} className="py-2.5 flex items-center gap-3">
                  <Avatar c={c} />
                  <button onClick={() => openDrawer(c.id)} className="min-w-0 flex-1 text-left">
                    <div className="text-xs font-semibold text-white truncate hover:text-indigo-300">{c.displayName}</div>
                    <div className="text-[11px] text-slate-500">{PL[c.platform]} · gyvai {ago(c.lastLive)} · po {Math.max(0, c.daysLeft ?? 0)} d.</div>
                  </button>
                  <button onClick={() => quick(c.id, "keep")} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>Palikti</button>
                  <button onClick={() => quick(c.id, "remove")} className={`${btn} border-slate-600 text-slate-300 hover:bg-slate-700/50`}>Pašalinti</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={`${card} p-4`}>
          <h3 className="text-sm font-semibold text-white mb-3">Naujausi kanalai</h3>
          <ul className="divide-y divide-white/[0.06]">
            {d.newest.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center gap-3">
                <Avatar c={c} />
                <button onClick={() => openDrawer(c.id)} className="min-w-0 flex-1 text-left">
                  <div className="text-xs font-semibold text-white truncate hover:text-indigo-300">{c.displayName}</div>
                  <div className="text-[11px] text-slate-500">{PL[c.platform]} · pridėtas {ago(c.createdAt)}{c.ownerName ? " · savininkas prisijungęs" : ""}</div>
                </button>
                {c.status === "APPROVED" && <button onClick={() => quick(c.id, "block")} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10`}>Blokuoti</button>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ================= KANALAI ================= */
function ChannelsTab({ refreshKey, notify, bump, openDrawer }: Shared) {
  const [q, setQ] = useState("");
  const [plat, setPlat] = useState("");
  const [status, setStatus] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [bulkText, setBulkText] = useState("");
  const [bulkPlat, setBulkPlat] = useState("");
  const [bulkRes, setBulkRes] = useState<{ input: string; ok: boolean; name?: string; error?: string }[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams({ page: String(page), sort });
    if (q) p.set("q", q);
    if (plat) p.set("platform", plat);
    if (status) p.set("status", status);
    if (filter) p.set("filter", filter);
    const r = await call<ListData>(`/api/admin/channels?${p}`);
    if (r.ok) setData(r.data);
  }, [page, q, plat, status, filter, sort]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, refreshKey]);

  const items = data?.items ?? [];
  const allSelected = items.length > 0 && items.every((c) => sel.includes(c.id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleAll = () => setSel(allSelected ? sel.filter((id) => !items.some((c) => c.id === id)) : Array.from(new Set([...sel, ...items.map((c) => c.id)])));
  const filt = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => { set(e.target.value); setPage(1); };

  async function bulkAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await call<{ results?: { input: string; ok: boolean; name?: string; error?: string }[]; error?: string }>("/api/admin/channels/bulk", "POST", { text: bulkText, platform: bulkPlat });
    setBusy(false);
    if (!r.ok) { notify(false, r.data.error ?? "Nepavyko pridėti"); return; }
    const res = r.data.results ?? [];
    setBulkRes(res);
    const ok = res.filter((x) => x.ok).length;
    notify(ok > 0, `Pridėta ${ok} iš ${res.length}`);
    if (ok) { setBulkText(""); setPage(1); bump(); }
  }

  async function bulkAction(action: string, label: string) {
    if (["block", "remove", "delete"].includes(action) && !confirm(`${label}: ${sel.length} kan.?${action === "delete" ? "\n\nIštrinti visam laikui kartu su statistika ir klipais." : ""}`)) return;
    const r = await call("/api/admin/channels/bulk-action", "POST", { ids: sel, action });
    notify(r.ok, r.ok ? "Atlikta" : "Nepavyko");
    setSel([]);
    bump();
  }

  async function rowAction(c: Ch, action: string) {
    if (action === "block" && !confirm(`Užblokuoti ${c.displayName}?`)) return;
    const r = await call(`/api/admin/channels/${c.id}`, "PATCH", { action });
    notify(r.ok, r.ok ? "Atlikta" : "Nepavyko");
    bump();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={bulkAdd} className={`${card} p-4`}>
        <div className="text-sm font-semibold text-white mb-1">Pridėti kanalus</div>
        <p className="text-[11px] text-slate-500 mb-2">Po vieną nuorodą ar @vardą eilutėje (iki 25). Platforma atpažįstama iš nuorodos; paprastiems vardams pasirinkite ją dešinėje.</p>
        <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} rows={4} placeholder={"https://twitch.tv/vardas\nhttps://kick.com/kitas\nhttps://youtube.com/@kanalas"} className={`${inp} w-full font-mono`} />
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <GlassSelect value={bulkPlat} onChange={(e) => setBulkPlat(e.target.value)} className={inp} aria-label="Platforma paprastiems vardams">
            <option value="">Platforma pagal nuorodą</option><option value="TWITCH">Paprasti vardai: Twitch</option><option value="KICK">Paprasti vardai: Kick</option><option value="YOUTUBE">Paprasti vardai: YouTube</option>
          </GlassSelect>
          <button disabled={busy || !bulkText.trim()} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold">{busy ? "Pridedama..." : "Pridėti"}</button>
          {bulkRes && <button type="button" onClick={() => setBulkRes(null)} className="text-[11px] text-slate-500 hover:text-slate-300">Paslėpti rezultatus</button>}
        </div>
        {bulkRes && (
          <ul className="mt-3 space-y-1 text-[11px]">
            {bulkRes.map((x, i) => (
              <li key={i} className={x.ok ? "text-emerald-300" : "text-red-300"}>{x.ok ? "✓" : "✗"} {x.ok ? x.name : `${x.input} – ${x.error}`}</li>
            ))}
          </ul>
        )}
      </form>

      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={filt(setQ)} placeholder="Ieškoti pagal vardą..." className={`${inp} flex-1 min-w-44`} />
        <GlassSelect value={plat} onChange={filt(setPlat)} className={inp}><option value="">Visos platformos</option><option value="TWITCH">Twitch</option><option value="KICK">Kick</option><option value="YOUTUBE">YouTube</option></GlassSelect>
        <GlassSelect value={status} onChange={filt(setStatus)} className={inp}><option value="">Visi statusai</option><option value="APPROVED">Patvirtinti</option><option value="EXPIRED">Pašalinti</option><option value="REJECTED">Užblokuoti</option><option value="PENDING">Laukiantys</option></GlassSelect>
        <GlassSelect value={filter} onChange={filt(setFilter)} className={inp}><option value="">Visi kanalai</option><option value="live">Tik gyvai dabar</option><option value="expiring">Netrukus bus pašalinti</option><option value="verified">Patvirtinti ✓</option><option value="owned">Su prisijungusiu savininku</option></GlassSelect>
        <GlassSelect value={sort} onChange={filt(setSort)} className={inp}><option value="new">Naujausi</option><option value="old">Seniausi</option><option value="activated">Neseniai aktyvuoti</option><option value="name">Pagal vardą</option></GlassSelect>
        <a href="/api/admin/channels/export" className={`${inp} flex items-center hover:border-slate-600`}>Eksportuoti CSV</a>
      </div>

      {sel.length > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 p-3 rounded-xl bg-indigo-950/90 border border-indigo-500/40 backdrop-blur">
          <span className="text-xs font-semibold text-white mr-1">Pažymėta: {sel.length}</span>
          <button onClick={() => bulkAction("restore", "Aktyvuoti")} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>Aktyvuoti</button>
          <button onClick={() => bulkAction("remove", "Pašalinti")} className={`${btn} border-slate-500 text-slate-200 hover:bg-slate-700/50`}>Pašalinti</button>
          <button onClick={() => bulkAction("block", "Užblokuoti")} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10`}>Blokuoti</button>
          <button onClick={() => bulkAction("verify", "Patvirtinti")} className={`${btn} border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/10`}>Patvirtinti ✓</button>
          <button onClick={() => bulkAction("delete", "Ištrinti")} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Ištrinti</button>
          <button onClick={() => setSel([])} className="ml-auto text-[11px] text-slate-400 hover:text-white">Atšaukti pasirinkimą</button>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-800 text-[11px] text-slate-400">
          <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Pažymėti visus puslapyje" className="accent-indigo-500" />
          <span>{data ? `${fmt(data.total)} kanalų` : "Kraunama..."}</span>
        </div>
        {!data ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">Kanalų nerasta</div> : (
          <ul className="divide-y divide-white/[0.06]">
            {items.map((c) => (
              <li key={c.id} className={`px-4 py-3 flex items-start gap-3 hover:bg-slate-800/30 ${sel.includes(c.id) ? "bg-indigo-500/5" : ""}`}>
                <input type="checkbox" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} aria-label={`Pažymėti ${c.displayName}`} className="mt-3 accent-indigo-500" />
                <Avatar c={c} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <button onClick={() => openDrawer(c.id)} className="text-sm font-semibold text-white hover:text-indigo-300 truncate max-w-full">{c.displayName}</button>
                    {c.verified && <span className="text-[11px] text-indigo-400" title="Patvirtintas">✓</span>}
                    <span className={`text-[11px] ${PC[c.platform]}`}>{PL[c.platform]}</span>
                  </div>
                  <div className="mt-1"><StatusBadge c={c} /></div>
                  <div className="text-[11px] text-slate-500 mt-1.5">
                    gyvai: {c.lastLive ? day(c.lastLive) : "dar nebuvo"} · pridėtas {day(c.createdAt)}
                    {c.ownerName ? ` · savininkas: ${c.ownerName}` : ""}{c.adminNote ? ` · 📝 ${c.adminNote}` : ""}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                  {c.status !== "APPROVED" ? (
                    <button onClick={() => rowAction(c, "restore")} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>Aktyvuoti</button>
                  ) : (
                    <button onClick={() => rowAction(c, "remove")} className={`${btn} border-slate-600 text-slate-300 hover:bg-slate-700/50`}>Pašalinti</button>
                  )}
                  <button onClick={() => openDrawer(c.id)} className={`${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`}>Plačiau</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {data && <Pg page={data.page} totalPages={data.totalPages} total={data.total} set={setPage} />}
    </div>
  );
}

/* ================= KLIPAI ================= */
const clipDur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const clipLink = (c: Clip) => (c.platform === "TWITCH" ? `https://clips.twitch.tv/${c.platformId}` : c.channelUrl);
// Tiesioginė MP4 nuoroda išvedama iš miniatiūros adreso. Tai neoficialus būdas, todėl veikia ne visiems klipams.
const clipMp4 = (c: Clip) => {
  const re = /-preview-\d+x\d+\.(?:jpe?g|png)$/i;
  return c.platform === "TWITCH" && c.thumbnailUrl && re.test(c.thumbnailUrl) ? c.thumbnailUrl.replace(re, ".mp4") : null;
};
const clipCaption = (c: Clip) =>
  `🎮 ${c.title}\n📺 ${c.channelName} (${PL[c.platform]}): ${c.channelUrl}\n\n🇱🇹 Lietuvos streameriai: ${window.location.host}\n\n#lietuva #streameriai #${c.platform.toLowerCase()} #gaming #clips`;

async function copyText(text: string, notify: Notify, okMsg: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify(true, okMsg);
  } catch {
    notify(false, "Nepavyko nukopijuoti (naršyklė neleido)");
  }
}

function ClipsTab({ refreshKey, notify }: Shared) {
  const [q, setQ] = useState("");
  const [hidden, setHidden] = useState(false);
  const [sort, setSort] = useState<"views" | "new">("views");
  const [clips, setClips] = useState<Clip[] | null>(null);
  const [meta, setMeta] = useState<ClipMeta | null>(null);
  const [play, setPlay] = useState<Clip | null>(null);
  const [game, setGame] = useState("");
  const [channel, setChannel] = useState("");
  const [days, setDays] = useState("7");
  const [minViews, setMinViews] = useState("");
  const [posted, setPosted] = useState("");
  const [limit, setLimit] = useState(60);

  useEffect(() => { setLimit(60); }, [q, hidden, sort, game, channel, days, minViews, posted]);
  const load = useCallback(async () => {
    const p = new URLSearchParams({ sort, days, limit: String(limit) });
    if (q) p.set("q", q);
    if (hidden) p.set("hidden", "1");
    if (game) p.set("game", game);
    if (channel) p.set("channel", channel);
    if (minViews) p.set("minViews", minViews);
    if (posted) p.set("posted", posted);
    const r = await call<ClipMeta & { clips: Clip[] }>(`/api/admin/clips?${p}`);
    if (r.ok) { setClips(r.data.clips); setMeta(r.data); }
  }, [q, hidden, sort, game, channel, days, minViews, posted, limit]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, refreshKey]);
  useEffect(() => {
    if (!play) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setPlay(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [play]);

  async function toggleClip(c: Clip) {
    const r = await call(`/api/admin/clips/${c.id}`, "PATCH", { hidden: !c.hidden });
    notify(r.ok, r.ok ? (c.hidden ? "Klipas vėl rodomas svetainėje" : "Klipas paslėptas svetainėje") : "Nepavyko");
    load();
  }

  async function togglePosted(c: Clip) {
    const r = await call(`/api/admin/clips/${c.id}`, "PATCH", { posted: !c.postedAt });
    notify(r.ok, r.ok ? (c.postedAt ? "Žyma „paskelbtas“ nuimta" : "Pažymėta kaip paskelbtas") : "Nepavyko");
    load();
  }

  const small = `${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`;
  const filtersOn = !!(q || hidden || game || channel || minViews || posted || days !== "7" || sort !== "views");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <GlassSelect value={days} onChange={(e) => setDays(e.target.value)} className={inp} aria-label="Laikotarpis">
          <option value="1">Paskutinės 24 val.</option><option value="3">Paskutinės 3 d.</option><option value="7">Paskutinės 7 d.</option>
        </GlassSelect>
        <GlassSelect value={game} onChange={(e) => setGame(e.target.value)} className={`${inp} max-w-52`} aria-label="Žaidimas">
          <option value="">Visi žaidimai</option>
          {meta?.games.map((g) => <option key={g.name} value={g.name}>{g.name === "__none" ? "Be žaidimo" : g.name} ({g.n})</option>)}
        </GlassSelect>
        <GlassSelect value={channel} onChange={(e) => setChannel(e.target.value)} className={`${inp} max-w-52`} aria-label="Streameris">
          <option value="">Visi streameriai</option>
          {meta?.channels.map((c) => <option key={c.login} value={c.login}>{c.name} ({c.n})</option>)}
        </GlassSelect>
        <GlassSelect value={minViews} onChange={(e) => setMinViews(e.target.value)} className={inp} aria-label="Mažiausiai peržiūrų">
          <option value="">Bet kiek peržiūrų</option><option value="10">10+</option><option value="25">25+</option><option value="50">50+</option><option value="100">100+</option><option value="500">500+</option>
        </GlassSelect>
        <GlassSelect value={posted} onChange={(e) => setPosted(e.target.value)} className={inp} aria-label="Paskelbimas">
          <option value="">Visi (paskelbti ir ne)</option><option value="0">Dar nepaskelbti</option><option value="1">Jau paskelbti</option>
        </GlassSelect>
        {filtersOn && <button onClick={() => { setQ(""); setHidden(false); setSort("views"); setGame(""); setChannel(""); setDays("7"); setMinViews(""); setPosted(""); }} className={small}>Išvalyti filtrus</button>}
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti pagal pavadinimą ar kanalą..." className={`${inp} flex-1 min-w-48`} />
        <GlassSelect value={sort} onChange={(e) => setSort(e.target.value as "views" | "new")} className={inp}>
          <option value="views">Populiariausi</option><option value="new">Naujausi</option>
        </GlassSelect>
        <label className={`${inp} flex items-center gap-2 cursor-pointer`}><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="accent-indigo-500" />Tik paslėpti</label>
      </div>
      <p className="text-[11px] text-slate-500">
        {clips && meta ? `Rodoma ${clips.length} iš ${meta.total} klipų` : "Kraunama..."} · rodomi tik pastarųjų 7 dienų klipai (tiek, kiek yra svetainėje). Senesni ištrinami automatiškai.
      </p>

      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!clips ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : clips.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">Klipų nėra</div> : clips.map((c) => {
          const mp4 = clipMp4(c);
          return (
            <div key={c.id} className="flex flex-col sm:flex-row gap-3 p-3">
              <button onClick={() => setPlay(c)} aria-label="Peržiūrėti klipą" className="group relative w-full sm:w-44 aspect-video sm:aspect-auto sm:h-24 shrink-0 rounded-lg overflow-hidden bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.thumbnailUrl && <img src={c.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 text-white text-xl transition-colors">▶</span>
                <span className="absolute bottom-1 right-1 bg-slate-950/90 text-[10px] text-slate-200 px-1.5 py-0.5 rounded">{clipDur(c.durationSec)}</span>
              </button>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold line-clamp-2 ${c.hidden ? "text-slate-500 line-through" : "text-white"}`}>{c.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {c.channelName} · {PL[c.platform]}{c.gameName ? ` · ${c.gameName}` : ""} · {fmt(c.views)} peržiūrų · sukurtas {ago(c.createdAt)}{c.hidden ? " · paslėptas svetainėje" : ""}
                  {c.postedAt && <span className="ml-1.5 text-emerald-400">· paskelbta {ago(c.postedAt)}</span>}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button onClick={() => setPlay(c)} className={`${btn} border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10`}>▶ Žiūrėti</button>
                  <a href={clipLink(c)} target="_blank" rel="noopener noreferrer" className={small}>Atidaryti {PL[c.platform]}</a>
                  {mp4 && <a href={mp4} target="_blank" rel="noopener noreferrer" title="Neoficiali tiesioginė nuoroda – veikia ne visiems klipams. Atsidariusiame vaizdo įraše spauskite dešinį pelės klavišą → Išsaugoti vaizdo įrašą" className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>⬇ MP4</a>}
                  <button onClick={() => copyText(clipLink(c), notify, "Nuoroda nukopijuota")} className={small}>Kopijuoti nuorodą</button>
                  <button onClick={() => copyText(clipCaption(c), notify, "Aprašas nukopijuotas")} className={small}>Kopijuoti aprašą</button>
                  <button onClick={() => togglePosted(c)} className={`${btn} ${c.postedAt ? "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10" : small.replace(btn, "").trim()}`}>{c.postedAt ? "✓ Paskelbta" : "Pažymėti kaip paskelbtą"}</button>
                  <button onClick={() => toggleClip(c)} className={`${btn} ${c.hidden ? "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10" : "border-amber-500/40 text-amber-300 hover:bg-amber-500/10"}`}>{c.hidden ? "Rodyti svetainėje" : "Slėpti svetainėje"}</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {clips && meta && clips.length < meta.total && (
        <div className="text-center"><button onClick={() => setLimit((l) => l + 60)} className={small}>Rodyti dar 60 (liko {meta.total - clips.length})</button></div>
      )}

      {play && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-[#05030d]/85 sm:backdrop-blur-md p-4" onClick={() => setPlay(null)}>
          <motion.div initial={{ opacity: 0, scale: 0.94, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="glass-panel w-full max-w-3xl rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-video bg-black">
              {play.embedUrl ? (
                <iframe src={`${play.embedUrl}${play.embedUrl.includes("?") ? "&" : "?"}parent=${window.location.hostname}`} allowFullScreen title={play.title} className="absolute inset-0 w-full h-full" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">Šio klipo įterpimas neprieinamas – atidarykite platformoje</div>
              )}
            </div>
            <div className="p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{play.title}</div>
                <div className="text-[11px] text-slate-500">{play.channelName} · {PL[play.platform]} · {fmt(play.views)} peržiūrų</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <a href={clipLink(play)} target="_blank" rel="noopener noreferrer" className={small}>Atidaryti {PL[play.platform]}</a>
                {clipMp4(play) && <a href={clipMp4(play)!} target="_blank" rel="noopener noreferrer" className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>⬇ MP4</a>}
                <button onClick={() => copyText(clipCaption(play), notify, "Aprašas nukopijuotas")} className={small}>Kopijuoti aprašą</button>
                <button onClick={() => setPlay(null)} className={small}>Uždaryti</button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

/* ================= VIP ================= */
const VS = {
  active: { label: "Aktyvus", cls: "bg-amber-500/10 text-amber-300 border-amber-500/30" },
  scheduled: { label: "Suplanuotas", cls: "bg-sky-500/10 text-sky-300 border-sky-500/30" },
  expired: { label: "Pasibaigęs", cls: "bg-slate-500/10 text-slate-400 border-slate-500/30" },
} as const;
const ymd = (iso: string) => new Date(iso).toLocaleDateString("lt-LT");

function VipProfile({ v, onSave }: { v: VipRow; onSave: (profile: object) => Promise<void> }) {
  const [sched, setSched] = useState(parseSchedule(v.schedule));
  const [f, setF] = useState({ about: v.about ?? "", discordUrl: v.discordUrl ?? "", instagramUrl: v.instagramUrl ?? "", tiktokUrl: v.tiktokUrl ?? "", websiteUrl: v.websiteUrl ?? "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="basis-full w-full mt-1 rounded-lg border border-amber-500/20 bg-amber-500/[0.03] p-3 space-y-2">
      <div className="text-[11px] text-amber-300 font-semibold">Kanalo vizitinė kortelė (rodoma kanalo puslapyje)</div>
      <textarea value={f.about} onChange={set("about")} rows={3} maxLength={600} placeholder="Trumpas aprašymas apie kanalą (iki 600 simbolių)" className={`${inp} w-full`} />
      <ScheduleEditor value={sched} onChange={setSched} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input value={f.discordUrl} onChange={set("discordUrl")} placeholder="Discord nuoroda" className={inp} />
        <input value={f.instagramUrl} onChange={set("instagramUrl")} placeholder="Instagram nuoroda" className={inp} />
        <input value={f.tiktokUrl} onChange={set("tiktokUrl")} placeholder="TikTok nuoroda" className={inp} />
        <input value={f.websiteUrl} onChange={set("websiteUrl")} placeholder="Svetainė" className={inp} />
      </div>
      <button disabled={busy} onClick={async () => { setBusy(true); await onSave({ ...f, schedule: serializeSchedule(sched) ?? "" }); setBusy(false); }} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10 disabled:opacity-50`}>{busy ? "Saugoma..." : "Išsaugoti kortelę"}</button>
    </div>
  );
}

const toDay = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

function VipSettings({ v, onSave }: { v: VipRow; onSave: (settings: object) => Promise<void> }) {
  const [f, setF] = useState({ kind: v.kind || "PAID", title: v.title ?? "", game: v.game ?? "", startsAt: toDay(v.startsAt), endsAt: toDay(v.endsAt) });
  const [busy, setBusy] = useState(false);
  const k = vipKind(f.kind);
  return (
    <div className="basis-full w-full mt-1 rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-2">
      <div className="text-[11px] font-semibold text-slate-300">VIP nustatymai</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="text-[11px] text-slate-500 sm:col-span-2">Tipas
          <GlassSelect value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className={`${inp} mt-1 w-full`} aria-label="VIP tipas">
            {VIP_KIND_KEYS.map((x) => <option key={x} value={x}>{VIP_KINDS[x].gift ? "Dovana: " : "Mokamas: "}{VIP_KINDS[x].label}</option>)}
          </GlassSelect>
          <span className="mt-1 block" style={{ color: k.light }}>{k.adminHint}. Baneryje: „{k.footer}“.</span>
        </label>
        <label className="text-[11px] text-slate-500">Pradžia
          <input type="date" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} className={`${inp} mt-1 w-full`} />
        </label>
        <label className="text-[11px] text-slate-500">Pabaiga (imtinai)
          <input type="date" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} className={`${inp} mt-1 w-full`} />
        </label>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={140} placeholder="Tekstas, kai kanalas offline" className={inp} />
        <input value={f.game} onChange={(e) => setF({ ...f, game: e.target.value })} maxLength={80} placeholder="Žaidimas / kategorija offline" className={inp} />
      </div>
      <button disabled={busy || !f.startsAt || !f.endsAt} onClick={async () => {
        setBusy(true);
        await onSave({ kind: f.kind, title: f.title, game: f.game, startsAt: new Date(`${f.startsAt}T00:00:00`).toISOString(), endsAt: new Date(`${f.endsAt}T23:59:59`).toISOString() });
        setBusy(false);
      }} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50`}>{busy ? "Saugoma..." : "Išsaugoti nustatymus"}</button>
    </div>
  );
}

function VipTab({ refreshKey, notify, bump }: Shared) {
  const [items, setItems] = useState<VipRow[] | null>(null);
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState("");
  const [days, setDays] = useState("30");
  const [startsAt, setStartsAt] = useState("");
  const [title, setTitle] = useState("");
  const [game, setGame] = useState("");
  const [kind, setKind] = useState("PAID");
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  useEffect(() => { call<{ items: VipRow[] }>("/api/admin/vip").then((r) => r.ok && setItems(r.data.items)); }, [refreshKey]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await call<{ error?: string; created?: string[]; failed?: { input: string; error: string }[] }>("/api/admin/vip", "POST", { input, platform, days: Number(days), startsAt: startsAt || undefined, title, game, kind });
    setBusy(false);
    const bad = r.data.failed ?? [];
    notify(r.ok && bad.length === 0, r.ok ? `VIP vieta pridėta: ${(r.data.created ?? []).join(" + ")}${bad.length ? `. Nepavyko: ${bad.map((f) => `${f.input} (${f.error})`).join("; ")}` : ""}` : (r.data.error ?? "Nepavyko pridėti"));
    if (r.ok) { setInput(""); setTitle(""); setGame(""); setStartsAt(""); bump(); }
  }
  async function patch(id: string, body: object, okText: string) {
    const r = await call<{ error?: string }>(`/api/admin/vip/${id}`, "PATCH", body);
    notify(r.ok, r.ok ? okText : (r.data.error ?? "Nepavyko"));
    bump();
  }
  async function del(v: VipRow) {
    if (!confirm(`Ištrinti rėmėją ${v.displayName}?`)) return;
    const r = await call(`/api/admin/vip/${v.id}`, "DELETE");
    notify(r.ok, r.ok ? "Ištrinta" : "Nepavyko");
    bump();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={add} className={`${card} p-4`}>
        <div className="text-sm font-semibold text-white mb-1">Pridėti VIP vietą</div>
        <p className="text-[11px] text-slate-500 mb-3">Kanalas rodomas pagrindiniame baneryje nuo pradžios datos iki pabaigos ir pats išsijungia. Mokami rėmėjai visada rodomi pirmi. Vardas ir nuotrauka paimami iš platformos.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} placeholder={"Nuoroda ar vardas (pvz. https://twitch.tv/vardas)\nKelios platformos: kiekviena nuoroda naujoje eilutėje"} className={`${inp} sm:col-span-2 resize-y`} />
          <GlassSelect value={platform} onChange={(e) => setPlatform(e.target.value)} className={inp} aria-label="Platforma paprastam vardui">
            <option value="">Platforma pagal nuorodą</option><option value="TWITCH">Paprastas vardas: Twitch</option><option value="KICK">Paprastas vardas: Kick</option><option value="YOUTUBE">Paprastas vardas: YouTube</option>
          </GlassSelect>
          <GlassSelect value={kind} onChange={(e) => setKind(e.target.value)} className={inp} aria-label="VIP tipas">
            {VIP_KIND_KEYS.map((k) => <option key={k} value={k}>{VIP_KINDS[k].gift ? "Dovana: " : "Mokamas: "}{VIP_KINDS[k].label}</option>)}
          </GlassSelect>
          <div className="flex gap-2">
            <input value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" placeholder="Dienų" aria-label="Trukmė dienomis" className={`${inp} w-24`} />
            <input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} aria-label="Pradžios data (tuščia = nuo dabar)" className={`${inp} flex-1`} />
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="Tekstas, kai kanalas offline (nebūtina)" className={inp} />
          <input value={game} onChange={(e) => setGame(e.target.value)} maxLength={80} placeholder="Žaidimas / kategorija offline (nebūtina)" className={inp} />
        </div>
        <p className="mt-2 text-[11px] text-slate-500">{vipKind(kind).adminHint}. {vipKind(kind).promo ? "Rodoma tik transliacijų sąraše (pirma, su žyma „Reklama“), ne baneryje ir be ženkliuko." : vipKind(kind).gift ? "Rodoma kitaip nei mokamas VIP: kitas užrašas, spalva ir ženkliukas." : "Rodoma kaip VIP rėmėjas."}</p>
        <button disabled={busy || !input.trim()} className="mt-3 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold">{busy ? "Pridedama..." : "Pridėti"}</button>
      </form>

      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!items ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">VIP rėmėjų dar nėra – svetainėje rodoma „VIP vieta laisva“.</div> : items.map((v) => (
          <div key={v.id} className="p-3 flex flex-wrap items-center gap-3">
            <Avatar c={v} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-white truncate">{v.displayName}</span>
                <span className={`text-[11px] ${PC[v.platform]}`}>{PL[v.platform]}</span>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] ${VS[v.state].cls}`}>{VS[v.state].label}</span>
                <span className="px-2 py-0.5 rounded-md border text-[11px]" style={{ color: vipKind(v.kind).light, borderColor: `${vipKind(v.kind).accent}66`, background: `${vipKind(v.kind).accent}1a` }}>{vipKind(v.kind).label}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{ymd(v.startsAt)} – {ymd(v.endsAt)}{v.title ? ` · ${v.title}` : ""}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setEditId(editId === v.id ? null : v.id)} className={`${btn} border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10`}>{editId === v.id ? "Uždaryti" : "Redaguoti"}</button>
              <button onClick={() => patch(v.id, { action: "extend", days: 30 }, "Pratęsta 30 d.")} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10`}>+30 d.</button>
              {v.state !== "expired" && <button onClick={() => patch(v.id, { action: "end" }, "Užbaigta")} className={`${btn} border-slate-600 text-slate-300 hover:bg-slate-700/50`}>Užbaigti dabar</button>}
              <button onClick={() => del(v)} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Ištrinti</button>
            </div>
            {editId === v.id && <VipSettings key={`s${v.id}`} v={v} onSave={async (settings) => { await patch(v.id, { settings }, "Nustatymai išsaugoti"); }} />}
            {editId === v.id && <VipProfile key={v.id} v={v} onSave={async (profile) => { await patch(v.id, { profile }, "Kortelė išsaugota"); }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= KŪREJAI IR MEDALIAI ================= */
type CreatorRow = {
  key: string; name: string; avatarUrl: string | null; channelId: string; login: string; platform: Plat; platforms: Plat[];
  rank: number | null; avg: number; hours: number; growth: number | null; qualified: boolean; streak: number; active30: number; followers: number;
  badges: BadgeInfo[];
  next: { label: string; have: number; target: number; left: number; unit: string; pct: number }[];
  closest: number;
  vip: { kind: string; endsAt: string } | null; gifts90: number; lastGiftEnd: string | null;
};

function CreatorsTab({ refreshKey, notify, bump, openDrawer }: Shared) {
  const [items, setItems] = useState<CreatorRow[] | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("rank");
  const [filter, setFilter] = useState("all");
  const [giftId, setGiftId] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await call<{ items: CreatorRow[] }>("/api/admin/creators");
    if (r.ok) setItems(r.data.items);
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const list = (items ?? [])
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.login.toLowerCase().includes(q.toLowerCase()))
    .filter((c) => filter === "all" || (filter === "novip" && !c.vip) || (filter === "close" && c.closest <= 15) || (filter === "nogift" && c.gifts90 === 0 && !c.vip))
    .sort((a, b) => sort === "avg" ? b.avg - a.avg : sort === "streak" ? b.streak - a.streak : sort === "close" ? a.closest - b.closest : sort === "badges" ? b.badges.length - a.badges.length : (a.rank ?? 1e9) - (b.rank ?? 1e9));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti kūrėjo..." className={`${inp} w-full sm:w-60`} />
        <GlassSelect value={sort} onChange={(e) => setSort(e.target.value)} className={inp} aria-label="Rūšiavimas">
          <option value="rank">Pagal reitingą</option><option value="avg">Pagal žiūrovus</option><option value="streak">Pagal seriją</option>
          <option value="close">Arčiausiai kito medalio</option><option value="badges">Daugiausia ženkliukų</option>
        </GlassSelect>
        <GlassSelect value={filter} onChange={(e) => setFilter(e.target.value)} className={inp} aria-label="Filtras">
          <option value="all">Visi kūrėjai</option><option value="novip">Be VIP dabar</option><option value="nogift">Be VIP ir be dovanos per 90 d.</option><option value="close">Arti kito medalio (iki 15 %)</option>
        </GlassSelect>
        <span className="text-[11px] text-slate-500">{items ? `${list.length} iš ${items.length}` : ""}</span>
      </div>
      <p className="text-[11px] text-slate-500">Žiūrovų ir serijos skaičiai tokie patys, kaip skaičiuoja ženkliukų skyrimas (30 d. vidurkis, iš eilės aktyvios dienos). Padeda išsirinkti, kam padovanoti VIP.</p>

      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!items ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : list.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">Nieko nerasta</div> : list.map((c) => (
          <div key={c.key} className="p-3">
            <div className="flex flex-wrap items-start gap-3">
              <Avatar c={{ displayName: c.name, avatarUrl: c.avatarUrl }} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button onClick={() => openDrawer(c.channelId)} className="text-sm font-semibold text-white hover:text-indigo-300 truncate max-w-full">{c.name}</button>
                  {c.platforms.map((p) => <span key={p} className={`text-[11px] ${PC[p]}`}>{PL[p]}</span>)}
                  {c.vip && <span className="px-2 py-0.5 rounded-md border text-[11px]" style={{ color: vipKind(c.vip.kind).light, borderColor: `${vipKind(c.vip.kind).accent}66`, background: `${vipKind(c.vip.kind).accent}1a` }}>{vipKind(c.vip.kind).label} iki {ymd(c.vip.endsAt)}</span>}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {c.rank ? `#${c.rank} reitinge` : "Reitinge nėra"} · {c.avg} vid. žiūrovų · {c.hours} val. per 30 d. · {c.active30} aktyvių dienų
                  {c.growth != null && <> · augimas {c.growth > 0 ? "+" : ""}{Math.round(c.growth)} %</>}
                  {!c.qualified && c.rank ? " · neatitinka reikalavimų ženkliukams" : ""}
                </div>
                <div className="text-[11px] text-slate-500">
                  Dovanotų VIP per 90 d.: {c.gifts90}{c.lastGiftEnd ? ` · paskutinė baigėsi ${ymd(c.lastGiftEnd)}` : ""}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => setGiftId(giftId === c.key ? null : c.key)} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10`}>{giftId === c.key ? "Uždaryti" : c.vip ? "Pratęsti / pakeisti VIP" : "Dovanoti VIP"}</button>
                <button onClick={() => openDrawer(c.channelId)} className={`${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`}>Ženkliukai</button>
              </div>
            </div>

            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <div>
                <div className="text-[11px] text-slate-500 mb-1">Turi ženkliukų: {c.badges.length}</div>
                {c.badges.length ? <BadgeRow items={c.badges} w={42} /> : <span className="text-[11px] text-slate-600">Dar neturi</span>}
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-500">Iki kito medalio</div>
                {c.next.length === 0 ? <span className="text-[11px] text-slate-600">Aukščiausios pakopos pasiektos</span> : c.next.map((n) => (
                  <div key={n.label}>
                    <div className="flex justify-between text-[11px]"><span className="text-slate-300">{n.label}: {n.have}/{n.target}{n.unit === "d." ? " d." : ""}</span><span className={n.left <= Math.max(1, n.target * 0.15) ? "text-emerald-300" : "text-slate-500"}>trūksta {n.left} {n.unit}</span></div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400" style={{ width: `${Math.round(n.pct)}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
            {giftId === c.key && <GiftVip c={c} notify={notify} onDone={() => { setGiftId(null); bump(); load(); }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function GiftVip({ c, notify, onDone }: { c: CreatorRow; notify: Notify; onDone: () => void }) {
  const [kind, setKind] = useState("WEEK_PICK");
  const [days, setDays] = useState("7");
  const [title, setTitle] = useState("");
  const [game, setGame] = useState("");
  const [busy, setBusy] = useState(false);
  const k = vipKind(kind);
  async function submit() {
    setBusy(true);
    const r = await call<{ error?: string }>("/api/admin/vip", "POST", { input: c.login, platform: c.platform, days: Number(days), kind, title, game });
    setBusy(false);
    notify(r.ok, r.ok ? `VIP paskirtas: ${c.name}` : (r.data.error ?? "Nepavyko"));
    if (r.ok) onDone();
  }
  return (
    <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.03] p-3 space-y-2">
      <div className="text-[11px] text-amber-300 font-semibold">Skirti VIP vietą: {c.name} ({PL[c.platform]})</div>
      {c.vip && <div className="text-[11px] text-slate-400">Šiuo metu jau turi aktyvią vietą iki {ymd(c.vip.endsAt)}. Nauja vieta bus pridėta atskirai; esamą pratęsi skiltyje „VIP rėmėjai“.</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <GlassSelect value={kind} onChange={(e) => setKind(e.target.value)} className={inp} aria-label="VIP tipas">
          {VIP_KIND_KEYS.map((x) => <option key={x} value={x}>{VIP_KINDS[x].gift ? "Dovana: " : "Mokamas: "}{VIP_KINDS[x].label}</option>)}
        </GlassSelect>
        <input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="Dienų" aria-label="Trukmė dienomis" className={inp} />
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="Tekstas, kai kanalas offline (nebūtina)" className={inp} />
        <input value={game} onChange={(e) => setGame(e.target.value)} maxLength={80} placeholder="Žaidimas offline (nebūtina)" className={inp} />
      </div>
      <p className="text-[11px]" style={{ color: k.light }}>Baneryje: „{k.footer}“.</p>
      <button disabled={busy || !Number(days)} onClick={submit} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold">{busy ? "Skiriama..." : "Skirti VIP"}</button>
    </div>
  );
}

/* ================= VARTOTOJAI ================= */
function UsersTab({ refreshKey, openDrawer, notify, bump }: Shared) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [d, setD] = useState<{ items: UserRow[]; total: number; page: number; totalPages: number } | null>(null);
  const load = useCallback(async () => {
    const r = await call<NonNullable<typeof d>>(`/api/admin/users?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
    if (r.ok) setD(r.data);
  }, [page, q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, refreshKey]);

  async function toggleBlock(u: UserRow) {
    const block = !u.blockedAt;
    if (block && !confirm(`Užblokuoti vartotoją ${u.displayName}? Jis nebegalės prisijungti (jo kanalai nekeičiami).`)) return;
    const r = await call<{ error?: string }>(`/api/admin/users/${u.id}`, "PATCH", { action: block ? "block" : "unblock" });
    notify(r.ok, r.ok ? (block ? "Užblokuota" : "Atblokuota") : (r.data.error ?? "Nepavyko"));
    bump();
  }
  async function remove(u: UserRow) {
    if (!confirm(`IŠTRINTI paskyrą ${u.displayName}? Šio veiksmo atšaukti negalima.`)) return;
    let withChannels = false;
    if (u.channels.length > 0) withChannels = confirm(`Vartotojas turi ${u.channels.length} kan.\n\nOK – ištrinti ir kanalus su visa statistika.\nAtšaukti – kanalai liks kataloge be savininko.`);
    const r = await call<{ error?: string }>(`/api/admin/users/${u.id}${withChannels ? "?channels=1" : ""}`, "DELETE");
    notify(r.ok, r.ok ? "Paskyra ištrinta" : (r.data.error ?? "Nepavyko"));
    bump();
  }

  return (
    <div className="space-y-3">
      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Ieškoti vartotojo..." className={`${inp} w-full sm:w-72`} />
      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!d ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : d.items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">Vartotojų nerasta</div> : d.items.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center gap-3 p-3">
            <Avatar c={u} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {u.displayName}
                {u.isAdmin && <span className="ml-2 text-[10px] text-indigo-300 border border-indigo-500/40 rounded px-1.5 py-0.5">ADMIN</span>}
                {u.blockedAt && <span className="ml-2 text-[10px] text-red-300 border border-red-500/40 rounded px-1.5 py-0.5">UŽBLOKUOTAS</span>}
              </div>
              <div className="text-[11px] text-slate-500">Prisijungė su: {u.providers.join(", ") || "–"} · {day(u.createdAt)}</div>
              {u.channels.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {u.channels.map((c) => <button key={c.id} onClick={() => openDrawer(c.id)} className={`text-[11px] hover:underline ${PC[c.platform]}`}>{c.displayName}</button>)}
                </div>
              )}
            </div>
            {!u.isAdmin && (
              <div className="flex gap-1.5">
                <button onClick={() => toggleBlock(u)} className={`${btn} ${u.blockedAt ? "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10" : "border-amber-500/40 text-amber-300 hover:bg-amber-500/10"}`}>{u.blockedAt ? "Atblokuoti" : "Blokuoti"}</button>
                <button onClick={() => remove(u)} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Ištrinti</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {d && <Pg page={d.page} totalPages={d.totalPages} total={d.total} set={setPage} />}
    </div>
  );
}

/* ================= ŽINUTĖS ================= */
type Msg = {
  id: string; category: string; body: string; createdAt: string; readAt: string | null; reply: string | null; repliedAt: string | null; resolvedAt: string | null;
  thread: { fromAdmin: boolean; body: string; at: string }[];
  user: { id: string; displayName: string; avatarUrl: string | null; providers: string[]; channels: { id: string; displayName: string; platform: Plat }[] };
};
const MCAT: Record<string, string> = { channel: "Kanalas", vip: "VIP", bug: "Klaida", other: "Kita" };

function ReplyBox({ m, notify, bump }: { m: Msg; notify: Notify; bump: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const r = await call<{ error?: string }>(`/api/admin/messages/${m.id}`, "PATCH", { reply: text });
    notify(r.ok, r.ok ? "Atsakymas išsiųstas" : (r.data.error ?? "Nepavyko"));
    setBusy(false);
    if (r.ok) { setText(""); bump(); }
  }
  async function resolve(v: boolean) {
    const r = await call<{ error?: string }>(`/api/admin/messages/${m.id}`, "PATCH", { resolved: v });
    notify(r.ok, r.ok ? (v ? "Pokalbis pažymėtas kaip išspręstas" : "Pokalbis atidarytas iš naujo") : (r.data.error ?? "Nepavyko"));
    bump();
  }
  return (
    <div className="mt-3">
      {m.thread.slice(1).map((t, i) => (
        <div key={i} className={`mb-2 max-w-[92%] rounded-lg border p-2.5 ${t.fromAdmin ? "ml-auto border-indigo-500/30 bg-indigo-500/[0.07]" : "border-slate-700 bg-slate-800/60"}`}>
          <div className={`text-[11px] ${t.fromAdmin ? "text-indigo-300" : "text-slate-400"}`}>{t.fromAdmin ? "Jūs" : m.user.displayName} · {ago(t.at)}</div>
          <p className="mt-1 text-sm text-slate-200 whitespace-pre-wrap break-words">{t.body}</p>
        </div>
      ))}
      {m.resolvedAt ? (
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-emerald-300 border border-emerald-500/40 rounded px-1.5 py-0.5">IŠSPRĘSTA · {ago(m.resolvedAt)}</span>
          <button onClick={() => resolve(false)} className={`${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`}>Atidaryti iš naujo</button>
        </div>
      ) : (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder={m.thread.length > 1 ? "Rašykite toliau. Vartotojas matys svetainėje, puslapyje Kontaktai." : "Rašykite atsakymą. Vartotojas jį matys svetainėje, puslapyje Kontaktai."} className={`${inp} w-full`} />
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <button disabled={busy || !text.trim()} onClick={send} className={`${btn} border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10 disabled:opacity-50`}>Siųsti</button>
            <button onClick={() => resolve(true)} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>✓ Išspręsta</button>
            <span className="ml-auto text-[11px] text-slate-500 tabular-nums">{text.length} / 2000</span>
          </div>
        </>
      )}
    </div>
  );
}

function MessagesTab({ refreshKey, openDrawer, notify, bump }: Shared) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [d, setD] = useState<{ items: Msg[]; total: number; page: number; totalPages: number; unread: number } | null>(null);
  const load = useCallback(async () => {
    const r = await call<NonNullable<typeof d>>(`/api/admin/messages?page=${page}&filter=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
    if (r.ok) setD(r.data);
  }, [page, q, status]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, refreshKey]);

  async function mark(m: Msg, read: boolean) {
    const r = await call(`/api/admin/messages/${m.id}`, "PATCH", { read });
    notify(r.ok, r.ok ? (read ? "Pažymėta kaip perskaityta" : "Pažymėta kaip neperskaityta") : "Nepavyko");
    bump();
  }
  async function remove(m: Msg) {
    if (!confirm(`Ištrinti žinutę nuo ${m.user.displayName}? Šio veiksmo atšaukti negalima.`)) return;
    const r = await call(`/api/admin/messages/${m.id}`, "DELETE");
    notify(r.ok, r.ok ? "Žinutė ištrinta" : "Nepavyko");
    bump();
  }
  async function copy(m: Msg) {
    try { await navigator.clipboard.writeText(m.body); notify(true, "Tekstas nukopijuotas"); } catch { notify(false, "Nepavyko nukopijuoti"); }
  }

  const small = `${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Ieškoti žinutėse ar vardo..." className={`${inp} flex-1 min-w-48`} />
        <GlassSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={inp} aria-label="Būsena">
          <option value="open">Neišspręstos</option>
          <option value="unread">Neperskaitytos</option>
          <option value="resolved">Išspręstos</option>
          <option value="all">Visos</option>
        </GlassSelect>
      </div>
      <p className="text-[11px] text-slate-500">{d ? `${d.total} žinučių · neperskaitytų: ${d.unread}` : "Kraunama..."}</p>
      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!d ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : d.items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">{status === "all" ? "Žinučių nėra" : "Šioje skiltyje žinučių nėra"}</div> : d.items.map((m) => (
          <div key={m.id} className={`p-3 ${m.readAt ? "" : "bg-indigo-500/[0.06]"}`}>
            <div className="flex items-start gap-3">
              <Avatar c={m.user} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-white">{m.user.displayName}</span>
                  <span className="text-[10px] text-indigo-300 border border-indigo-500/40 rounded px-1.5 py-0.5">{MCAT[m.category] ?? m.category}</span>
                  {!m.readAt && <span className="text-[10px] text-amber-300 border border-amber-500/40 rounded px-1.5 py-0.5">NAUJA</span>}
                  <span className="text-[11px] text-slate-500">{ago(m.createdAt)}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Prisijungęs su: {m.user.providers.join(", ") || "–"}</div>
                {m.user.channels.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {m.user.channels.map((c) => <button key={c.id} onClick={() => openDrawer(c.id)} className={`text-[11px] hover:underline ${PC[c.platform]}`}>{c.displayName}</button>)}
                  </div>
                )}
                <p className="mt-2 text-sm text-slate-200 whitespace-pre-wrap break-words">{m.body}</p>
                <ReplyBox key={m.id + m.thread.length + (m.resolvedAt ?? "")} m={m} notify={notify} bump={bump} />
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  <button onClick={() => mark(m, !m.readAt)} className={m.readAt ? small : `${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>{m.readAt ? "Pažymėti neperskaityta" : "✓ Perskaityta"}</button>
                  <button onClick={() => copy(m)} className={small}>Kopijuoti tekstą</button>
                  <button onClick={() => remove(m)} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Ištrinti</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {d && <Pg page={d.page} totalPages={d.totalPages} total={d.total} set={setPage} />}
    </div>
  );
}

/* ================= ŽURNALAS ================= */
function LogsTab({ refreshKey }: Shared) {
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const [d, setD] = useState<{ items: LogRow[]; total: number; page: number; totalPages: number; actions: string[] } | null>(null);
  const load = useCallback(async () => {
    const p = new URLSearchParams({ page: String(page) });
    if (q) p.set("q", q);
    if (action) p.set("action", action);
    if (!showAll) p.set("hideOpen", "1");
    const r = await call<NonNullable<typeof d>>(`/api/admin/logs?${p}`);
    if (r.ok) setD(r.data);
  }, [page, q, action, showAll]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, refreshKey]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Ieškoti (kanalas, adminas, veiksmas)..." className={`${inp} flex-1 min-w-44`} />
        <GlassSelect value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className={inp} aria-label="Veiksmo tipas">
          <option value="">Visi veiksmai</option>
          {(d?.actions ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
        </GlassSelect>
        <button onClick={() => { setShowAll((v) => !v); setPage(1); }} aria-pressed={showAll} className={`${inp} hover:bg-white/[0.08] transition-colors`}>{showAll ? "Slėpti „Atidarytas skydelis“" : "Rodyti viską"}</button>
      </div>
      <div className={`${card} divide-y divide-white/[0.06]`}>
        {!d ? <div className="p-8 text-center text-xs text-slate-500">Kraunama...</div> : d.items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">Įrašų nerasta</div> : d.items.map((l) => (
          <div key={l.id} className="px-4 py-2.5 text-xs flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="text-slate-500 w-28 shrink-0" title={new Date(l.createdAt).toLocaleString("lt-LT")}>{ago(l.createdAt)}</span>
            <span className="font-semibold text-white">{l.action}</span>
            <span className="text-slate-400 min-w-0 truncate">{l.target}</span>
            <span className="text-slate-600 ml-auto">{l.adminName}</span>
          </div>
        ))}
      </div>
      {d && <Pg page={d.page} totalPages={d.totalPages} total={d.total} set={setPage} />}
    </div>
  );
}

/* ================= ŽENKLIUKAI (šoninėje kortelėje) ================= */
type BadgeItem = { id: string; code: string; name: string; period: string; manual: boolean; grantedAt: string; expiresAt: string | null; revoked: boolean; active: boolean };
function BadgesPanel({ channelId, notify }: { channelId: string; notify: Notify }) {
  const [list, setList] = useState<BadgeItem[] | null>(null);
  const [opts, setOpts] = useState<{ code: string; name: string }[]>([]);
  const [code, setCode] = useState("");
  const [days, setDays] = useState("31");
  const load = useCallback(async () => {
    const r = await call<{ badges: BadgeItem[]; options: { code: string; name: string }[] }>(`/api/admin/badges?channelId=${channelId}`);
    if (r.ok) { setList(r.data.badges); setOpts(r.data.options); setCode((c) => c || r.data.options[0]?.code || ""); }
  }, [channelId]);
  useEffect(() => { load(); }, [load]);
  async function grant() {
    const r = await call("/api/admin/badges", "POST", { channelId, code, days: days ? Number(days) : undefined });
    notify(r.ok, r.ok ? "Ženkliukas paskirtas" : "Nepavyko");
    load();
  }
  async function revoke(id: string) {
    const r = await call("/api/admin/badges", "DELETE", { id });
    notify(r.ok, r.ok ? "Ženkliukas nuimtas" : "Nepavyko");
    load();
  }
  return (
    <div className="mt-4">
      <div className="text-[11px] text-slate-500 mb-1.5">Ženkliukai (galioja visoms to kūrėjo platformoms)</div>
      {!list ? <div className="text-xs text-slate-500">Kraunama...</div> : list.length === 0 ? <div className="text-xs text-slate-500">Dar neturi ženkliukų.</div> : (
        <ul className="space-y-1">
          {list.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-2 text-xs border border-slate-800 rounded-lg px-2.5 py-1.5">
              <span className={b.active ? "text-slate-200" : "text-slate-500 line-through"}>
                {b.name}{b.period ? ` · ${b.period}` : ""}
                <span className="no-underline text-slate-500 ml-1.5 inline-block">{b.revoked ? "nuimtas" : b.expiresAt ? (b.active ? `iki ${day(b.expiresAt)}` : "baigėsi") : "kol atitinka sąlygą"}{b.manual ? " · skirtas ranka" : ""}</span>
              </span>
              {!b.revoked && b.active && <button onClick={() => revoke(b.id)} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Nuimti</button>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-2 items-center">
        <GlassSelect value={code} onChange={(e) => setCode(e.target.value)} className={`${inp} min-w-0 flex-1`}>
          {opts.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
        </GlassSelect>
        <input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="galioja dienų (pvz. 31)" className={`${inp} w-44`} inputMode="numeric" />
        <button onClick={grant} disabled={!code} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10 disabled:opacity-40`}>Skirti</button>
      </div>
    </div>
  );
}

/* ================= ŠONINĖ KORTELĖ ================= */
function Drawer({ id, onClose, notify, bump }: { id: string; onClose: () => void; notify: Notify; bump: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [note, setNote] = useState("");
  const load = useCallback(async () => {
    const r = await call<Detail>(`/api/admin/channels/${id}`);
    if (r.ok) { setD(r.data); setNote(r.data.channel.adminNote ?? ""); }
  }, [id]);
  useEffect(() => { setD(null); load(); }, [load]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function act(action: string) {
    if (action === "block" && !confirm("Užblokuoti šį kanalą? Jis nebegalės būti pridėtas iš naujo, kol neatstatysite.")) return;
    const r = await call(`/api/admin/channels/${id}`, "PATCH", { action });
    notify(r.ok, r.ok ? "Atlikta" : "Nepavyko");
    load(); bump();
  }
  async function del() {
    if (!confirm("IŠTRINTI VISAM LAIKUI su visa statistika ir klipais?\n\nJei kanalas vis dar transliuoja lietuviškai, automatinė paieška gali jį pridėti iš naujo. Tokiu atveju geriau naudokite „Blokuoti“.")) return;
    const r = await call(`/api/admin/channels/${id}`, "DELETE");
    notify(r.ok, r.ok ? "Kanalas ištrintas" : "Nepavyko");
    bump(); onClose();
  }
  async function saveNote() {
    const r = await call(`/api/admin/channels/${id}`, "PATCH", { note });
    notify(r.ok, r.ok ? "Pastaba išsaugota" : "Nepavyko");
    bump();
  }

  const c = d?.channel;
  const row = (l: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 py-1.5 border-b border-white/[0.06] text-xs"><span className="text-slate-500">{l}</span><span className="text-slate-200 text-right break-all">{v}</span></div>
  );
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex justify-end bg-[#05030d]/70 sm:backdrop-blur-sm" onClick={onClose}>
      <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
        onClick={(e) => e.stopPropagation()} className="glass-panel w-full sm:w-[28rem] h-full overflow-y-auto !rounded-none !border-y-0 !border-r-0 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white">Kanalo informacija</h3>
          <button onClick={onClose} aria-label="Uždaryti" className="text-slate-400 hover:text-white text-lg leading-none">✕</button>
        </div>
        {!d || !c ? <div className="py-10 text-center text-xs text-slate-500">Kraunama...</div> : (
          <>
            <div className="flex items-center gap-3">
              <Avatar c={c} />
              <div className="min-w-0">
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-base font-bold text-white hover:text-indigo-300 truncate block">{c.displayName}{c.verified && <span className="text-indigo-400 text-sm ml-1">✓</span>}</a>
                <div className={`text-xs ${PC[c.platform]}`}>{PL[c.platform]} · {c.login}</div>
              </div>
            </div>
            <div className="mt-3"><StatusBadge c={c} /></div>
            {d.liveTitle && <div className="mt-3 text-xs text-red-300 bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-2">Dabar transliuoja: {d.liveTitle}</div>}

            <div className="mt-4">
              {row("Reitingo vieta", d.rank ? `#${d.rank} iš ${d.rankTotal} (${d.score?.toFixed(1)} tšk.)` : "nėra reitinge")}
              {row("Vid. žiūrovai (30 d.)", d.avgViewers ? fmt(d.avgViewers) : "–")}
              {row("Valandos / pikas (30 d.)", `${d.hours30} val. / ${fmt(d.peak30)}`)}
              {row("Klipai", d.clips)}
              {row("Paskutinį kartą gyvai", c.lastLive ? `${day(c.lastLive)} (${ago(c.lastLive)})` : "dar nebuvo")}
              {row("Pridėtas", day(c.createdAt))}
              {row("Aktyvuotas", day(c.activatedAt))}
              {row("Pašalinimas po", c.daysLeft === null ? "–" : `${Math.max(0, c.daysLeft)} d.`)}
              {c.status !== "APPROVED" && c.removedReason && row("Pašalinimo priežastis", `${REASON[c.removedReason] ?? c.removedReason}${c.removedAt ? ` · ${day(c.removedAt)}` : ""}`)}
              {row("Savininkas", c.ownerName ?? "neprisijungęs")}
              {row("Kalba", c.language)}
              {row("Platformos patvirtinimas", c.platformVerified ? "Taip" : "Ne")}
              {row("Platformos ID", c.platformId)}
            </div>

            <div className="mt-4">
              <label className="text-[11px] text-slate-500">Pastaba (matote tik jūs)</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="pvz. tikrinti, ar lietuvis" className={`${inp} w-full mt-1`} />
              <button onClick={saveNote} className={`${btn} mt-1.5 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10`}>Išsaugoti pastabą</button>
            </div>

            <BadgesPanel channelId={id} notify={notify} />

            <div className="mt-5 flex flex-wrap gap-2">
              {c.status !== "APPROVED" && <button onClick={() => act("restore")} className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>Aktyvuoti</button>}
              {c.status === "APPROVED" && <button onClick={() => act("keep")} title="Pratęsia galiojimą dar 14 dienų, net jei kanalas netransliuoja" className={`${btn} border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10`}>Palikti 14 d.</button>}
              {c.status === "APPROVED" && <button onClick={() => act("remove")} className={`${btn} border-slate-600 text-slate-300 hover:bg-slate-700/50`}>Pašalinti</button>}
              {c.status !== "REJECTED" && <button onClick={() => act("block")} className={`${btn} border-amber-500/40 text-amber-300 hover:bg-amber-500/10`}>Blokuoti</button>}
              <button onClick={() => act(c.verified ? "unverify" : "verify")} className={`${btn} border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10`}>{c.verified ? "Nuimti ✓" : "Patvirtinti ✓"}</button>
              <button onClick={() => act(c.platformVerified ? "punverify" : "pverify")} title="Twitch Partner nustatomas automatiškai; Kick patvirtinimą pažymite ranka" className={`${btn} border-violet-500/40 text-violet-300 hover:bg-violet-500/10`}>{c.platformVerified ? "Nuimti platformos ✓" : "Platformos ✓"}</button>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className={`${btn} border-slate-700 text-slate-300 hover:bg-slate-700/50`}>Atidaryti platformoje</a>
              <button onClick={del} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}>Ištrinti visam laikui</button>
            </div>
          </>
        )}
      </motion.aside>
    </motion.div>
  );
}

/* ================= PAGRINDINIS ================= */
const NAV: { group: string; items: { k: Tab; label: string; icon: string }[] }[] = [
  { group: "Pagrindinis", items: [
    { k: "overview", label: "Apžvalga", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
    { k: "channels", label: "Kanalai", icon: "M3 7h18v12H3zM10 10l5 3-5 3z" },
    { k: "creators", label: "Kūrėjai ir medaliai", icon: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14L7 22l5-3 5 3-1.5-8" },
    { k: "users", label: "Vartotojai", icon: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M17 7a3 3 0 010 6M21.5 20c0-2.5-1.5-4.5-4-5.3" },
    { k: "messages", label: "Žinutės", icon: "M4 5h16v11H9l-5 4z" },
  ] },
  { group: "Turinys", items: [
    { k: "clips", label: "Klipai", icon: "M3 5h18v14H3zM3 9h18M8 5v4M16 5v4" },
    { k: "vip", label: "VIP rėmėjai", icon: "M3 8l4 4 5-7 5 7 4-4-2 11H5z" },
    { k: "tools", label: "Ženkliukai ir pranešimai", icon: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14L7 22l5-3 5 3-1.5-8" },
  ] },
  { group: "Sistema", items: [{ k: "logs", label: "Žurnalas", icon: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5" }] },
];
const TITLE: Record<Tab, string> = { overview: "Apžvalga", channels: "Kanalai", creators: "Kūrėjai ir medaliai", clips: "Klipai", vip: "VIP rėmėjai", users: "Vartotojai", messages: "Žinutės", tools: "Ženkliukai ir pranešimai", logs: "Žurnalas" };

export default function AdminClient({ name }: { name: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [refreshKey, setRefreshKey] = useState(0);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [unread, setUnread] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);

  // neperskaitytų žinučių skaičius meniu ženkliukui
  useEffect(() => {
    let on = true;
    call<{ unread: number }>("/api/admin/messages?count=1").then((r) => { if (on && r.ok) setUnread(r.data.unread); });
    return () => { on = false; };
  }, [refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Ctrl+K / Cmd+K atidaro paiešką
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const notify: Notify = (ok, text) => setToast({ ok, text });
  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);
  const closeDrawer = useCallback(() => setDrawer(null), []);
  const shared: Shared = { refreshKey, notify, bump, openDrawer: setDrawer };
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen text-slate-100 lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="lg:sticky lg:top-0 lg:h-screen border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0a0716]/80 sm:backdrop-blur-xl p-3 lg:p-4 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
        <div className="hidden lg:flex items-center gap-3 px-2 pb-5 pt-1">
          <motion.div initial={{ rotate: -12, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-[0_0_24px_rgba(99,102,241,0.55)]">▶</motion.div>
          <div className="leading-tight"><div className="text-sm font-extrabold text-white">Streameriai.Lt</div><div className="text-[11px] text-indigo-300">Admin panelė</div></div>
        </div>
        {NAV.map((g) => (
          <div key={g.group} className="flex lg:block gap-1">
            <div className="hidden lg:block px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">{g.group}</div>
            {g.items.map((it) => {
              const on = tab === it.k;
              return (
                <button key={it.k} onClick={() => setTab(it.k)} aria-current={on ? "page" : undefined}
                  className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] whitespace-nowrap transition-colors ${on ? "text-white" : "text-slate-400 hover:text-white hover:bg-white/[0.05]"}`}>
                  {on && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-indigo-500/20 border border-indigo-400/30 shadow-[0_0_20px_-6px_rgba(99,102,241,0.7)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <svg className="relative h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={it.icon} /></svg>
                  <span className="relative">{it.label}</span>
                  {it.k === "messages" && unread > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="relative ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(244,63,94,0.6)]">{unread}</motion.span>}
                </button>
              );
            })}
          </div>
        ))}
        <div className="hidden lg:flex mt-auto items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
          <div className="h-8 w-8 rounded-full bg-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-200">{name[0]?.toUpperCase()}</div>
          <div className="min-w-0"><div className="truncate text-xs font-semibold text-white">{name}</div><div className="text-[11px] text-slate-500">Administratorius</div></div>
        </div>
      </aside>

      <main className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/[0.06] bg-[#07050f]/80 px-4 sm:px-8 py-3 sm:backdrop-blur-xl">
          <h1 className="hidden sm:block text-lg font-extrabold text-white mr-2">{TITLE[tab]}</h1>
          <button onClick={() => setSearchOpen(true)} className="glass-input flex flex-1 max-w-md items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-500 hover:text-slate-300 transition-colors" aria-label="Atidaryti paiešką">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <span className="truncate">Ieškoti kanalo, vartotojo, klipo…</span>
            <kbd className="ml-auto hidden sm:inline rounded border border-white/15 px-1.5 text-[10px]">Ctrl K</kbd>
          </button>
          <span className="flex-1" />
          <button onClick={() => { bump(); notify(true, "Duomenys atnaujinti"); }} className="glass-input rounded-xl px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.08] transition-colors">↻ Atnaujinti</button>
          <a href="/" className="hidden sm:inline text-xs text-indigo-300 hover:text-white transition-colors">← Į svetainę</a>
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
              {tab === "overview" && <OverviewTab {...shared} go={setTab} />}
              {tab === "channels" && <ChannelsTab {...shared} />}
              {tab === "creators" && <CreatorsTab {...shared} />}
              {tab === "clips" && <ClipsTab {...shared} />}
              {tab === "vip" && <VipTab {...shared} />}
              {tab === "users" && <UsersTab {...shared} />}
              {tab === "messages" && <MessagesTab {...shared} />}
              {tab === "tools" && <ToolsTab notify={notify} openDrawer={setDrawer} />}
              {tab === "logs" && <LogsTab {...shared} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <SearchPalette open={searchOpen} onClose={closeSearch} onChannel={(id) => setDrawer(id)} onGo={(t) => setTab(t)} />
      <AnimatePresence>{drawer && <Drawer key={drawer} id={drawer} onClose={closeDrawer} notify={notify} bump={bump} />}</AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.text} initial={{ opacity: 0, y: 20, x: "-50%", scale: 0.95 }} animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }} exit={{ opacity: 0, y: 12, x: "-50%" }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`fixed bottom-4 left-1/2 z-[80] px-4 py-2.5 rounded-xl text-xs border sm:backdrop-blur-xl shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)] ${toast.ok ? "bg-emerald-950/85 border-emerald-500/40 text-emerald-200" : "bg-red-950/85 border-red-500/40 text-red-200"}`}>{toast.text}</motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
