"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Radio, Crown, Trophy, Film, Search, Play, Eye, X, ExternalLink,
  Activity, UserCheck, ArrowUpRight, TrendingUp, BadgeCheck, Sparkles, ArrowUp, ArrowDown,
} from "lucide-react";
import { EXPIRE_DAYS } from "@/lib/config";
import { vipKey, type VipSponsor } from "@/lib/vip";
import HeroBanner from "./HeroBanner";
import BadgeRow from "@/components/BadgeSticker";
import type { BadgeInfo } from "@/lib/badges";

type Platform = "TWITCH" | "KICK" | "YOUTUBE";
type Channel = {
  login: string; platformVerified: boolean; displayName: string; avatarUrl: string | null; url: string; platform: Platform;
  verified: boolean; followers: number; stats?: { avgViewers: number }[];
};
type Stream = {
  id: string; title: string; game: string; category: string; viewers: number;
  thumbnailUrl: string | null; tags: string[]; channel: Channel; badges?: BadgeInfo[];
};
type Rank = {
  id: string; rank: number; score: number; growthPct: number | null; avgViewers: number; hours: number;
  partAudience: number; partConsistency: number; prevRank: number | null; isNew: boolean; prevAvgViewers: number | null; altPlatforms: string; channel: Channel;
};
type Clip = {
  id: string; title: string; views: number; durationSec: number; createdAt: string; gameName: string | null;
  thumbnailUrl: string | null; embedUrl: string | null; channel: Channel;
};

type Group = { key: string; primary: Stream; all: Stream[]; viewers: number };
const LIVE_PAGE = 12; // kiek transliacijų viename puslapyje
const CLIP_PAGE = 8; // kiek klipų viename puslapyje

const BRAND: Record<Platform, string> = {
  TWITCH: "M11.571 4.714h1.715v5.143H11.571zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z",
  KICK: "M1.333 0h21.334V24H1.333V0zm14.28 6.012h-3.21v3.818L8.683 6.012H5.068v11.976h3.615v-3.818l3.72 3.818h3.21l-4.733-4.858 4.733-7.136z",
  YOUTUBE: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};
const PLAT: Record<Platform, { label: string; text: string; active: string }> = {
  TWITCH: { label: "Twitch", text: "text-purple-400", active: "bg-[#9146FF] text-white" },
  KICK: { label: "Kick", text: "text-emerald-400", active: "bg-[#53FC18] text-black" },
  YOUTUBE: { label: "YouTube", text: "text-red-400", active: "bg-[#FF0000] text-white" },
};

