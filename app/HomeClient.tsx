"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  Radio, Trophy, Film, Search, Play, Eye, X,
  Activity, UserCheck, ArrowUpRight, TrendingUp, BadgeCheck, Sparkles, ArrowUp, ArrowDown,
} from "lucide-react";
import { EXPIRE_DAYS } from "@/lib/config";
import { vipKey, VIP_BADGE_CODES, type VipSponsor } from "@/lib/vip";
import VipChip from "@/components/VipChip";
import HeroBanner from "./HeroBanner";
import BadgeRow from "@/components/BadgeSticker";
import AccountMenu, { type MeData } from "@/components/AccountMenu";
import type { BadgeInfo } from "@/lib/badges";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Reveal } from "@/components/ui/reveal";
import { TiltA, TiltDiv } from "@/components/ui/tilt";
import { CardFlash, RollingNumber } from "@/components/LiveFx";

type Platform = "TWITCH" | "KICK" | "YOUTUBE";
type Channel = {
  id?: string; login: string; mergeKey?: string | null; platformVerified: boolean; displayName: string; avatarUrl: string | null; url: string; platform: Platform;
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
const LIVE_PAGE = 15; // kiek transliacijų viename puslapyje
const CLIP_PAGE = 8; // kiek klipų viename puslapyje

const BRAND: Record<Platform, string> = {
  TWITCH: "M11.571 4.714h1.715v5.143H11.571zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z",
  KICK: "M1.333 0h21.334V24H1.333V0zm14.28 6.012h-3.21v3.818L8.683 6.012H5.068v11.976h3.615v-3.818l3.72 3.818h3.21l-4.733-4.858 4.733-7.136z",
  YOUTUBE: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};
const ALL = "__all"; // Radix Select neleidžia tuščios reikšmės
const PLAT: Record<Platform, { label: string; text: string; active: string; pill: string }> = {
  TWITCH: { label: "Twitch", text: "text-purple-400", active: "bg-[#9146FF] text-white", pill: "bg-[#9146FF]" },
  KICK: { label: "Kick", text: "text-emerald-400", active: "bg-[#53FC18] text-black", pill: "bg-[#53FC18]" },
  YOUTUBE: { label: "YouTube", text: "text-red-400", active: "bg-[#FF0000] text-white", pill: "bg-[#FF0000]" },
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
  const vipKinds = useMemo(() => { const m = new Map<string, string>(); for (const s of vip.data?.sponsors ?? []) { const k = vipKey(s.platform, s.login); if (!m.has(k) || s.kind === "PAID") m.set(k, s.kind ?? "PAID"); } return m; }, [vip.data]);
  const me = useApi<Omit<MeData, "user"> & { user: MeData["user"] | null }>("/api/auth/me", 300_000);

  const [plat, setPlat] = useState<"all" | Platform>("all");
  const [game, setGame] = useState(""); // pasirinkta kategorija (žaidimas); tuščia = visos
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<null | "login" | "connect" | "done">(null);
  const [clip, setClip] = useState<Clip | null>(null);
  // nuoroda /?prisijungti=1 iš paskyros meniu atidaro kanalo prijungimo langą
  useEffect(() => { if (new URLSearchParams(window.location.search).has("prisijungti")) setModal("login"); }, []);
  const [clipReady, setClipReady] = useState(false); // iframe įkeliamas tik pasibaigus išsiplėtimo animacijai
  useEffect(() => {
    setClipReady(false);
    if (!clip) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setClip(null); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [clip]);
  const [cPeriod, setCPeriod] = useState<1 | 3 | 7>(7);
  const [cGame, setCGame] = useState("");
  const [cQ, setCQ] = useState("");
  const [cSort, setCSort] = useState<"views" | "new">("views");
  const [busy, setBusy] = useState(false);
  const [already, setAlready] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [livePage, setLivePage] = useState(1);
  const [navHover, setNavHover] = useState<string | null>(null);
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


  const streams = live.data?.streams ?? [];
  const podiumOn = !!board.data && boardTab !== "rising" && (board.data.page ?? 1) === 1 && board.data.items.length >= 3;
  const liveBy = useMemo(() => {
    const m = new Map<string, { href: string; viewers: number }>();
    for (const x of streams) {
      const k = identity(x.channel.mergeKey || x.channel.login || x.channel.displayName);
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
  // Žaidimų viršeliai kategorijų sąrašui (kešuojami serveryje savaitei, klausiama kas valandą)
  const artNames = useMemo(() => gameCounts.slice(0, 24).map((g) => g.name).filter((n) => n !== "Kita").sort().join("|"), [gameCounts]);
  const artApi = useApi<{ art: Record<string, string | null> }>(`/api/game-art?names=${encodeURIComponent(artNames)}`, 3_600_000);
  const art = artApi.data?.art ?? {};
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
      const k = identity(x.channel.mergeKey || x.channel.login || x.channel.displayName);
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
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen text-slate-100">
      {/* Labai silpni fono švytėjimai, kad puslapis už banerio neatrodytų tuščias (telefonuose išjungta) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none z-0 max-sm:hidden">
        <div className="absolute top-[14%] -left-48 h-[520px] w-[520px] rounded-full bg-indigo-600/[0.08] blur-[140px]" />
        <div className="absolute top-[34%] -right-48 h-[560px] w-[560px] rounded-full bg-violet-600/[0.08] blur-[150px]" />
        <div className="absolute top-[54%] -left-40 h-[540px] w-[540px] rounded-full bg-sky-500/[0.065] blur-[150px]" />
        <div className="absolute top-[72%] -right-44 h-[560px] w-[560px] rounded-full bg-indigo-600/[0.08] blur-[150px]" />
        <div className="absolute bottom-[3%] left-1/4 h-[460px] w-[620px] rounded-full bg-violet-600/[0.07] blur-[150px]" />
      </div>

      {/* HEADER */}
      <header className="glass-header sticky top-0 z-40">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <a href="#" className="flex items-center gap-2.5 group">
              <img src="/logo.png" alt="Streameriai.Lt" width={40} height={40} className="w-10 h-10 object-contain drop-shadow-[0_0_10px_rgba(124,58,237,0.6)] group-hover:scale-105 transition-transform" />
              <span className="text-base sm:text-lg font-bold tracking-tight text-white">Streameriai<span className="text-indigo-400">.Lt</span></span>
              <span title="Svetainė dar tobulinama" className="-ml-1 self-start mt-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.25)]">Beta</span>
            </a>
            
          </div>
          <nav className="hidden lg:flex items-center gap-1 lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            {NAV.map(([href, label, Icon, c]) => (
              <a key={href} href={href} onMouseEnter={() => setNavHover(href)} onMouseLeave={() => setNavHover(null)} className="relative px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                {navHover === href && <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-lg bg-white/[0.07] border border-white/10" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative flex items-center gap-2"><Icon className={`w-3.5 h-3.5 ${c}`} />{label}</span>
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {me.data?.user ? (
              <AccountMenu me={me.data as MeData} />
            ) : (
              <Button onClick={() => setModal("login")}>
                <UserCheck className="w-3.5 h-3.5" />Prisijungti
              </Button>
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
          liveCount={live.data ? new Set(streams.map((x) => identity(x.channel.mergeKey || x.channel.login))).size : null}
          viewers={live.data ? live.data.totals.viewers : null}
          counts={{ TWITCH: counts[0].n, KICK: counts[1].n, YOUTUBE: counts[2].n }}
          streams={streams.map((x) => ({ login: x.channel.login, platform: x.channel.platform, title: x.title, game: x.game, viewers: x.viewers, thumbnailUrl: x.thumbnailUrl }))}
          avatars={(() => {
            const seen = new Set<string>();
            const out: { key: string; url: string; name: string; platform: Platform; href: string; viewers: number }[] = [];
            for (const x of streams) {
              const k = identity(x.channel.mergeKey || x.channel.login);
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
            <Reveal>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" /><h2 className="text-2xl font-bold text-white tracking-tight">Tiesioginės Transliacijos</h2></div>
              <p className="text-xs text-slate-400 mt-1">Transliacijos vykstančios šiuo metu iš įvairių platformų</p>
            </Reveal>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="w-3.5 h-3.5 absolute z-10 pointer-events-none left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti pagal vardą ar žaidimą..." className="glass-input h-9 pl-9 pr-4 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none transition-colors w-full sm:w-60" />
              </div>
              <Select value={game || ALL} onValueChange={(v) => setGame(v === ALL ? "" : v)}>
                <SelectTrigger aria-label="Kategorija" className="w-full sm:w-auto sm:min-w-[9rem] sm:max-w-[16rem]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}><span className="inline-flex items-center gap-2"><MiniArt name="" src={null} />Visos kategorijos</span></SelectItem>
                  {game && !gameCounts.some((g) => g.name === game) && <SelectItem value={game}><span className="inline-flex items-center gap-2"><MiniArt name={game} src={art[game]} />{game}</span></SelectItem>}
                  {gameCounts.map((g) => (
                    <SelectItem key={g.name} value={g.name}>
                      <span className="inline-flex min-w-0 items-center gap-2"><MiniArt name={g.name} src={art[g.name]} /><span className="truncate">{g.name}</span><span className="shrink-0 text-slate-500">({g.viewers.toLocaleString("lt-LT")} žiūr.)</span></span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Tabs value={plat} group="live-plat" className="w-full sm:w-auto" onValueChange={(v) => setPlat(v as typeof plat)}>
                <TabsList aria-label="Platforma" className="w-full sm:w-auto">
                  {(["all", "TWITCH", "KICK", "YOUTUBE"] as const).map((k) => (
                    <TabsTrigger key={k} value={k} activeClassName={k === "all" ? "bg-indigo-600" : PLAT[k].pill} className={`max-sm:flex-1 ${plat === k && k === "KICK" ? "!text-black" : ""}`}>
                      {k !== "all" && <Brand p={k} className="w-3.5 h-3.5" />}{k === "all" ? "Visi" : PLAT[k].label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          </div>

          {live.err && !live.data ? (
            <Empty title="Atnaujiname duomenis 🛠️" text={backText()} />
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
              <div className="gs-live"><motion.div layout className="grid">
                <AnimatePresence mode="popLayout">
                {pagedGroups.map((g, i) => {
                  const s = g.primary;
                  const big: boolean = false;
                  const isVip = g.all.some((x) => vipKeys.has(vipKey(x.channel.platform, x.channel.login)));
                  const vkinds = g.all.map((x) => vipKinds.get(vipKey(x.channel.platform, x.channel.login))).filter(Boolean) as string[];
                  const vkind = vkinds.includes("PAID") ? "PAID" : vkinds[0] ?? "PAID";
                  const spot = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };
                  const pic = <div className="pic"><Thumb src={s.thumbnailUrl} seed={s.channel.displayName + s.game} className="relative" /></div>;
                  const cardBadges = isVip ? (s.badges ?? []).filter((b) => !VIP_BADGE_CODES.includes(b.code)) : (s.badges ?? []);
                  const bdg = cardBadges.length ? <div className="gs-badges"><BadgeRow items={cardBadges} w={big ? 54 : 42} max={big ? 3 : 2} /></div> : null;
                  return (
                    <TiltA tilt={3}
                      key={g.key} href={s.channel.url} target="_blank" rel="noopener noreferrer" onPointerMove={spot}
                      layout
                      initial={{ opacity: 0, y: 70, scale: 0.85, filter: "blur(10px)" }}
                      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { type: "spring", stiffness: 140, damping: 18, delay: (i % 5) * 0.07 + Math.floor(i / 5) * 0.05 } }}
                      viewport={{ once: true, margin: "-40px" }}
                      exit={{ opacity: 0, scale: 0.85, filter: "blur(6px)", transition: { duration: 0.2 } }}
                      whileHover={{ y: -4, scale: 1.015, zIndex: 5 }}
                      transition={{ type: "spring", stiffness: 300, damping: 24 }}
                      className={`card glass${big ? " card-big" : ""}${isVip ? ` vip-card vk-${vkind}` : " glow-border"}`}
                    >
                      {big ? pic : <div className="shot">{pic}{bdg}</div>}
                      <span className="chip chip-p">
                        {g.all.map((x) => <span key={x.id} className={PLAT[x.channel.platform].text}><Brand p={x.channel.platform} className="w-3.5 h-3.5" /></span>)}
                        {g.all.length === 1 && <span className="lbl">{PLAT[s.channel.platform].label}</span>}
                      </span>
                      <span className="chip chip-v" title={g.all.length > 1 ? "Bendras žiūrovų skaičius visose platformose" : undefined}><i className="dot" /><RollingNumber value={g.viewers} format={short} /></span>
                      <CardFlash value={g.viewers} />
                      <div className="info">
                        <span className="avatar" style={{ width: big ? 44 : 32, height: big ? 44 : 32 }}><Avatar name={s.channel.displayName} src={s.channel.avatarUrl} className="w-full h-full rounded-full text-[11px]" /></span>
                        <div className="grow">
                          {big && bdg}
                          <div className="who"><b>{s.channel.displayName}</b>{isVip && <VipChip kind={vkind} />}</div>
                          <div className="what">{s.title}</div>
                          <div className="game">{s.game}</div>
                        </div>
                      </div>
                    </TiltA>
                  );
                })}
                </AnimatePresence>
              </motion.div></div>
              {liveTotalPages > 1 && (
                <Pager page={lp} total={liveTotalPages} count={groups.length} size={LIVE_PAGE} onChange={(n) => { setLivePage(n); document.getElementById("transliacijos")?.scrollIntoView({ behavior: "smooth" }); }} />
              )}
            </>
          )}
        </section>

        {/* CLIPS */}
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><motion.div initial={{ scaleX: 0, opacity: 0 }} whileInView={{ scaleX: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} className="h-px bg-gradient-to-r from-transparent via-fuchsia-400/60 to-transparent shadow-[0_0_12px_rgba(232,121,249,0.6)]" /></div>
        <section id="klipai" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="mb-8">
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2"><Film className="w-5 h-5 text-indigo-400" />Populiariausi Savaitės Klipai</h2>
            <p className="text-xs text-slate-400 mt-1">Įsimintiniausi momentai iš Lietuvos streamų. Kol kas rodomi Twitch klipai, Kick klipai bus pridėti vėliau.</p>
          </Reveal>
          {clipsApi.data && clipsApi.data.clips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <Tabs value={String(cPeriod)} group="clip-period" onValueChange={(v) => setCPeriod(Number(v) as 1 | 3 | 7)}>
                <TabsList aria-label="Laikotarpis">
                  {([[1, "24 val."], [3, "3 d."], [7, "7 d."]] as const).map(([d, l]) => (
                    <TabsTrigger key={d} value={String(d)}>{l}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <Select value={cGame || ALL} onValueChange={(v) => setCGame(v === ALL ? "" : v)}>
                <SelectTrigger aria-label="Žaidimas" className="min-w-[8rem] max-w-[13rem]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Visi žaidimai</SelectItem>
                  {clipGamesScoped.map(([g, n]) => <SelectItem key={g} value={g}>{g} ({n})</SelectItem>)}
                  {cGame && !clipGamesScoped.some(([g]) => g === cGame) && <SelectItem value={cGame}>{cGame} (0)</SelectItem>}
                </SelectContent>
              </Select>
              <div className="relative flex-1 min-w-40 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute z-10 pointer-events-none left-3 top-1/2 -translate-y-1/2" />
                <input value={cQ} onChange={(e) => setCQ(e.target.value)} placeholder="Streameris ar pavadinimas" aria-label="Paieška klipuose" className="glass-input h-9 w-full rounded-lg pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:outline-none" />
              </div>
              <Select value={cSort} onValueChange={(v) => setCSort(v as "views" | "new")}>
                <SelectTrigger aria-label="Rikiavimas" className="min-w-[8.5rem]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="views">Populiariausi</SelectItem>
                  <SelectItem value="new">Naujausi</SelectItem>
                </SelectContent>
              </Select>
              {clipsFiltered && <button onClick={() => { setCPeriod(7); setCGame(""); setCQ(""); setCSort("views"); }} className="text-xs text-slate-400 hover:text-white underline underline-offset-2">Išvalyti</button>}
              <span className="ml-auto text-[11px] text-slate-500">{!clipsFiltered && clipsInScope.length > clipsAll.length ? `${clipsAll.length} iš ${clipsInScope.length} klipų (iki 2 iš kanalo)` : `${clipsAll.length} klipų`}</span>
            </div>
          )}
          {!clipsApi.data ? <div className="text-xs text-slate-500">{clipsApi.err ? "Klipai atnaujinami – " + backText() : "Kraunama..."}</div>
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
                <motion.div layout className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  <AnimatePresence mode="popLayout">
                  {clipsAll.slice((cp - 1) * CLIP_PAGE, cp * CLIP_PAGE).map((c, i) => (
                    <TiltDiv
                      key={c.id} onClick={() => setClip(c)}
                      layout
                      initial={{ opacity: 0, y: 60, rotate: i % 2 ? 3 : -3, scale: 0.88 }}
                      whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1, transition: { type: "spring", stiffness: 150, damping: 17, delay: (i % 4) * 0.08 } }}
                      viewport={{ once: true, margin: "-40px" }}
                      exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.18 } }}
                      whileHover={{ y: -4, scale: 1.015, zIndex: 5 }}
                      transition={{ type: "spring", stiffness: 300, damping: 24 }}
                      className="group glass-card spot-card glow-border rounded-xl overflow-hidden cursor-pointer"
                    >
                      <div className="relative aspect-video">
                        {clip?.id === c.id ? <div className="absolute inset-0 bg-black/40" /> : (
                          <motion.div layoutId={`clip-${c.id}`} className="absolute inset-0 overflow-hidden" style={{ borderRadius: 0 }}>
                            <Thumb src={c.thumbnailUrl} seed={c.channel.displayName + "clip"} className="absolute inset-0" />
                          </motion.div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center"><span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 backdrop-blur-md text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-indigo-500/80 transition-all"><Play className="w-4 h-4 ml-0.5" fill="currentColor" /></span></div>
                        <span className="absolute bottom-1.5 right-1.5 bg-slate-950/90 text-slate-200 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-slate-800">{dur(c.durationSec)}</span>
                      </div>
                      <div className="p-2.5">
                        <h3 className="font-semibold text-white text-[11px] line-clamp-1 group-hover:text-indigo-400 transition-colors">{c.title}</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{c.gameName ?? "Kita"} · {agoLt(c.createdAt)}</p>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-2 pt-2 border-t border-white/[0.07]">
                          <span className="font-medium text-slate-300 truncate">@{c.channel.displayName}</span>
                          <span className="clip-views shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-200 pl-1.5 pr-2 py-0.5 font-semibold tabular-nums"><Eye className="clip-eye w-3 h-3 text-indigo-300" />{short(c.views)}</span>
                        </div>
                      </div>
                    </TiltDiv>
                  ))}
                  </AnimatePresence>
                </motion.div>
                {clipPages > 1 && (
                  <Pager page={cp} total={clipPages} count={clipsAll.length} size={CLIP_PAGE} onChange={(n) => { setClipPage(n); document.getElementById("klipai")?.scrollIntoView({ behavior: "smooth" }); }} />
                )}
              </>
            )}
        </section>

        {/* LEADERBOARD */}
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><motion.div initial={{ scaleX: 0, opacity: 0 }} whileInView={{ scaleX: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} className="h-px bg-gradient-to-r from-transparent via-fuchsia-400/60 to-transparent shadow-[0_0_12px_rgba(232,121,249,0.6)]" /></div>
        <section id="reitingas" className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
              <Reveal>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md mb-2"><Trophy className="w-3.5 h-3.5" />Oficialus Reitingas</div>
                <h2 className="text-2xl font-bold text-white tracking-tight">TOP Streameriai Lietuvoje</h2>
                <p className="text-xs text-slate-400 mt-1">{boardTab === "rising" ? "Kanalai, kurių vidutinis žiūrovų skaičius per pastarąsias 7 dienas labiausiai išaugo, palyginti su ankstesnėmis 7 dienomis." : boardTab === "new" ? "Nauji kūrėjai, prisijungę per pastarąsias 3 savaites. Vertinami pagal tas pačias taisykles, bet greičiau patenka į sąrašą." : <>Pastarųjų 30 dienų reitingas pagal žiūrovų skaičių, žiūrėtas valandas ir transliacijų nuoseklumą. <span className="max-sm:hidden">Tas pats kūrėjas keliose platformose skaičiuojamas kaip vienas. Atnaujinamas kas valandą. Tai ilgalaikis reitingas, o ne dabartiniai žiūrovai – šiuo metu transliuojantys pažymėti raudonu „GYVAI“.</span></>}</p>
              </Reveal>
              <div className="text-xs text-slate-500 font-medium">Duomenys sinchronizuojami per oficialias API sąsajas</div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <Tabs value={boardTab} group="board" className="max-sm:w-full" onValueChange={(v) => { setBoardTab(v as typeof boardTab); setBoardPage(1); }}>
              <TabsList aria-label="Reitingo skiltis" className="w-full sm:w-auto">
                {([["all", "Visi"], ["TWITCH", "Twitch"], ["KICK", "Kick"], ["YOUTUBE", "YouTube"], ["rising", "Kylančios"]] as const).map(([k, l]) => (
                  <TabsTrigger key={k} value={k} className="whitespace-nowrap max-sm:flex-1 max-sm:px-2 max-sm:text-[11px] max-sm:gap-1">
                    {k === "TWITCH" || k === "KICK" || k === "YOUTUBE" ? (
                      <span className={`${PLAT[k].text} max-sm:hidden`}><Brand p={k} className="w-3.5 h-3.5" /></span>
                    ) : k === "rising" ? (
                      <span className="rise-icon text-emerald-400 max-sm:hidden"><TrendingUp className="w-3.5 h-3.5" /></span>
                    ) : null}
                    {l}
                  </TabsTrigger>
                ))}
              </TabsList>
              </Tabs>
              {boardTab !== "rising" && (
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-indigo-400" />Auditorija</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-emerald-400" />Nuoseklumas</span>
                </div>
              )}
            </div>
            {(() => {
              const its = board.data?.items ?? [];
              if (!podiumOn) return null;
              const order = [1, 0, 2];
              const tone = [
                { m: "#ffc83d", text: "text-[#ffc83d]" },
                { m: "#c3cdf0", text: "text-[#c3cdf0]" },
                { m: "#ff8c4d", text: "text-[#ff8c4d]" },
              ];
              return (
                <div className="grid grid-cols-3 [grid-template-columns:1fr_1.12fr_1fr] gap-2 sm:gap-3.5 mb-3.5 items-end">
                  {order.map((i) => {
                    const t = its[i];
                    const p = t.channel.platform;
                    const alts = (t.altPlatforms ? t.altPlatforms.split(",") : []).filter((x): x is Platform => x in PLAT);
                    const lv = liveBy.get(identity(t.channel.mergeKey || t.channel.login || t.channel.displayName));
                    const m = tone[i].m;
                    const first = i === 0;
                    return (
                      <TiltDiv key={t.id} tilt={7}
                        initial={{ opacity: 0, y: 120, scale: 0.7 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }}
                        transition={{ type: "spring", stiffness: 110, damping: 13, delay: first ? 0.45 : i === 1 ? 0.15 : 0.3 }}
                        whileHover={{ y: -6, scale: 1.02 }}
                        className={`glass-podium spot-card${first ? " podium-first" : ""} relative min-w-0 overflow-hidden rounded-xl border flex flex-col items-center gap-1.5 text-center px-2 sm:px-4 ${first ? "pt-8 pb-3 sm:pt-6 sm:pb-5 order-2" : `pt-7 pb-3 sm:pt-[18px] sm:pb-3.5 ${i === 1 ? "order-1" : "order-3"}`}`}
                        style={{ borderColor: `color-mix(in srgb, ${m} 38%, transparent)`, backgroundImage: `radial-gradient(90% 75% at 50% 0, color-mix(in srgb, ${m} 26%, transparent), transparent)` }}>
                        {t.channel.id && <a href={`/k/${t.channel.id}`} aria-label={`${t.channel.displayName} kanalas`} className="absolute inset-0 z-[1]" />}
                        <span aria-hidden="true" className="absolute left-2 sm:left-3.5 top-1 sm:top-2 text-3xl sm:text-5xl font-black leading-none tracking-tighter opacity-30" style={{ color: m }}>{i + 1}</span>
                        {lv && (
                          <a href={lv.href} target="_blank" rel="noopener noreferrer" title={`Transliuoja dabar · ${fmt(lv.viewers)} žiūr.`} className="absolute right-1.5 top-1.5 sm:right-3 sm:top-3 z-[2] inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/40 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-500/25">
                            <span className="relative flex h-1.5 w-1.5"><span className="absolute inset-0 rounded-full bg-red-500 motion-safe:animate-ping" /><span className="relative h-1.5 w-1.5 rounded-full bg-red-500" /></span><span className="hidden sm:inline">GYVAI</span>
                          </a>
                        )}
                        <div className="rounded-full" style={{ boxShadow: `0 0 0 3px #0b1020, 0 0 0 5px ${m}, 0 0 30px color-mix(in srgb, ${m} 55%, transparent)` }}>
                          <Avatar name={t.channel.displayName} src={t.channel.avatarUrl} className={`${first ? "w-[54px] h-[54px] sm:w-[68px] sm:h-[68px] text-lg sm:text-xl" : "w-11 h-11 sm:w-[54px] sm:h-[54px] text-base sm:text-lg"} rounded-full`} />
                        </div>
                        <div className="mt-1.5 flex max-w-full items-center justify-center gap-1 sm:gap-1.5">
                          <span className="truncate font-bold text-[12px] sm:text-[15px] text-white tracking-tight">{t.channel.displayName}</span>
                          <span className={PLAT[p].text}><Brand p={p} className="w-3.5 h-3.5" /></span>
                          {alts.map((a) => <span key={a} className={`${PLAT[a].text} hidden sm:inline`}><Brand p={a} className="w-3.5 h-3.5" /></span>)}
                        </div>
                        <div className={`font-extrabold leading-none tracking-tight tabular-nums ${first ? "text-[24px] sm:text-[28px]" : "text-[19px] sm:text-[22px]"}`} style={{ color: m }}>{t.score.toFixed(1)}<span className="ml-1.5 hidden sm:inline text-xs font-medium tracking-normal text-slate-400">taškai</span></div>
                        <div className="hidden sm:flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs text-slate-300">
                          <span><b className="tabular-nums">{t.avgViewers ? fmt(t.avgViewers) : "–"}</b> vid. žiūr.</span>
                          <span className={t.growthPct === null ? "text-slate-500" : t.growthPct >= 0 ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>{t.growthPct === null ? "–" : `${t.growthPct >= 0 ? "+" : ""}${t.growthPct.toFixed(1)}%`} <span className="font-normal text-slate-500">7 d.</span></span>
                        </div>
                        {boardTab === "all" && <Move rank={t.rank} prev={t.prevRank} isNew={t.isNew} />}
                      </TiltDiv>
                    );
                  })}
                </div>
              );
            })()}
            <div className="glass-card rounded-xl p-1 flex flex-col">
              {!board.data ? <div className="p-8 text-center text-xs text-slate-500">{board.err ? "Reitingas atnaujinamas – " + backText() : "Kraunama..."}</div>
                : board.data.items.length === 0 ? <div className="p-8 text-center text-xs text-slate-500">{boardTab === "rising" ? "Kylančių sąrašas atsiras, kai susikaups bent 8 dienų istorija." : boardTab === "new" ? "Šiuo metu naujokų sąraše nieko nėra. Nauji kūrėjai čia pasirodys po pirmų transliacijų." : "Reitingas dar neskaičiuotas"}</div>
                : (() => {
                  const its = board.data.items;
                  const topScore = Math.max(...its.map((x) => x.score), 0.1);
                  const base = ((board.data.page ?? 1) - 1) * (board.data.pageSize ?? 10);
                  const stat = "hidden sm:block text-right";
                  const cap = "block text-[10px] text-slate-500 font-normal leading-tight";
                  return its.map((t, idx) => {
                    if (podiumOn && idx < 3) return null;
                    const lv = liveBy.get(identity(t.channel.mergeKey || t.channel.login || t.channel.displayName));
                    const p = t.channel.platform;
                    const alts = (t.altPlatforms ? t.altPlatforms.split(",") : []).filter((x): x is Platform => x in PLAT);
                    const pos = base + idx + 1;
                    const shown = podiumOn ? idx - 3 : idx;
                    return (
                      <motion.div key={t.id}
                        initial={{ opacity: 0, x: -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-20px" }}
                        transition={{ type: "spring", stiffness: 160, damping: 20, delay: Math.max(0, shown) * 0.06 }}
                        whileHover={{ x: 6 }}
                        className="relative flex items-center gap-3 sm:gap-3.5 px-3 sm:px-3.5 py-2.5 rounded-lg hover:bg-white/[0.06] transition-colors">
                        {t.channel.id && <a href={`/k/${t.channel.id}`} aria-label={`${t.channel.displayName} kanalas`} className="absolute inset-0 z-[1] rounded-lg" />}
                        {shown > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-500/50 to-transparent" />}
                        <div className="w-7 shrink-0 flex flex-col items-center"><span className={`text-sm font-extrabold tabular-nums ${pos <= 3 ? "text-amber-300" : "text-slate-400"}`}>{pos}</span>{boardTab === "all" && <Move rank={t.rank} prev={t.prevRank} isNew={t.isNew} />}</div>
                        <Avatar name={t.channel.displayName} src={t.channel.avatarUrl} className="w-9 h-9 rounded-full text-xs" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="truncate font-semibold text-white text-sm">{t.channel.displayName}</span>
                            <span className={PLAT[p].text}><Brand p={p} className="w-3.5 h-3.5" /></span>
                            {alts.map((a) => <span key={a} className={PLAT[a].text}><Brand p={a} className="w-3.5 h-3.5" /></span>)}
                            {lv && <a href={lv.href} target="_blank" rel="noopener noreferrer" title={`Transliuoja dabar · ${fmt(lv.viewers)} žiūr.`} className="relative z-[2] shrink-0 inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/40 px-1.5 py-px text-[9px] font-bold text-red-300"><span className="h-1.5 w-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />GYVAI</a>}
                          </div>
                          <small className="block truncate text-xs text-slate-500">{[p, ...alts].map((x) => PLAT[x].label).join(" + ")}</small>
                        </div>
                        <div className={`${stat} hidden lg:block w-16 text-slate-300`}><b className="font-semibold tabular-nums">{boardTab === "rising" ? (t.prevAvgViewers ? fmt(t.prevAvgViewers) : "–") : (t.hours ? t.hours.toFixed(1) : "–")}</b><span className={cap}>{boardTab === "rising" ? "buvo" : "valandos"}</span></div>
                        <div className={`${stat} w-16 text-slate-300`}><b className="font-semibold tabular-nums">{t.avgViewers ? fmt(t.avgViewers) : "–"}</b><span className={cap}>vid. žiūr.</span></div>
                        <div className={`${stat} w-14 font-semibold tabular-nums ${t.growthPct === null ? "text-slate-500" : t.growthPct >= 0 ? "text-emerald-400" : "text-red-400"}`}>{t.growthPct === null ? "–" : `${t.growthPct >= 0 ? "+" : ""}${t.growthPct.toFixed(1)}%`}<span className={cap}>7 d.</span></div>
                        {boardTab !== "rising" && (
                          <span className="hidden md:block w-[120px] h-1 rounded bg-white/[0.08] overflow-hidden" title={`Auditorija ${t.partAudience.toFixed(1)} · Nuoseklumas ${t.partConsistency.toFixed(1)}`}>
                            <span className="flex h-full rounded" style={{ width: `${Math.min(100, (t.score / topScore) * 100)}%` }}>
                              <span className="bg-indigo-400" style={{ width: `${(t.partAudience / Math.max(t.score, 0.1)) * 100}%` }} />
                              <span className="bg-emerald-400" style={{ width: `${(t.partConsistency / Math.max(t.score, 0.1)) * 100}%` }} />
                            </span>
                          </span>
                        )}
                        <div className="w-14 shrink-0 text-right text-[15px] font-extrabold tracking-tight tabular-nums text-indigo-300">{boardTab === "rising" ? t.hours.toFixed(1) : t.score.toFixed(1)}{boardTab === "rising" && <span className={cap}>valandos</span>}</div>
                      </motion.div>
                    );
                  });
                })()}
            </div>

            <details className="mt-4 glass-card rounded-xl px-4 py-3 text-xs text-slate-400">
              <summary className="cursor-pointer select-none font-semibold text-slate-300">Kaip skaičiuojamas reitingas?</summary>
              <ul className="mt-3 space-y-1.5 leading-relaxed">
                <li><b className="text-indigo-300">Auditorija (40 %)</b> – vidutinis žiūrovų skaičius transliacijos metu (tikras vidurkis pagal laiką).</li>
                <li><b className="text-indigo-300">Apimtis (25 %)</b> – žiūrovai × transliacijos valandos, t. y. kiek iš viso laiko žmonės praleido žiūrėdami.</li>
                <li><b className="text-emerald-300">Nuoseklumas (30 %)</b> – kaip reguliariai ir kiek laiko transliuojama.</li>
                <li><b className="text-slate-300">Pikas (5 %)</b> – didžiausias žiūrovų skaičius, bet ne daugiau nei 3 × vidurkio.</li>
                <li><b className="text-slate-300">Kas patenka į reitingą</b> – visi, kas transliavo per pastarąsias 30 dienų (visose platformose kartu). Kas transliuoja reguliariai (bent 2 dienas ir 2 valandas), rikiuojami pirmi, o kas transliavo mažiau, gauna vietą po jų. „Iš N“ rodo visus aktyvius.</li>
                <li>Tas pats kūrėjas keliose platformose sujungiamas į vieną vietą. Staigūs vienos dienos šuoliai (pvz. raidai) apriboti, kad neapverstų reitingo.</li>
                <li><b className="text-amber-300">Ženkliukai</b> – apdovanojimai šalia vardo gyvose transliacijose: mėnesio TOP, žiūrovų etapai, transliacijų serijos ir kiti. Užveskite pelę, kad pamatytumėte, už ką jie skirti.</li>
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
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><motion.div initial={{ scaleX: 0, opacity: 0 }} whileInView={{ scaleX: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} className="h-px bg-gradient-to-r from-transparent via-fuchsia-400/60 to-transparent shadow-[0_0_12px_rgba(232,121,249,0.6)]" /></div>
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
      <footer className="relative z-10 bg-black/40 sm:backdrop-blur-xl py-12">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-2"><span className="font-bold text-slate-300 text-sm">Streameriai.Lt</span><span className="text-slate-600">|</span><span>© 2026 Streameriai.Lt</span></div>
          <div className="flex flex-wrap justify-center gap-6"><a href="/privatumas" className="hover:text-slate-300">Privatumo politika</a><a href="/kontaktai" className="hover:text-slate-300">Kontaktai</a><a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="hover:text-slate-300">Discord</a></div>
        </div>
      </footer>

      {/* MODALS */}
      <Dialog open={modal !== null} onOpenChange={(o) => { if (!o) setModal(null); }}>
        <DialogContent aria-describedby={undefined}>
            {modal === "login" && (
              <>
                <div className="text-center mb-6">
                  <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500/30 to-violet-600/20 border border-white/15 shadow-[0_10px_30px_-10px_rgba(124,58,237,0.7)]"><img src="/logo.png" alt="" className="h-9 w-9 object-contain" /></div>
                  <DialogTitle>Prisijungti prie Paskyros</DialogTitle><DialogDescription>Prisijunkite su savo kanalo paskyra – kanalas bus užregistruotas automatiškai</DialogDescription>
                </div>
                <div className="space-y-2.5">
                  {(["TWITCH", "KICK", "YOUTUBE"] as Platform[]).map((p, i) => {
                    const cls = `w-full h-11 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ${p === "KICK" ? "bg-[#53FC18] text-black" : p === "TWITCH" ? "bg-[#9146FF] text-white" : "bg-[#FF0000] text-white"}`;
                    return (
                      <motion.a key={p} href={`/api/auth/${p === "YOUTUBE" ? "google" : p.toLowerCase()}`} className={cls}
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.08 + i * 0.06 } }}
                        whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.98 }}>
                        <Brand p={p} />Prisijungti su {PLAT[p].label}
                      </motion.a>
                    );
                  })}
                </div>
              </>
            )}
            {modal === "connect" && (
              <>
                <div className="mb-6"><DialogTitle>Prijungti Kanalą</DialogTitle><p className="text-xs text-slate-400 mt-1">Kanalas pridedamas iš karto. Jei {EXPIRE_DAYS} dienų nestreaminsite, jis bus pašalintas ir teks jį pridėti iš naujo.</p></div>
                <form onSubmit={submit} className="space-y-4">
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Kanalo pavadinimas (nebūtina)</label><input name="name" placeholder="pvz. Gameris_LT" className={field} /></div>
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Pagrindinė platforma</label><select name="platform" className={field}><option value="TWITCH">Twitch.tv</option><option value="KICK">Kick.com</option><option value="YOUTUBE">YouTube</option></select></div>
                  <div><label className="block text-xs font-medium text-slate-300 mb-1">Kanalo nuoroda</label><input name="url" type="url" required placeholder="https://twitch.tv/kanalas" className={field} /></div>
                  {formErr && <p className="text-xs text-red-400">{formErr}</p>}
                  <Button disabled={busy} className="w-full h-10">{busy ? "Pridedama..." : "Pridėti Kanalą"}</Button>
                </form>
              </>
            )}
            {modal === "done" && (
              <div className="text-center py-4"><div className="mx-auto w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4"><BadgeCheck className="w-5 h-5" /></div><DialogTitle>{already ? "Šis kanalas jau yra svetainėje" : "Kanalas pridėtas"}</DialogTitle><p className="text-xs text-slate-400 mt-1">{already ? "Jis rodomas kataloge, kai transliuoja. Kad gautumėte patvirtinimo varnelę, prisijunkite su savo paskyra (Prisijungti viršuje)." : <>Jis atsiras kataloge, kai pradėsite transliuoti. Jei {EXPIRE_DAYS} dienų nestreaminsite, kanalas bus pašalintas ir teks jį pridėti iš naujo.</>}</p></div>
            )}
        </DialogContent>
      </Dialog>

      {/* Klipas „išauga“ iš kortelės (Framer Motion bendras layoutId) ir uždarius susitraukia atgal */}
      <AnimatePresence>
        {clip && (
          <div key="clip-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={clip.title}>
            <motion.div className="absolute inset-0 bg-[#05030d]/80 sm:backdrop-blur-md" onClick={() => setClip(null)}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
            <div className="relative w-full max-w-3xl">
              <motion.div layoutId={`clip-${clip.id}`} className="relative aspect-video overflow-hidden bg-black shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.12)]"
                style={{ borderRadius: 18 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
                onLayoutAnimationComplete={() => setClipReady(true)}>
                <Thumb src={clip.thumbnailUrl} seed={clip.channel.displayName + "clip"} className="absolute inset-0" />
                {clipReady && clip.embedUrl && (
                  <motion.iframe initial={{ opacity: 0 }} animate={{ opacity: 1 }} src={`${clip.embedUrl}&parent=${window.location.hostname}`} allowFullScreen title={clip.title} className="absolute inset-0 w-full h-full" />
                )}
                {!clip.embedUrl && <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-indigo-300"><Play className="w-12 h-12" fill="currentColor" /></div>}
              </motion.div>
              <motion.div className="glass-panel mt-3 rounded-2xl p-4 flex items-center justify-between gap-3"
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }} exit={{ opacity: 0, y: 10, transition: { duration: 0.12 } }}>
                <div className="min-w-0"><h3 className="font-semibold text-white text-sm truncate">{clip.title}</h3><p className="text-xs text-slate-400 mt-0.5">Kūrėjas: <strong className="text-indigo-300">@{clip.channel.displayName}</strong>{clip.gameName ? <> · {clip.gameName}</> : null} · {agoLt(clip.createdAt)}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="clip-views inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-200 pl-2 pr-2.5 py-1 text-xs font-semibold tabular-nums"><Eye className="clip-eye w-3.5 h-3.5 text-indigo-300" />{fmt(clip.views)}</span>
                  <button onClick={() => setClip(null)} aria-label="Uždaryti" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white"><X className="w-4 h-4" /></button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
    </MotionConfig>
  );
}

function backText() {
  // Neon mėnesio limitas atsinaujina ~sausio 1 d. 00:00 UTC (02:00 Vilniuje)
  const early = Date.now() < Date.UTC(2027, 0, 1, 0, 0, 0);
  return early
    ? "Vyksta techniniai atnaujinimai. Grįšime sausio 1 d. – kai tik atsinaujins mėnesio resursai (apie 02:00 val.). Ačiū už kantrybę!"
    : "Vyksta techniniai atnaujinimai. Bandykite po kelių minučių – netrukus grįšime.";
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
  if (isNew && false) {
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

/* Kategorijos piktograma pagal žaidimo pavadinimą */
const CAT_EMOJI: [RegExp, string][] = [
  [/just chatting|pokalb|chat/i, "💬"], [/counter|cs2|cs:?go/i, "🔫"], [/valorant/i, "🎯"], [/fortnite/i, "🪂"],
  [/gta|grand theft/i, "🚗"], [/minecraft/i, "⛏️"], [/league of legends|lol\b/i, "🧙"], [/dota/i, "🛡️"],
  [/rust/i, "🪓"], [/apex|pubg|warzone|call of duty|battlefield/i, "🎖️"], [/slots|casino|poker|gambl/i, "🎰"],
  [/music|muzik|dj/i, "🎵"], [/irl|travel|kelion/i, "🌍"], [/sport|fifa|ea sports fc|nba|nhl|football|krepš/i, "⚽"],
  [/racing|f1|assetto|forza|iracing|euro truck/i, "🏎️"], [/horror|phasmo|dead by/i, "👻"], [/art|piešim|creative/i, "🎨"],
  [/talk|podcast/i, "🎙️"], [/world of warcraft|wow\b|rpg|elden|souls|diablo|path of exile/i, "⚔️"], [/kita|other/i, "🎮"],
];
function catEmoji(name: string) {
  for (const [re, e] of CAT_EMOJI) if (re.test(name)) return e;
  return "🎮";
}

/* Kategorijos viršelis: tikras žaidimo paveikslėlis arba spalvota plytelė su emoji */
function CatArt({ name, src, mini = false }: { name: string; src: string | null | undefined; mini?: boolean }) {
  const [bad, setBad] = useState(false);
  if (!name) return <SpecialArt kind="all" />;
  if (/^(žaidimai|zaidimai|gaming|games)$/i.test(name.trim())) return <SpecialArt kind="games" />;
  if (src && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />;
  }
  let h = 0;
  for (const ch of name || "visos") h = (h * 31 + ch.charCodeAt(0)) % 360;
  return (
    <span className="absolute inset-0 grid place-items-center" style={{ background: name ? `linear-gradient(150deg, hsl(${h} 70% 38%), hsl(${(h + 50) % 360} 65% 18%))` : "linear-gradient(150deg, #f97316, #db2777 55%, #6d28d9)" }}>
      <span className={`${mini ? "text-[10px]" : "text-[38px]"} drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-110`}>{name ? catEmoji(name) : "🔥"}</span>
    </span>
  );
}

/* Nuosavi viršeliai kategorijoms, kurių neturi Twitch/Kick („Visos“, „Žaidimai“) – mūsų spalvomis */
function SpecialArt({ kind }: { kind: "all" | "games" }) {
  const id = useId().replace(/:/g, "");
  const g = (k: string) => `${k}-${id}`;
  const games = kind === "games";
  return (
    <svg viewBox="0 0 88 116" className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110" aria-hidden="true">
      <defs>
        <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={games ? "#1e1b4b" : "#2a1248"} />
          <stop offset="1" stopColor="#0a0a1f" />
        </linearGradient>
        <radialGradient id={g("glowA")} cx="0.15" cy="0.1" r="0.75">
          <stop offset="0" stopColor={games ? "#22d3ee" : "#f472b6"} stopOpacity="0.55" />
          <stop offset="1" stopColor={games ? "#22d3ee" : "#f472b6"} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g("glowB")} cx="0.95" cy="0.95" r="0.8">
          <stop offset="0" stopColor={games ? "#8b5cf6" : "#6366f1"} stopOpacity="0.7" />
          <stop offset="1" stopColor={games ? "#8b5cf6" : "#6366f1"} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g("ink")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={games ? "#67e8f9" : "#fda4af"} />
          <stop offset="0.5" stopColor={games ? "#a5b4fc" : "#c4b5fd"} />
          <stop offset="1" stopColor={games ? "#c084fc" : "#818cf8"} />
        </linearGradient>
        <linearGradient id={g("glass")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.03" />
        </linearGradient>
        <filter id={g("blur")} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        <pattern id={g("grid")} width="11" height="11" patternUnits="userSpaceOnUse">
          <path d="M11 0H0V11" fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="88" height="116" fill={`url(#${g("bg")})`} />
      <rect width="88" height="116" fill={`url(#${g("grid")})`} />
      <rect width="88" height="116" fill={`url(#${g("glowA")})`} />
      <rect width="88" height="116" fill={`url(#${g("glowB")})`} />

      {games ? (
        <g transform="translate(44 50)">
          {/* švytėjimas po pultu */}
          <path d="M-22 -10 C-30 -10 -34 -3 -35 6 C-36 16 -33 22 -27 22 C-22 22 -19 16 -15 12 L15 12 C19 16 22 22 27 22 C33 22 36 16 35 6 C34 -3 30 -10 22 -10 Z" fill={`url(#${g("ink")})`} opacity="0.55" filter={`url(#${g("blur")})`} />
          {/* pultas */}
          <path d="M-22 -10 C-30 -10 -34 -3 -35 6 C-36 16 -33 22 -27 22 C-22 22 -19 16 -15 12 L15 12 C19 16 22 22 27 22 C33 22 36 16 35 6 C34 -3 30 -10 22 -10 Z" fill={`url(#${g("glass")})`} stroke={`url(#${g("ink")})`} strokeWidth="2.2" strokeLinejoin="round" />
          {/* kryžmė */}
          <path d="M-21 -1 v8 M-25 3 h8" stroke="#e0e7ff" strokeWidth="2.6" strokeLinecap="round" />
          {/* mygtukai */}
          <circle cx="19" cy="-1" r="2.3" fill="#67e8f9" />
          <circle cx="25" cy="4" r="2.3" fill="#f472b6" />
          <circle cx="13" cy="4" r="2.3" fill="#a3e635" />
          <circle cx="19" cy="9" r="2.3" fill="#fbbf24" />
          {/* lazdelės */}
          <circle cx="-8" cy="7" r="3.4" fill="none" stroke="#c7d2fe" strokeWidth="1.6" />
          <circle cx="8" cy="7" r="3.4" fill="none" stroke="#c7d2fe" strokeWidth="1.6" />
          <rect x="-4" y="-5" width="8" height="2.4" rx="1.2" fill="#ffffff" opacity="0.35" />
        </g>
      ) : (
        <g transform="translate(44 48)">
          <g filter={`url(#${g("blur")})`} opacity="0.55">
            <rect x="-24" y="-24" width="48" height="48" rx="10" fill={`url(#${g("ink")})`} />
          </g>
          {/* 4 plytelės – „visos kategorijos“ */}
          <rect x="-24" y="-24" width="21" height="21" rx="6" fill="#f472b6" fillOpacity="0.9" />
          <rect x="3" y="-24" width="21" height="21" rx="6" fill={`url(#${g("glass")})`} stroke="#c4b5fd" strokeWidth="1.6" />
          <rect x="-24" y="3" width="21" height="21" rx="6" fill={`url(#${g("glass")})`} stroke="#a5b4fc" strokeWidth="1.6" />
          <rect x="3" y="3" width="21" height="21" rx="6" fill="#818cf8" fillOpacity="0.9" />
          <rect x="-21" y="-21" width="15" height="4" rx="2" fill="#ffffff" opacity="0.35" />
          <rect x="6" y="6" width="15" height="4" rx="2" fill="#ffffff" opacity="0.3" />
          {/* LIVE taškas */}
          <circle cx="13.5" cy="-13.5" r="4" fill="#ef4444" />
          <circle cx="13.5" cy="-13.5" r="7" fill="none" stroke="#ef4444" strokeOpacity="0.45" strokeWidth="1.5" />
        </g>
      )}

      {/* žvaigždutės */}
      <g fill="#ffffff">
        <path d="M14 18 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2z" opacity="0.8" />
        <path d="M74 26 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8z" opacity="0.6" />
        <circle cx="70" cy="80" r="1" opacity="0.5" />
        <circle cx="18" cy="74" r="0.8" opacity="0.4" />
      </g>
      {/* viršutinis blizgesys */}
      <path d="M0 0 H88 V34 C60 26 30 26 0 40 Z" fill="#ffffff" opacity="0.05" />
    </svg>
  );
}

/* Mažas kategorijos viršelis sąrašams (išskleidžiamas meniu ir pan.) */
function MiniArt({ name, src }: { name: string; src: string | null | undefined }) {
  return (
    <span className="group relative inline-block h-[22px] w-[16px] shrink-0 overflow-hidden rounded-[4px] ring-1 ring-white/15">
      <CatArt name={name} src={src} mini />
    </span>
  );
}