function Brand({ p, className = "w-4 h-4" }: { p: Platform; className?: string }) {
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="currentColor">
      <path d={BRAND[p]} />
    </svg>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");
const hue = (s: string) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;
const grad = (s: string) => ({
  background: `linear-gradient(135deg,hsl(${hue(s)},55%,14%),hsl(${(hue(s) + 60) % 360},65%,30%))`,
});
const short = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".0", "")}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(".0", "")}K` : String(n));
const agoLt = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 60) return `prieš ${m} min.`;
  const h = Math.round(m / 60);
  return h < 24 ? `prieš ${h} val.` : `prieš ${Math.round(h / 24)} d.`;
};
const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Avatar({ name, src, className = "w-9 h-9 rounded-full text-xs" }: { name: string; src: string | null; className?: string }) {
  const [bad, setBad] = useState(false);
  if (src && !bad) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setBad(true)} className={`${className} shrink-0 object-cover border border-slate-700`} />
    );
  }
  return (
    <div className={`${className} shrink-0 flex items-center justify-center font-bold text-white border border-slate-700`} style={grad(name)}>
      {name[0]}
    </div>
  );
}

function Thumb({ src, seed, className = "" }: { src: string | null; seed: string; className?: string }) {
  const [bad, setBad] = useState(false);
  // Kick miniatiūros pagal nutylėjimą 720 px aukščio: kortelėms pakanka 360 (Kick palaiko tik 360 ir 720)
  const small = src ? src.replace(/(web\.kick\.com\/api\/v1\/channels\/[^?]+\/thumbnail\.jpe?g\?height=)720/, "$1360") : src;
  return (
    <div className={`overflow-hidden ${className}`} style={grad(seed)}>
      {small && !bad && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={small} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} className="absolute inset-0 w-full h-full object-cover" loading="lazy" decoding="async" />
      )}
    </div>
  );
}

function useApi<T>(url: string, every = 60_000) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return; // nekraunome, kai skirtukas nematomas
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as T;
        if (alive) {
          // atnaujiname tik jei duomenys pasikeitė, kad puslapis be reikalo nepersipieštų
          setData((prev) => (prev !== null && JSON.stringify(prev) === JSON.stringify(j) ? prev : j));
          setErr(false);
        }
      } catch {
        if (alive) setErr(true);
      }
    };
    load();
    const t = setInterval(load, every);
    const onVis = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [url, every]);
  return { data, err };
}

const NAV = [
  ["#transliacijos", "Transliacijos", Activity, "text-indigo-400"],
  ["#klipai", "Populiariausi Klipai", Film, "text-violet-400"],
  ["#reitingas", "TOP Kanalai", Trophy, "text-amber-400"],
] as const;

export default function HomeClient({ seo }: { seo?: React.ReactNode }) {
  const live = useApi<{ totals: { live: number; viewers: number }; streams: Stream[] }>("/api/streams/live");
  const [boardPage, setBoardPage] = useState(1);
  const [boardTab, setBoardTab] = useState<"all" | "TWITCH" | "KICK" | "YOUTUBE" | "rising" | "new">("all");
  const board = useApi<{ period: string | null; items: Rank[]; total: number; page: number; pageSize: number; totalPages: number }>(
    `/api/leaderboard?page=${boardPage}&tab=${boardTab === "rising" ? "rising" : boardTab === "new" ? "new" : "main"}&platform=${boardTab === "all" || boardTab === "rising" || boardTab === "new" ? "" : boardTab}`,
    300_000
  );
  const clipsApi = useApi<{ clips: Clip[] }>("/api/clips", 300_000);
  const vip = useApi<{ sponsors: VipSponsor[] }>("/api/vip", 300_000);
  const vipKeys = useMemo(() => new Set((vip.data?.sponsors ?? []).map((s) => vipKey(s.platform, s.login))), [vip.data]);
  const me = useApi<{ user: { id: string; displayName: string; avatarUrl: string | null; isAdmin?: boolean } | null; unseenReplies?: number; hasVip?: boolean }>("/api/auth/me", 300_000);

  const [plat, setPlat] = useState<"all" | Platform>("all");
  const [game, setGame] = useState(""); // pasirinkta kategorija (žaidimas); tuščia = visos
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<null | "login" | "connect" | "done">(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [cPeriod, setCPeriod] = useState<1 | 3 | 7>(7);
  const [cGame, setCGame] = useState("");
  const [cQ, setCQ] = useState("");
  const [cSort, setCSort] = useState<"views" | "new">("views");
  const [busy, setBusy] = useState(false);
  const [already, setAlready] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [livePage, setLivePage] = useState(1);
  const [clipPage, setClipPage] = useState(1);
  useEffect(() => { setLivePage(1); }, [plat, game, q]);
  // Filtrai išlieka perkrovus puslapį
  useEffect(() => {
    try {
      const j = JSON.parse(localStorage.getItem("sl_live_filters") ?? "{}") as { plat?: string; game?: string };
      if (j.plat === "TWITCH" || j.plat === "KICK" || j.plat === "YOUTUBE") setPlat(j.plat);
      if (typeof j.game === "string") setGame(j.game.slice(0, 120));
    } catch { /* naršyklė neleidžia saugoti */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("sl_live_filters", JSON.stringify({ plat, game })); } catch { /* ignoruojame */ }
  }, [plat, game]);
  useEffect(() => { setClipPage(1); }, [cPeriod, cGame, cQ, cSort]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setModal(null); setClip(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const streams = live.data?.streams ?? [];
  const podiumOn = !!board.data && boardTab !== "rising" && (board.data.page ?? 1) === 1 && board.data.items.length >= 3;
  const liveBy = useMemo(() => {
    const m = new Map<string, { href: string; viewers: number }>();
    for (const x of streams) {
      const k = identity(x.channel.login || x.channel.displayName);
      const cur = m.get(k);
      if (!cur || x.viewers > cur.viewers) m.set(k, { href: x.channel.url, viewers: x.viewers });
    }
    return m;
  }, [streams]);
  const gameOf = (x: Stream) => x.game?.trim() || "Kita";
  // Kategorijų skaičiai pagal platformą ir paiešką (be pačios kategorijos filtro)
  const gameCounts = useMemo(() => {
    const s = q.trim().toLowerCase();
    const m = new Map<string, number>();
    for (const x of streams) {
      if (plat !== "all" && x.channel.platform !== plat) continue;
      if (s && !`${x.channel.displayName} ${x.title} ${x.game}`.toLowerCase().includes(s)) continue;
      m.set(gameOf(x), (m.get(gameOf(x)) ?? 0) + x.viewers);
    }
    // žaidimai pagal bendrą žiūrovų skaičių
    return [...m.entries()].map(([name, viewers]) => ({ name, viewers })).sort((a, b) => b.viewers - a.viewers || a.name.localeCompare(b.name, "lt"));
  }, [streams, plat, q]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return streams.filter(
      (x) =>
        (plat === "all" || x.channel.platform === plat) &&
        (!game || gameOf(x) === game) &&
        (!s || `${x.channel.displayName} ${x.title} ${x.game}`.toLowerCase().includes(s))
    );
  }, [streams, plat, game, q]);
  const filtersOn = !!game || plat !== "all" || !!q.trim();
  const clearLive = () => { setGame(""); setPlat("all"); setQ(""); };

  const counts = (["TWITCH", "KICK", "YOUTUBE"] as Platform[]).map((p) => ({
    p, n: streams.filter((s) => s.channel.platform === p).length,
  }));

  // Tas pats kūrėjas keliose platformose (pagal vienodą vartotojo vardą) rodomas viena kortele
  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, Stream[]>();
    for (const x of filtered) {
      const k = identity(x.channel.login || x.channel.displayName);
      const arr = map.get(k);
      if (arr) arr.push(x);
      else map.set(k, [x]);
    }
    return [...map.entries()]
      .map(([key, all]) => {
        const sorted = [...all].sort((a, b) => b.viewers - a.viewers);
        return { key, primary: sorted[0], all: sorted, viewers: sorted.reduce((a, x) => a + x.viewers, 0) };
      })
      .sort((a, b) => b.viewers - a.viewers);
  }, [filtered]);
  const liveTotalPages = Math.max(1, Math.ceil(groups.length / LIVE_PAGE));
  const lp = Math.min(livePage, liveTotalPages);
  const pagedGroups = groups.slice((lp - 1) * LIVE_PAGE, lp * LIVE_PAGE);
  const clipsRaw = clipsApi.data?.clips;
  const clipsFiltered = cPeriod !== 7 || !!cGame || !!cQ.trim() || cSort !== "views";
  // Klipai pagal laikotarpį ir paiešką (be žaidimo filtro): iš jų skaičiuojami žaidimų skaičiai
  const clipsInScope = useMemo(() => {
    const since = Date.now() - cPeriod * 86_400_000;
    const ql = cQ.trim().toLowerCase();
    return (clipsRaw ?? []).filter((c) =>
      new Date(c.createdAt).getTime() >= since &&
      (!ql || c.channel.displayName.toLowerCase().includes(ql) || c.title.toLowerCase().includes(ql)));
  }, [clipsRaw, cPeriod, cQ]);
  const clipGamesScoped = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of clipsInScope) if (c.gameName) m.set(c.gameName, (m.get(c.gameName) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [clipsInScope]);
  const clipsAll = useMemo(() => {
    let a = clipsInScope.filter((c) => !cGame || c.gameName === cGame);
    if (cSort === "new") a = [...a].sort((x, y) => +new Date(y.createdAt) - +new Date(x.createdAt));
    else a = [...a].sort((x, y) => y.views - x.views);
    if (!clipsFiltered) {
      // numatytas vaizdas: ne daugiau kaip 2 klipai iš vieno kanalo (VIP rėmėjams riba netaikoma) ir iki 48 iš viso
      const per = new Map<string, number>();
      a = a.filter((c) => { if (vipKeys.has(vipKey(c.channel.platform, c.channel.login))) return true; const n = per.get(c.channel.login) ?? 0; if (n >= 2) return false; per.set(c.channel.login, n + 1); return true; }).slice(0, 48);
    }
    return a;
  }, [clipsInScope, cGame, cSort, clipsFiltered, vipKeys]);
  const clipPages = Math.max(1, Math.ceil(clipsAll.length / CLIP_PAGE));
  const cp = Math.min(clipPage, clipPages);

  useEffect(() => {
    document.body.style.overflow = modal !== null || clip !== null ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [modal, clip]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setFormErr("");
    try {
      const r = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName: f.get("name"), platform: f.get("platform"), url: f.get("url") }),
      });
      if (r.ok) { const j = (await r.json().catch(() => ({}))) as { already?: boolean }; setAlready(!!j.already); setModal("done"); }
      else setFormErr(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "Nepavyko pateikti paraiškos");
    } catch {
      setFormErr("Nepavyko pasiekti serverio");
    }
    setBusy(false);
  }

  const field = "w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500";

  return (
    <div className="relative min-h-screen bg-[#0B0F17] text-slate-100">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[520px] pointer-events-none z-0 bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,rgba(79,70,229,0.16),transparent)]" />
      {/* Labai silpni fono švytėjimai, kad puslapis už banerio neatrodytų tuščias (telefonuose išjungta) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none z-0 max-sm:hidden">
        <div className="absolute top-[14%] -left-48 h-[520px] w-[520px] rounded-full bg-indigo-600/[0.08] blur-[140px]" />
        <div className="absolute top-[34%] -right-48 h-[560px] w-[560px] rounded-full bg-violet-600/[0.08] blur-[150px]" />
        <div className="absolute top-[54%] -left-40 h-[540px] w-[540px] rounded-full bg-sky-500/[0.065] blur-[150px]" />
        <div className="absolute top-[72%] -right-44 h-[560px] w-[560px] rounded-full bg-indigo-600/[0.08] blur-[150px]" />
        <div className="absolute bottom-[3%] left-1/4 h-[460px] w-[620px] rounded-full bg-violet-600/[0.07] blur-[150px]" />
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#0B0F17]/95 sm:bg-[#0B0F17]/80 sm:backdrop-blur-xl border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <a href="#" className="flex items-center gap-2.5 group">
              <img src="/logo.png" alt="Streameriai.Lt" width={40} height={40} className="w-10 h-10 object-contain drop-shadow-[0_0_10px_rgba(124,58,237,0.6)] group-hover:scale-105 transition-transform" />
              <span className="text-base sm:text-lg font-bold tracking-tight text-white">Streameriai<span className="text-indigo-400">.Lt</span></span>
            </a>
            
          </div>
          <nav className="hidden lg:flex items-center gap-1">
            {NAV.map(([href, label, Icon, c]) => (
              <a key={href} href={href} className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 transition-all flex items-center gap-2">
                <Icon className={`w-3.5 h-3.5 ${c}`} />{label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {me.data?.user ? (
              <div className="flex items-center gap-2.5">
                <Avatar name={me.data.user.displayName} src={me.data.user.avatarUrl} className="w-8 h-8 rounded-full text-xs" />
                <span className="hidden sm:block text-xs font-semibold text-slate-200 max-w-[8rem] truncate">{me.data.user.displayName}</span>
                {(me.data.unseenReplies ?? 0) > 0 && <a href="/kontaktai" className="text-xs font-semibold text-emerald-200 hover:text-emerald-100 border border-emerald-500/40 bg-emerald-500/10 rounded-md px-2 py-1 whitespace-nowrap">Atsakymas ({me.data.unseenReplies})</a>}
                {me.data.hasVip && <a href="/vip" className="text-xs font-semibold text-amber-200 hover:text-amber-100 border border-amber-500/40 bg-amber-500/10 rounded-md px-2 py-1 whitespace-nowrap">VIP kortelė</a>}
                {me.data.user.isAdmin && <a href="/admin" className="max-sm:hidden text-xs font-semibold text-indigo-300 hover:text-indigo-200 border border-indigo-500/40 rounded-md px-2 py-1">Admin</a>}
                <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.reload(); }} className="text-xs text-slate-400 hover:text-white transition-colors">Atsijungti</button>
              </div>
            ) : (
              <button onClick={() => setModal("login")} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm shadow-indigo-600/30 transition-all active:scale-[.98]">
              <UserCheck className="w-3.5 h-3.5" />Prisijungti
            </button>
            )}
          </div>
        </div>
        <nav className="lg:hidden flex gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {NAV.map(([href, label, Icon, c]) => (
            <a key={href} href={href} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-900 flex items-center gap-2 whitespace-nowrap">
              <Icon className={`w-3.5 h-3.5 ${c}`} />
              <span className="min-[420px]:hidden">{label === "Transliacijos" ? "Gyvai" : label === "Populiariausi Klipai" ? "Klipai" : "TOP"}</span>
              <span className="hidden min-[420px]:inline">{label}</span>
            </a>
          ))}
        
          {me.data?.user?.isAdmin && <a href="/admin" className="px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-300 hover:bg-slate-900 whitespace-nowrap">Admin</a>}
        </nav>
      </header>

      <main className="relative z-10">
        {/* HERO */}
        <HeroBanner
          liveCount={live.data ? new Set(streams.map((x) => identity(x.channel.login))).size : null}
          viewers={live.data ? live.data.totals.viewers : null}
          counts={{ TWITCH: counts[0].n, KICK: counts[1].n, YOUTUBE: counts[2].n }}
          streams={streams.map((x) => ({ login: x.channel.login, platform: x.channel.platform, title: x.title, game: x.game, viewers: x.viewers }))}
          avatars={(() => {
            const seen = new Set<string>();
            const out: { key: string; url: string; name: string; platform: Platform; href: string; viewers: number }[] = [];
            for (const x of streams) {
              const k = identity(x.channel.login);
              if (!x.channel.avatarUrl || seen.has(k)) continue;
              seen.add(k);
              out.push({ key: k, url: x.channel.avatarUrl, name: x.channel.displayName, platform: x.channel.platform, href: x.channel.url, viewers: x.viewers });
            }
            return out;
          })()}
          vipSponsors={vip.data?.sponsors ?? []}
          vipUrl={DISCORD_URL}
        />

        {/* LIVE */}
        <section id="transliacijos" className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" /><h2 className="text-2xl font-bold text-white tracking-tight">Tiesioginės Transliacijos</h2></div>
              <p className="text-xs text-slate-400 mt-1">Transliacijos vykstančios šiuo metu iš įvairių platformų</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti pagal vardą ar žaidimą..." className="pl-9 pr-4 py-2 bg-slate-900/90 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors w-full sm:w-60" />
              </div>
              <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Kategorija" className="max-w-[16rem] bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer">
                <option value="">Visi</option>
                {game && !gameCounts.some((g) => g.name === game) && <option value={game}>{game}</option>}
                {gameCounts.map((g) => <option key={g.name} value={g.name}>{g.name} ({g.viewers.toLocaleString("lt-LT")} žiūr.)</option>)}
              </select>
              <div className="flex max-w-full overflow-x-auto bg-slate-900 p-1 rounded-lg border border-slate-800 [scrollbar-width:none]">
                {(["all", "TWITCH", "KICK", "YOUTUBE"] as const).map((k) => (
                  <button key={k} onClick={() => setPlat(k)} className={`shrink-0 px-3 py-2 sm:py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${plat === k ? (k === "all" ? "bg-indigo-600 text-white" : PLAT[k].active) : "text-slate-400 hover:text-white"}`}>
                    {k !== "all" && <Brand p={k} className="w-3.5 h-3.5" />}{k === "all" ? "Visi" : PLAT[k].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {live.err && !live.data ? (
            <Empty title="Nepavyko gauti duomenų" text="Patikrinkite, ar veikia serveris (npm run dev) ir duomenų bazė." />
          ) : !live.data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => <div key={i} className="h-72 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-200">{filtersOn ? "Pagal pasirinktus filtrus nieko nerasta" : "Šiuo metu gyvų transliacijų nerasta"}</p>
              <p className="mt-1 text-xs text-slate-500">{filtersOn ? "Pabandykite kitą kategoriją ar platformą." : "Užsukite vėliau."}</p>
              {filtersOn && <button onClick={clearLive} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500">Rodyti visas</button>}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {pagedGroups.map((g) => {
                  const s = g.primary;
                  const isVip = g.all.some((x) => vipKeys.has(vipKey(x.channel.platform, x.channel.login)));
                  return (
                    <div key={g.key} className={`${isVip ? "vip-card " : ""}group bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 rounded-xl overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40 flex flex-col`}>
                      <a href={s.channel.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-video">
                        <Thumb src={s.thumbnailUrl} seed={s.channel.displayName + s.game} className="absolute inset-0" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        <span className="absolute top-2 left-2 bg-slate-950/80 border border-slate-700/60 text-[10px] font-medium px-1.5 py-0.5 rounded-md flex items-center gap-1.5">
                          {g.all.map((x) => (
                            <span key={x.id} className={`flex items-center gap-1 ${PLAT[x.channel.platform].text}`}>
                              <Brand p={x.channel.platform} className="w-3 h-3" />
                              {g.all.length === 1 && PLAT[x.channel.platform].label}
                            </span>
                          ))}
                        </span>
                        <span className="absolute top-2 right-2 bg-slate-950/90 border border-slate-800 text-slate-200 text-[10px] font-medium px-2 py-0.5 rounded-md flex items-center gap-1" title={g.all.length > 1 ? "Bendras žiūrovų skaičius visose platformose" : undefined}>
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />{fmt(g.viewers)}
                        </span>
                        <span className="absolute inset-0 bg-indigo-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"><Play className="w-4 h-4 ml-0.5" fill="currentColor" /></span>
                        </span>
                      </a>
                      <div className="p-3 flex-1 flex flex-col gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={s.channel.displayName} src={s.channel.avatarUrl} className="w-8 h-8 rounded-full text-[11px]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <h4 className="font-semibold text-white text-[13px] truncate">{s.channel.displayName}</h4>
                              {isVip && <span className="vip-chip shrink-0" title="VIP rėmėjas"><Crown className="w-2.5 h-2.5" />VIP</span>}
                              {s.badges?.length ? <BadgeRow items={s.badges} w={42} max={2} className="shrink-0" /> : null}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{s.game}</p>
                          </div>
                          <a href={s.channel.url} target="_blank" rel="noopener noreferrer" aria-label="Atidaryti transliaciją" className="text-slate-500 hover:text-indigo-400 transition-colors shrink-0"><ExternalLink className="w-3.5 h-3.5" /></a>
                        </div>
                        <h3 className="text-[11px] text-slate-300 font-medium line-clamp-2 leading-snug">{s.title}</h3>
                        {g.all.length > 1 && (
                          <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                            {g.all.map((x) => (
                              <a key={x.id} href={x.channel.url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-1 text-[10px] font-medium border border-slate-700/60 rounded px-1.5 py-0.5 hover:bg-slate-800 transition-colors ${PLAT[x.channel.platform].text}`}>
                                <Brand p={x.channel.platform} className="w-3 h-3" />{fmt(x.viewers)}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {liveTotalPages > 1 && (
                <Pager page={lp} total={liveTotalPages} count={groups.length} size={LIVE_PAGE} onChange={(n) => { setLivePage(n); document.getElementById("transliacijos")?.scrollIntoView({ behavior: "smooth" }); }} />
              )}
            </>
          )}
        </section>

        {/* CLIPS */}
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div className="h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent" /></div>
        <section id="klipai" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2"><Film className="w-5 h-5 text-indigo-400" />Populiariausi Savaitės Klipai</h2>
            <p className="text-xs text-slate-400 mt-1">Įsimintiniausi momentai iš Lietuvos streamų. Kol kas rodomi Twitch klipai, Kick klipai bus pridėti vėliau.</p>
          </div>
          {clipsApi.data && clipsApi.data.clips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <div className="inline-flex bg-slate-900/70 border border-slate-800 rounded-lg p-0.5" role="group" aria-label="Laikotarpis">
                {([[1, "24 val."], [3, "3 d."], [7, "7 d."]] as const).map(([d, l]) => (
                  <button key={d} onClick={() => setCPeriod(d)} aria-pressed={cPeriod === d} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${cPeriod === d ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"}`}>{l}</button>
                ))}
              </div>
              <select value={cGame} onChange={(e) => setCGame(e.target.value)} aria-label="Žaidimas" className="bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 max-w-[11rem] focus:outline-none focus:border-indigo-500">
                <option value="">Visi žaidimai</option>
                {clipGamesScoped.map(([g, n]) => <option key={g} value={g}>{g} ({n})</option>)}
                {cGame && !clipGamesScoped.some(([g]) => g === cGame) && <option value={cGame}>{cGame} (0)</option>}
              </select>
              <div className="relative flex-1 min-w-40 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={cQ} onChange={(e) => setCQ(e.target.value)} placeholder="Streameris ar pavadinimas" aria-label="Paieška klipuose" className="w-full bg-slate-900/70 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500" />
              </div>
              <select value={cSort} onChange={(e) => setCSort(e.target.value as "views" | "new")} aria-label="Rikiavimas" className="bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500">
                <option value="views">Populiariausi</option><option value="new">Naujausi</option>
              </select>
              {clipsFiltered && <button onClick={() => { setCPeriod(7); setCGame(""); setCQ(""); setCSort("views"); }} className="text-xs text-slate-400 hover:text-white underline underline-offset-2">Išvalyti</button>}
              <span className="ml-auto text-[11px] text-slate-500">{!clipsFiltered && clipsInScope.length > clipsAll.length ? `${clipsAll.length} iš ${clipsInScope.length} klipų (iki 2 iš kanalo)` : `${clipsAll.length} klipų`}</span>
            </div>
          )}
          {!clipsApi.data ? <div className="text-xs text-slate-500">{clipsApi.err ? "Nepavyko gauti klipų" : "Kraunama..."}</div>
            : clipsApi.data.clips.length === 0 ? <Empty title="Šiuo metu klipų nėra" text="Kol kas rodomi Twitch klipai, o Kick klipai bus pridėti vėliau, kai atsiras tokia galimybė." />
            : clipsAll.length === 0 ? (
              <div className="text-center py-14 bg-slate-900/40 rounded-xl border border-slate-800">
                <Film className="w-9 h-9 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-300 font-medium text-sm">Pagal šiuos filtrus klipų nerasta</p>
                <p className="text-slate-500 text-xs mt-1">Pabandyk ilgesnį laikotarpį ar kitą žaidimą.</p>
                <button onClick={() => { setCPeriod(7); setCGame(""); setCQ(""); setCSort("views"); }} className="mt-4 text-xs font-medium text-indigo-300 border border-indigo-500/40 hover:bg-indigo-500/10 px-3.5 py-1.5 rounded-lg transition-colors">Išvalyti filtrus</button>
              </div>
            )
            : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {clipsAll.slice((cp - 1) * CLIP_PAGE, cp * CLIP_PAGE).map((c) => (
                    <div key={c.id} onClick={() => setClip(c)} className="group bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1">
                      <div className="relative aspect-video">
                        <Thumb src={c.thumbnailUrl} seed={c.channel.displayName + "clip"} className="absolute inset-0" />
                        <div className="absolute inset-0 flex items-center justify-center"><span className="w-8 h-8 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"><Play className="w-4 h-4 ml-0.5" fill="currentColor" /></span></div>
                        <span className="absolute bottom-1.5 right-1.5 bg-slate-950/90 text-slate-200 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-slate-800">{dur(c.durationSec)}</span>
                      </div>
                      <div className="p-2.5">
                        <h3 className="font-semibold text-white text-[11px] line-clamp-1 group-hover:text-indigo-400 transition-colors">{c.title}</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{c.gameName ?? "Kita"} · {agoLt(c.createdAt)}</p>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
                          <span className="font-medium text-slate-300 truncate">@{c.channel.displayName}</span>
                          <span className="clip-views shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-200 pl-1.5 pr-2 py-0.5 font-semibold tabular-nums"><Eye className="clip-eye w-3 h-3 text-indigo-300" />{short(c.views)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {clipPages > 1 && (
                  <Pager page={cp} total={clipPages} count={clipsAll.length} size={CLIP_PAGE} onChange={(n) => { setClipPage(n); document.getElementById("klipai")?.scrollIntoView({ behavior: "smooth" }); }} />
                )}
              </>
            )}
        </section>

        {/* LEADERBOARD */}
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div className="h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent" /></div>
        <section id="reitingas" className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md mb-2"><Trophy className="w-3.5 h-3.5" />Oficialus Reitingas</div>
                <h2 className="text-2xl font-bold text-white tracking-tight">TOP Streameriai Lietuvoje</h2>
                <p className="text-xs text-slate-400 mt-1">{boardTab === "rising" ? "Kanalai, kurių vidutinis žiūrovų skaičius per pastarąsias 7 dienas labiausiai išaugo, palyginti su ankstesnėmis 7 dienomis." : boardTab === "new" ? "Nauji kūrėjai, prisijungę per pastarąsias 3 savaites. Vertinami pagal tas pačias taisykles, bet greičiau patenka į sąrašą." : "Pastarųjų 30 dienų reitingas pagal žiūrovų skaičių, žiūrėtas valandas ir transliacijų nuoseklumą. Tas pats kūrėjas keliose platformose skaičiuojamas kaip vienas. Atnaujinamas kas valandą. Tai ilgalaikis reitingas, o ne dabartiniai žiūrovai – šiuo metu transliuojantys pažymėti raudonu „GYVAI“."}</p>
              </div>
              <div className="text-xs text-slate-500 font-medium">Duomenys sinchronizuojami per oficialias API sąsajas</div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex max-w-full overflow-x-auto bg-slate-900 p-1 rounded-lg border border-slate-800 [scrollbar-width:none]">
                {([["all", "Visi"], ["new", "Naujokai"], ["TWITCH", "Twitch"], ["KICK", "Kick"], ["YOUTUBE", "YouTube"], ["rising", "Kylančios"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => { setBoardTab(k); setBoardPage(1); }} className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 sm:py-1.5 rounded-md text-xs font-semibold transition-all ${boardTab === k ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}>
                    {k === "TWITCH" || k === "KICK" || k === "YOUTUBE" ? (
                      <span className={PLAT[k].text}><Brand p={k} className="w-3.5 h-3.5" /></span>
                    ) : k === "rising" ? (
                      <span className="rise-icon text-emerald-400"><TrendingUp className="w-3.5 h-3.5" /></span>
                    ) : k === "new" ? (
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    ) : null}
                    {l}
                  </button>
                ))}
              </div>
              {boardTab !== "rising" && (
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-indigo-400" />Auditorija</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-emerald-400" />Nuoseklumas</span>
                </div>
              )}
            </div>
            {(() => {
              const its = board.data?.items ?? [];
              const showPodium = !!board.data && boardTab !== "rising" && (board.data.page ?? 1) === 1 && its.length >= 3;
              if (!showPodium) return null;
              const top = Math.max(its[0].score, 0.1);
              const order = [1, 0, 2];
              const tone = [
                { ring: "border-amber-400/50 shadow-[0_0_30px_rgba(251,191,36,0.18)]", chip: "bg-amber-400 text-slate-950", bar: "bg-amber-400", glow: "from-amber-400/15" },
                { ring: "border-slate-300/40", chip: "bg-slate-300 text-slate-950", bar: "bg-slate-300", glow: "from-slate-300/10" },
                { ring: "border-orange-400/40", chip: "bg-orange-400 text-slate-950", bar: "bg-orange-400", glow: "from-orange-400/10" },
              ];
              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:items-end">
                  {order.map((i) => {
                    const t = its[i];
                    const p = t.channel.platform;
                    const alts = (t.altPlatforms ? t.altPlatforms.split(",") : []).filter((x): x is Platform => x in PLAT);
                    const lv = liveBy.get(identity(t.channel.login || t.channel.displayName));
                    const first = i === 0;
                    return (
                      <div key={t.id} className={`relative overflow-hidden rounded-xl border bg-slate-900/80 bg-gradient-to-b ${tone[i].glow} to-transparent p-4 sm:p-5 ${tone[i].ring} ${first ? "sm:order-2 sm:pb-7 sm:pt-6" : i === 1 ? "sm:order-1" : "sm:order-3"}`}>
                        <div className="flex items-start justify-between">
                          <span className={`inline-flex h-7 min-w-7 px-2 items-center justify-center rounded-md text-sm font-extrabold ${tone[i].chip}`}>{i + 1}</span>
                          <div className="flex items-center gap-2">
                            {lv && (
                              <a href={lv.href} target="_blank" rel="noopener noreferrer" title={`Transliuoja dabar · ${fmt(lv.viewers)} žiūr.`} className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/40 px-2 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-500/25">
                                <span className="relative flex h-1.5 w-1.5"><span className="absolute inset-0 rounded-full bg-red-500 motion-safe:animate-ping" /><span className="relative h-1.5 w-1.5 rounded-full bg-red-500" /></span>GYVAI
                              </a>
                            )}
                            {boardTab === "all" && <Move rank={t.rank} prev={t.prevRank} isNew={t.isNew} />}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-col items-center text-center">
                          <Avatar name={t.channel.displayName} src={t.channel.avatarUrl} className={`${first ? "w-20 h-20 text-2xl" : "w-16 h-16 text-xl"} rounded-2xl`} />
                          <div className="mt-3 flex items-center justify-center gap-1.5 max-w-full">
                            <span className="truncate font-bold text-white text-base">{t.channel.displayName}</span>
                            <span className={PLAT[p].text}><Brand p={p} className="w-3.5 h-3.5" /></span>
                            {alts.map((a) => <span key={a} className={PLAT[a].text}><Brand p={a} className="w-3.5 h-3.5" /></span>)}
                          </div>
                          <div className={`mt-2 font-extrabold tabular-nums text-white ${first ? "text-4xl" : "text-3xl"}`}>{t.score.toFixed(1)}<span className="ml-1 text-xs font-semibold text-slate-500">tšk.</span></div>
                          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden"><div className={`h-full rounded-full ${tone[i].bar}`} style={{ width: `${Math.min(100, (t.score / top) * 100)}%` }} /></div>
                          <div className="mt-3 flex w-full items-center justify-center gap-4 text-[11px] text-slate-400">
                            <span><b className="text-slate-200 tabular-nums">{t.avgViewers ? fmt(t.avgViewers) : "–"}</b> vid. žiūr.</span>
                            <span className={t.growthPct === null ? "text-slate-500" : t.growthPct >= 0 ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>{t.growthPct === null ? "–" : `${t.growthPct >= 0 ? "+" : ""}${t.growthPct.toFixed(1)}%`} <span className="text-slate-500 font-normal">7 d.</span></span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3.5 border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <div className="col-span-1">Vieta</div><div className="col-span-3">Kūrėjas</div><div className="col-span-2 text-right">{boardTab === "rising" ? "Buvo (vid.)" : "Valandos (30 d.)"}</div><div className="col-span-2 text-right">Vid. Žiūrovai</div><div className="col-span-2 text-right">Augimas (7 d.)</div><div className="col-span-2 text-right">{boardTab === "rising" ? "Valandos (7 d.)" : "Taškai"}</div>
              </div>
              <div className="divide-y divide-slate-800/80">
                {!board.data ? <div className="p-8 text-center text-xs text-slate-500">{board.err ? "Nepavyko gauti reitingo" : "Kraunama..."}</div>
                  : board.data.items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">{boardTab === "rising" ? "Kylančių sąrašas atsiras, kai susikaups bent 8 dienų istorija." : boardTab === "new" ? "Šiuo metu naujokų sąraše nieko nėra. Nauji kūrėjai čia pasirodys po pirmų transliacijų." : "Reitingas dar neskaičiuotas"}</div>
                  : board.data.items.map((t, idx) => {
                    if (podiumOn && idx < 3) return null;
                    const lv = liveBy.get(identity(t.channel.login || t.channel.displayName));
                    const p = t.channel.platform;
                    const alts = (t.altPlatforms ? t.altPlatforms.split(",") : []).filter((x): x is Platform => x in PLAT);
                    const row = "flex flex-col items-center text-center text-xs sm:block sm:text-right";
                    const pos = ((board.data?.page ?? 1) - 1) * (board.data?.pageSize ?? 10) + idx + 1;
                    const medal = [
                      "bg-amber-400/15 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.25)]",
                      "bg-slate-300/10 text-slate-200 border border-slate-300/40",
                      "bg-orange-500/10 text-orange-300 border border-orange-400/40",
                    ][pos - 1];
                    const accent = ["bg-amber-400", "bg-slate-300", "bg-orange-400"][pos - 1];
                    const rk = medal ?? "text-slate-500 font-semibold";
                    return (
                      <div key={t.id} className="relative grid grid-cols-6 sm:grid-cols-12 gap-x-2 gap-y-3 sm:gap-4 px-4 sm:px-6 py-4 items-center hover:bg-slate-800/40 transition-colors">
                        {accent && <span aria-hidden="true" className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full ${accent}`} />}
                        <div className="col-span-1"><span className={`w-6 h-6 rounded-md inline-flex items-center justify-center text-xs font-bold ${rk}`}>{pos}</span>{boardTab === "all" && <Move rank={t.rank} prev={t.prevRank} isNew={t.isNew} />}</div>
                        <div className="col-span-5 sm:col-span-3 flex items-center gap-3 min-w-0">
                          <Avatar name={t.channel.displayName} src={t.channel.avatarUrl} className="w-10 h-10 rounded-lg text-sm" />
                          <div><div className="flex items-center gap-2"><span className="font-semibold text-white text-sm">{t.channel.displayName}</span>{lv && <a href={lv.href} target="_blank" rel="noopener noreferrer" title={`Transliuoja dabar · ${fmt(lv.viewers)} žiūr.`} className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/40 px-1.5 py-px text-[9px] font-bold text-red-300"><span className="h-1.5 w-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />GYVAI</a>}<span className={PLAT[p].text}><Brand p={p} className="w-3.5 h-3.5" /></span>{alts.map((a) => <span key={a} className={PLAT[a].text}><Brand p={a} className="w-3.5 h-3.5" /></span>)}</div><span className="text-xs text-slate-500">{[p, ...alts].map((x) => PLAT[x].label).join(" + ")}</span></div>
                        </div>
                        <div className={`max-sm:hidden col-span-2 ${row} text-slate-300`}>{boardTab === "rising" ? (<><span className="sm:hidden text-[10px] uppercase tracking-wide text-slate-500 mb-0.5">Buvo (vid.)</span><b className="font-semibold">{t.prevAvgViewers ? fmt(t.prevAvgViewers) : "–"}</b></>) : (<><span className="sm:hidden text-[10px] uppercase tracking-wide text-slate-500 mb-0.5">Valandos</span><b className="font-semibold">{t.hours ? t.hours.toFixed(1) : "–"}</b></>)}</div>
                        <div className={`col-span-2 ${row} text-slate-300`}><span className="sm:hidden text-[10px] uppercase tracking-wide text-slate-500 mb-0.5">Vid. žiūrovai</span><b className="font-semibold">{t.avgViewers ? fmt(t.avgViewers) : "–"}</b></div>
                        <div className={`col-span-2 ${row} font-semibold ${t.growthPct === null ? "text-slate-500" : t.growthPct >= 0 ? "text-emerald-400" : "text-red-400"}`}><span className="sm:hidden text-[10px] uppercase tracking-wide text-slate-500 mb-0.5">Augimas</span><span>{t.growthPct === null ? "–" : `${t.growthPct >= 0 ? "+" : ""}${t.growthPct.toFixed(1)}%`}</span></div>
                        <div className={`col-span-2 ${row} text-indigo-300 font-semibold`}>
                          <span className="sm:hidden text-[10px] uppercase tracking-wide text-slate-500 mb-0.5">{boardTab === "rising" ? "Valandos" : "Taškai"}</span>
                          {boardTab === "rising" ? (
                            <span>{t.hours.toFixed(1)}</span>
                          ) : (
                            <span className="block" title={`Auditorija ${t.partAudience.toFixed(1)} · Nuoseklumas ${t.partConsistency.toFixed(1)}`}>
                              <span className="block">{t.score.toFixed(1)}</span>
                              <span className="flex mt-1 h-1 w-16 sm:ml-auto rounded-full overflow-hidden bg-slate-800">
                                <span className="bg-indigo-400" style={{ width: `${(t.partAudience / Math.max(t.score, 0.1)) * 100}%` }} />
                                <span className="bg-emerald-400" style={{ width: `${(t.partConsistency / Math.max(t.score, 0.1)) * 100}%` }} />
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <details className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-xs text-slate-400">
              <summary className="cursor-pointer select-none font-semibold text-slate-300">Kaip skaičiuojamas reitingas?</summary>
              <ul className="mt-3 space-y-1.5 leading-relaxed">
                <li><b className="text-indigo-300">Auditorija (40 %)</b> – vidutinis žiūrovų skaičius transliacijos metu (tikras vidurkis pagal laiką).</li>
                <li><b className="text-indigo-300">Apimtis (25 %)</b> – žiūrovai × transliacijos valandos, t. y. kiek iš viso laiko žmonės praleido žiūrėdami.</li>
                <li><b className="text-emerald-300">Nuoseklumas (30 %)</b> – kaip reguliariai ir kiek laiko transliuojama. Naujokai vertinami pagal laiką nuo savo pirmos transliacijos, todėl jiems nereikia &bdquo;pasivyti&ldquo; viso mėnesio.</li>
                <li><b className="text-slate-300">Pikas (5 %)</b> – didžiausias žiūrovų skaičius, bet ne daugiau nei 3 × vidurkio.</li>
                <li>Tas pats kūrėjas keliose platformose sujungiamas į vieną vietą. Staigūs vienos dienos šuoliai (pvz. raidai) apriboti, kad neapverstų reitingo.</li>
                <li><b className="text-amber-300">Ženkliukai</b> – apdovanojimai šalia vardo gyvose transliacijose: mėnesio TOP, žiūrovų etapai, transliacijų serijos ir kiti. Užveskite pelę, kad pamatytumėte, už ką jie skirti.</li>
                <li>Į „Naujokų“ skiltį patenka kūrėjai, prisijungę per pastarąsias 3 savaites, ir ten jiems reikia mažiau transliacijų, kad pasirodytų.</li>
              </ul>
            </details>

            {board.data && board.data.totalPages > 1 && (
              <Pager
                page={board.data.page}
                total={board.data.totalPages}
                count={board.data.total}
                size={board.data.pageSize}
                onChange={(n) => {
                  setBoardPage(n);
                  document.getElementById("reitingas")?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            )}
          </div>
        </section>
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div className="h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent" /></div>
      <section id="discord" className="px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-7xl mx-auto relative overflow-hidden rounded-2xl border border-[#5865F2]/40 bg-gradient-to-br from-[#5865F2]/20 via-slate-900/70 to-slate-900/70 p-6 sm:p-8 lg:p-10">
            {/* fono efektai: švelnus švytėjimas, lėtas šviesos praslinkimas, didelė blyški ikona */}
            <div aria-hidden="true" className="dc-glow absolute -top-24 -left-20 w-80 h-80 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(88,101,242,0.4),transparent_65%)]" />
            <div aria-hidden="true" className="dc-shine absolute inset-y-0 left-0 w-1/4 pointer-events-none bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
            <DiscordIcon className="absolute -right-8 -bottom-10 w-60 h-60 text-white/[0.04] rotate-12 pointer-events-none" />

            <div className="relative grid grid-cols-1 md:grid-cols-[auto_1fr_auto] items-center gap-6 md:gap-8">
              <div className="dc-float w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#5865F2] flex items-center justify-center shadow-xl shadow-[#5865F2]/40 ring-1 ring-white/20">
                <DiscordIcon className="w-9 h-9 sm:w-11 sm:h-11 text-white" />
              </div>

              <div className="min-w-0">
                <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">Prisijunkite prie mūsų Discord bendruomenės</h3>
                <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">Naujienos, pagalba pridedant kanalą ir bendravimas su kitais Lietuvos kūrėjais bei žiūrovais.</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {["Naujienos", "Pagalba kūrėjams", "Pasiūlymai", "Bendravimas"].map((t) => (
                    <li key={t} className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-slate-300">{t}</li>
                  ))}
                </ul>
              </div>

              <div className="relative inline-flex md:justify-self-end">
                <span aria-hidden="true" className="dc-ping absolute inset-0 rounded-xl bg-[#5865F2]" />
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="relative inline-flex items-center justify-center gap-2 w-full md:w-auto px-7 py-3.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] text-white text-sm sm:text-base font-bold shadow-lg shadow-[#5865F2]/30 transition-all hover:-translate-y-0.5">
                  <DiscordIcon className="w-5 h-5" />Prisijungti prie Discord<ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {seo}
      <footer className="relative z-10 bg-slate-950 py-12">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-2"><span className="font-bold text-slate-300 text-sm">Streameriai.Lt</span><span className="text-slate-600">|</span><span>© 2026 Streameriai.Lt</span></div>
          <div className="flex flex-wrap justify-center gap-6"><a href="/privatumas" className="hover:text-slate-300">Privatumo politika</a><a href="/kontaktai" className="hover:text-slate-300">Kontaktai</a><a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="hover:text-slate-300">Discord</a></div>
        </div>
      </footer>

      {/* MODALS */}
      {modal && (
        <div onClick={() => setModal(null)} className="fixed inset-0 z-50 bg-slate-950/85 sm:bg-slate-950/80 sm:backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 relative shadow-2xl">
            <button onClick={() => setModal(null)} aria-label="Uždaryti" className="absolute top-3 right-3 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            {modal === "login" && (
              <>
                <div className="text-center mb-6"><h3 className="text-base font-bold text-white">Prisijungti prie Paskyros</h3><p className="text-xs text-slate-400 mt-1">Prisijunkite su savo kanalo paskyra – kanalas bus užregistruotas automatiškai</p></div>
                <div className="space-y-2.5">
                  {(["TWITCH", "KICK", "YOUTUBE"] as Platform[]).map((p) => {
                    const cls = `w-full py-2.5 px-4 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 transition-all ${p === "KICK" ? "bg-[#53FC18] text-black" : p === "TWITCH" ? "bg-[#9146FF] text-white hover:bg-[#7c2bf1]" : "bg-[#FF0000] text-white"}`;
                    return (
                      <a key={p} href={`/api/auth/${p === "YOUTUBE" ? "google" : p.toLowerCase()}`} className={cls}><Brand p={p} />Prisijungti su {PLAT[p].label}</a>
                    );
                  })}
                </div>
              </>
            )}
            {modal === "connect" && (
              <>
                <div className="mb-6"><h3 className="text-base font-bold text-white">Prijungti Kanalą</h3><p className="text-xs text-slate-400 mt-1">Kanalas pridedamas iš karto. Jei {EXPIRE_DAYS} dienų nestreaminsite, jis bus pašalintas ir teks jį pridėti iš naujo.</p></div>
                <form onSubmit={submit} className="space-y-4">
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Kanalo pavadinimas (nebūtina)</label><input name="name" placeholder="pvz. Gameris_LT" className={field} /></div>
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Pagrindinė platforma</label><select name="platform" className={field}><option value="TWITCH">Twitch.tv</option><option value="KICK">Kick.com</option><option value="YOUTUBE">YouTube</option></select></div>
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Kanalo nuoroda</label><input name="url" type="url" required placeholder="https://twitch.tv/kanalas" className={field} /></div>
                  {formErr && <p className="text-xs text-red-400">{formErr}</p>}
                  <button disabled={busy} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold text-xs rounded-lg shadow-md transition-all">{busy ? "Pridedama..." : "Pridėti Kanalą"}</button>
                </form>
              </>
            )}
            {modal === "done" && (
              <div className="text-center py-4"><div className="mx-auto w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4"><BadgeCheck className="w-5 h-5" /></div><h3 className="text-base font-bold text-white">{already ? "Šis kanalas jau yra svetainėje" : "Kanalas pridėtas"}</h3><p className="text-xs text-slate-400 mt-1">{already ? "Jis rodomas kataloge, kai transliuoja. Kad gautumėte patvirtinimo varnelę, prisijunkite su savo paskyra (Prisijungti viršuje)." : <>Jis atsiras kataloge, kai pradėsite transliuoti. Jei {EXPIRE_DAYS} dienų nestreaminsite, kanalas bus pašalintas ir teks jį pridėti iš naujo.</>}</p></div>
            )}
          </div>
        </div>
      )}

      {clip && (
        <div onClick={() => setClip(null)} className="fixed inset-0 z-50 bg-slate-950/95 sm:bg-slate-950/90 sm:backdrop-blur-md flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden relative shadow-2xl">
            <button onClick={() => setClip(null)} aria-label="Uždaryti" className="absolute top-3 right-3 z-10 text-slate-300 hover:text-white"><X className="w-4 h-4" /></button>
            <div className="relative aspect-video bg-black">
              {clip.embedUrl ? (
                <iframe src={`${clip.embedUrl}&parent=${window.location.hostname}`} allowFullScreen title={clip.title} className="absolute inset-0 w-full h-full" />
              ) : (
                <>
                  <Thumb src={clip.thumbnailUrl} seed={clip.channel.displayName + "clip"} className="absolute inset-0" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-indigo-400"><Play className="w-12 h-12" fill="currentColor" /></div>
                </>
              )}
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div><h3 className="font-semibold text-white text-sm">{clip.title}</h3><p className="text-xs text-slate-400 mt-0.5">Kūrėjas: <strong className="text-indigo-400">@{clip.channel.displayName}</strong>{clip.gameName ? <> · {clip.gameName}</> : null} · {agoLt(clip.createdAt)}</p></div>
              <span className="clip-views shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-200 pl-2 pr-2.5 py-1 text-xs font-semibold tabular-nums"><Eye className="clip-eye w-3.5 h-3.5 text-indigo-300" />{fmt(clip.views)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="text-center py-16 bg-slate-900/40 rounded-xl border border-slate-800">
      <div className="flex justify-center text-slate-600 mb-3"><Radio className="w-10 h-10" /></div>
      <p className="text-slate-300 font-medium text-sm">{title}</p>
      <p className="text-slate-500 text-xs mt-1">{text}</p>
    </div>
  );
}

function Pager({ page, total, count, size, onChange }: { page: number; total: number; count: number; size: number; onChange: (n: number) => void }) {
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, count);
  const nav = "px-3 py-1.5 rounded-md text-xs font-semibold border border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors";
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
      <p className="text-xs text-slate-500">Rodoma {from}–{to} iš {count}</p>
      <div className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} className={nav}>‹<span className="hidden sm:inline"> Atgal</span></button>
        {nums.map((n, i) =>
          n === "…" ? (
            <span key={`e${i}`} className="px-2 text-xs text-slate-600">…</span>
          ) : (
            <button
              key={n}
              onClick={() => onChange(n)}
              aria-current={n === page ? "page" : undefined}
              className={`min-w-8 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors ${n === page ? "bg-indigo-600 border-indigo-500 text-white" : "border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-700"}`}
            >
              {n}
            </button>
          )
        )}
        <button disabled={page >= total} onClick={() => onChange(page + 1)} className={nav}><span className="hidden sm:inline">Toliau </span>›</button>
      </div>
    </div>
  );
}

function Move({ rank, prev, isNew }: { rank: number; prev: number | null; isNew: boolean }) {
  const base = "mt-1 flex items-center gap-0.5 text-[10px] font-semibold leading-none tabular-nums";
  if (isNew) {
    return (
      <span title="Naujas reitinge" className={`${base} text-amber-300`}>
        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" /><span className="max-sm:hidden">NAUJAS</span>
      </span>
    );
  }
  if (prev === null) return null;
  const d = prev - rank;
  if (d === 0) return <span title="Vieta nepasikeitė" className={`${base} text-slate-600`}>–</span>;
  const up = d > 0;
  return (
    <span title={`${up ? "Pakilo" : "Nukrito"} ${Math.abs(d)} vietomis per savaitę`} className={`${base} ${up ? "text-emerald-400" : "text-red-400"}`}>
      {up ? <ArrowUp className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" /> : <ArrowDown className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}{Math.abs(d)}
    </span>
  );
}

const DISCORD_URL = "https://discord.gg/As6BVEsfv";

function DiscordIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </svg>
  );
}

// Tas pats kūrėjas skirtingose platformose atpažįstamas pagal vienodą vartotojo vardą (be skyrybos ir didžiųjų raidžių)
function identity(login: string): string {
  return login.toLowerCase().replace(/[^a-z0-9ąčęėįšųūž]/g, "");
}
