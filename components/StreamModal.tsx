"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Columns2, Crown, ExternalLink, MessageSquare, Play, Share2, Star, Trophy, Users, Volume2, VolumeX, X } from "lucide-react";
import BadgeRow from "@/components/BadgeSticker";
import { DiscordIcon, GlobeIcon, InstagramIcon, TikTokIcon } from "@/components/SocialIcons";
import type { BadgeInfo } from "@/lib/badges";
import { useFavs } from "@/lib/favs";
import { VIP_BADGE_CODES, vipKey, vipKind, type VipSponsor } from "@/lib/vip";
import { MiniArt, useGameArt } from "@/components/GameArt";
import { identity } from "@/lib/identity";
import { channelKey, isTarget, parseStreamerPath, type ChannelLike, type Plat, type WatchTarget } from "@/lib/streamerUrl";

// Streamerio langas: grotuvas ir chatas mūsų svetainėje, adresas /streamer/{platforma}/{vardas}.
// Visi duomenys imami iš jau įkeltų gyvų transliacijų – nauji užklausų į duomenų bazę nėra.

export type WatchStream = {
  id: string;
  title: string;
  game: string;
  viewers: number;
  startedAt?: string | null;
  videoId?: string | null;
  badges?: BadgeInfo[];
  channel: ChannelLike & { mergeKey?: string | null; displayName: string; avatarUrl: string | null; url: string };
};
export type KnownChannel = ChannelLike & { mergeKey?: string | null; displayName: string; avatarUrl: string | null; url: string };
type Person = ChannelLike & { mergeKey?: string | null; displayName: string };
export type WatchClip = {
  id: string; title: string; views: number; durationSec: number; gameName: string | null;
  thumbnailUrl: string | null; embedUrl: string | null; channel: Person;
};
export type WatchRank = { rank: number; channel: Person };

type Props = {
  streams: WatchStream[];
  known: KnownChannel[];
  clips: WatchClip[];
  ranks: WatchRank[];
  sponsors: VipSponsor[];
  onGame: (game: string) => void;
  brand: (p: Plat, className: string) => ReactNode;
};

const PCOL: Record<Plat, string> = { TWITCH: "#9146FF", KICK: "#53FC18", YOUTUBE: "#FF0000" };
const LABEL: Record<Plat, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };
const IN_PLACE: Record<Plat, string> = { TWITCH: "Twitch'e", KICK: "Kick'e", YOUTUBE: "YouTube'e" };

const fmt = (n: number) => n.toLocaleString("lt-LT");
const ident = (c: { mergeKey?: string | null; login: string; displayName: string }) => identity(c.mergeKey || c.login || c.displayName);

function since(iso: string | null | undefined, now: number): string | null {
  if (!iso) return null;
  const m = Math.floor((now - Date.parse(iso)) / 60_000);
  if (!(m >= 0)) return null;
  const h = Math.floor(m / 60);
  return h >= 1 ? `${h} val. ${m % 60} min.` : `${m} min.`;
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const httpOnly = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

function defaultChannelUrl(t: WatchTarget): string {
  const k = encodeURIComponent(t.key);
  return t.platform === "TWITCH" ? `https://www.twitch.tv/${k}` : t.platform === "KICK" ? `https://kick.com/${k}` : /^UC[\w-]{20,}$/.test(t.key) ? `https://www.youtube.com/channel/${k}` : `https://www.youtube.com/@${k}`;
}

// Grotuvas ir chatas kiekvienai platformai. Kick chatas įterpiamas per jų „popout“ puslapį.
function embeds(f: WatchStream, host: string, muted = false): { player: string | null; chat: string | null; chatOut: string | null } {
  const c = f.channel;
  if (c.platform === "TWITCH") {
    const l = encodeURIComponent(c.login);
    return {
      player: `https://player.twitch.tv/?channel=${l}&parent=${host}&autoplay=true${muted ? "&muted=true" : ""}`,
      chat: `https://www.twitch.tv/embed/${l}/chat?parent=${host}&darkpopout`,
      chatOut: `https://www.twitch.tv/popout/${l}/chat?popout=`,
    };
  }
  if (c.platform === "KICK") {
    const l = encodeURIComponent(c.login);
    return { player: `https://player.kick.com/${l}?autoplay=true${muted ? "&muted=true" : ""}`, chat: `https://kick.com/popout/${l}/chat`, chatOut: `https://kick.com/popout/${l}/chat` };
  }
  const vid = f.videoId && /^[\w-]{6,20}$/.test(f.videoId) ? f.videoId : null;
  if (vid) {
    return {
      player: `https://www.youtube.com/embed/${vid}?autoplay=1${muted ? "&mute=1" : ""}`,
      chat: `https://www.youtube.com/live_chat?v=${vid}&embed_domain=${host}`,
      chatOut: `https://www.youtube.com/live_chat?is_popout=1&v=${vid}`,
    };
  }
  const id = channelKey(c);
  if (/^UC[\w-]{20,}$/.test(id)) return { player: `https://www.youtube.com/embed/live_stream?channel=${id}&autoplay=1${muted ? "&mute=1" : ""}`, chat: null, chatOut: null };
  return { player: null, chat: null, chatOut: null };
}

function Face({ name, src, size, live }: { name: string; src: string | null; size: number; live?: boolean }) {
  const ring = live ? "0 0 0 2px #0d0a1f, 0 0 0 4px #ff2950" : "0 0 0 1px rgba(255,255,255,0.18)";
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" referrerPolicy="no-referrer" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size, boxShadow: ring }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-indigo-500/30 font-bold text-white" style={{ width: size, height: size, boxShadow: ring, fontSize: size * 0.38 }}>
      {(name[0] ?? "?").toUpperCase()}
    </span>
  );
}

export default function StreamWatchHost({ streams, known, clips, ranks, sponsors, onGame, brand }: Props) {
  const [target, setTarget] = useState<WatchTarget | null>(null);
  const [on, setOn] = useState<Plat | null>(null);
  const [chatOn, setChatOn] = useState(true);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [clipId, setClipId] = useState<string | null>(null);
  const [phoneChat, setPhoneChat] = useState(false);
  const [second, setSecond] = useState<string | null>(null);
  const [pick, setPick] = useState(false);
  const [audA, setAudA] = useState(true); // garsas pirmame grotuve (dviejų streamų rėžime)
  const [audB, setAudB] = useState(false); // antras paleidžiamas be garso
  const [chatView, setChatView] = useState<"both" | "a" | "b" | "none">("both");
  const [layout, setLayout] = useState<"rows" | "below" | "focus">("rows"); // dviejų streamų išdėstymas
  const [main, setMain] = useState<"a" | "b">("a"); // „didelis ir mažas“ rėžime: kuris didelis
  const [wide, setWide] = useState(false);
  const favs = useFavs();
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const tkey = target ? `${target.platform}/${target.key}` : "";

  // Adresas ↔ langas: paspaudus kortelę (įprastas paspaudimas) atidaromas langas, o Ctrl / vidurinis mygtukas veikia kaip paprasta nuoroda
  useEffect(() => {
    const sync = () => setTarget(parseStreamerPath(location.pathname));
    sync();
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self") || a.origin !== location.origin) return;
      const t = parseStreamerPath(a.pathname);
      if (!t) return;
      e.preventDefault();
      if (parseStreamerPath(location.pathname)) history.replaceState(history.state, "", a.pathname);
      else history.pushState({ sl: 1 }, "", a.pathname);
      setTarget(t);
    };
    window.addEventListener("popstate", sync);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", sync);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const close = useCallback(() => {
    if (history.state?.sl) history.back(); // atidaryta paspaudimu – grįžtame į ankstesnį adresą
    else {
      history.replaceState(history.state, "", "/"); // atidaryta tiesiogine nuoroda
      setTarget(null);
    }
  }, []);

  useEffect(() => {
    if (!tkey) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    panel.current?.focus();
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prevOverflow;
      clearInterval(tick);
      prevFocus?.focus?.();
    };
  }, [tkey, close]);

  useEffect(() => {
    setOn(target?.platform ?? null); setCopied(false); setClipId(null); setPhoneChat(false); setSecond(null); setPick(false); setAudA(true); setAudB(false); setChatView("both"); setLayout("rows"); setMain("a");
  }, [tkey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Platus ekranas: chatas šone ir du grotuvai greta; siauras: tik vienas grotuvas ir chatas po juo (iframe nekraunami be reikalo)
  useEffect(() => {
    const m = matchMedia("(min-width: 1024px)");
    const f = () => setWide(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  const found = useMemo(() => (target ? streams.find((s) => isTarget(s.channel, target)) ?? null : null), [streams, target]);
  // Tas pats streameris keliose platformose vienu metu – galima perjungti grotuvą
  const feeds = useMemo(() => {
    if (!found) return [] as WatchStream[];
    const id = ident(found.channel);
    const out = [found];
    for (const s of streams) if (s !== found && ident(s.channel) === id && !out.some((o) => o.channel.platform === s.channel.platform)) out.push(s);
    return out;
  }, [streams, found]);
  const feed = feeds.find((f) => f.channel.platform === on) ?? feeds[0] ?? null;
  const kn = target ? known.find((k) => isTarget(k, target)) : undefined;
  const artOf = useGameArt([feed?.game]);

  // „Tas pats žmogus“ per visas platformas: klipai, reitingas, rėmėjas, mėgstami
  const pkey = found ? ident(found.channel) : kn ? ident(kn) : target ? identity(target.key) : "";
  const myClips = useMemo(
    () => clips.filter((c) => c.embedUrl && ident(c.channel) === pkey).sort((a, b) => b.views - a.views).slice(0, 10),
    [clips, pkey]
  );
  const clip = clipId ? myClips.find((c) => c.id === clipId) ?? null : null;
  const rank = useMemo(() => ranks.find((r) => ident(r.channel) === pkey)?.rank ?? null, [ranks, pkey]);
  const badges = useMemo(() => {
    const seen = new Set<string>();
    return feeds.flatMap((f) => f.badges ?? []).filter((b) => !VIP_BADGE_CODES.includes(b.code) && !seen.has(b.code) && !!seen.add(b.code));
  }, [feeds]);
  const sponsor = useMemo(() => {
    if (!target) return null;
    const keys = new Set<string>([vipKey(target.platform, target.key), ...feeds.map((f) => vipKey(f.channel.platform, f.channel.login))]);
    if (kn) keys.add(vipKey(kn.platform, kn.login));
    const m = sponsors.filter((x) => keys.has(vipKey(x.platform, x.login)));
    if (!m.length) return null;
    const main = m.find((x) => x.kind === "PAID") ?? m[0];
    const first = (k: "websiteUrl" | "discordUrl" | "instagramUrl" | "tiktokUrl") => httpOnly(m.map((x) => x[k]).find(Boolean));
    return { def: vipKind(main.kind), web: first("websiteUrl"), discord: first("discordUrl"), insta: first("instagramUrl"), tiktok: first("tiktokUrl") };
  }, [sponsors, feeds, kn, target]);
  const others = useMemo(() => {
    const seen = new Set<string>();
    const out: WatchStream[] = [];
    for (const x of [...streams].sort((a, b) => b.viewers - a.viewers)) {
      const k = ident(x.channel);
      if (k === pkey || seen.has(k)) continue;
      seen.add(k);
      out.push(x);
      if (out.length >= 12) break;
    }
    return out;
  }, [streams, pkey]);
  const secondFeed = useMemo(() => (second ? streams.filter((x) => ident(x.channel) === second).sort((a, b) => b.viewers - a.viewers)[0] ?? null : null), [streams, second]);

  // Pavadinimas kortelėje: „{vardas} transliuoja | Streameriai.Lt“
  const name = feed?.channel.displayName ?? kn?.displayName ?? target?.key ?? "";
  useEffect(() => {
    if (!tkey) return;
    const prev = document.title;
    document.title = feed ? `${name} transliuoja | Streameriai.Lt` : `${name} | Streameriai.Lt`;
    return () => { document.title = prev; };
  }, [tkey, feed, name]);

  if (!target) return null;

  const platform = feed?.channel.platform ?? target.platform;
  const host = location.hostname;
  const emb = feed ? embeds(feed, host) : { player: null, chat: null, chatOut: null };
  const avatar = feed?.channel.avatarUrl ?? kn?.avatarUrl ?? null;
  const channelUrl = feed
    ? feed.channel.platform === "YOUTUBE" && feed.videoId && /^[\w-]{6,20}$/.test(feed.videoId) ? `https://www.youtube.com/watch?v=${feed.videoId}` : feed.channel.url
    : kn?.url ?? defaultChannelUrl(target);
  const chatReady = !!emb.chat && !!emb.player;
  const deskChat = wide && chatOn && chatReady;
  const mobChat = !wide && phoneChat && chatReady;
  const embB = secondFeed ? embeds(secondFeed, host, !audB) : null;
  const dual = wide && !!embB?.player && !!emb.player;
  const embA = dual && feed ? embeds(feed, host, !audA) : emb;
  const playerSrc = clip?.embedUrl ? `${clip.embedUrl}${clip.embedUrl.includes("?") ? "&" : "?"}parent=${host}&autoplay=true` : embA.player;
  const isFav = !!pkey && favs.has(pkey);
  const dur = since(feed?.startedAt, now);

  const share = async () => {
    const url = location.origin + location.pathname;
    try {
      if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: `${name} transliuoja | Streameriai.Lt`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* lankytojas uždarė dalinimosi langą */ }
  };

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.12] hover:text-white";

  return createPortal(
    <div className={`fixed inset-0 z-[100] flex items-stretch justify-center sm:items-center ${dual ? "" : "sm:p-4"}`} role="dialog" aria-modal="true" aria-label={`${name}${feed ? ", transliuoja" : ""}`}>
      <div className="absolute inset-0 bg-[#050312]/85 sm:backdrop-blur-sm" onClick={close} aria-hidden="true" />
      <div
        ref={panel}
        tabIndex={-1}
        className={dual ? "relative flex h-dvh w-full flex-col overflow-hidden bg-[#0d0a1f] outline-none" : "relative flex h-dvh w-full flex-col overflow-hidden bg-[#0d0a1f] outline-none sm:h-auto sm:max-h-[94dvh] sm:max-w-[1320px] sm:rounded-2xl sm:border sm:border-white/10 sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/4 h-48 w-2/3 rounded-full bg-indigo-600/15 blur-3xl" />

        {/* Viršus: avataras, vardas, vėliava, LIVE, mygtukai */}
        <header className="relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 px-3 py-2.5 sm:px-4">
          <Face name={name} src={avatar} size={40} live={!!feed} />
          <div className="min-w-0 flex-1">
            <h2 className="flex min-w-0 items-center gap-2 text-base font-bold tracking-tight text-white sm:text-lg">
              <span className="truncate">{name}</span>
              <span style={{ color: PCOL[platform] }} className="shrink-0">{brand(platform, "h-4 w-4")}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
              {feed ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />LIVE
                </span>
              ) : (
                <span className="rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Offline</span>
              )}
              {dur && <span>transliuoja {dur}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => pkey && favs.toggle(pkey)}
              aria-pressed={isFav}
              aria-label={isFav ? "Pašalinti iš mėgstamų" : "Pridėti prie mėgstamų"}
              title={isFav ? "Pašalinti iš mėgstamų" : "Pridėti prie mėgstamų – rodysime jį sąrašo pradžioje"}
              className={`grid h-9 w-9 place-items-center rounded-lg border transition-colors ${isFav ? "border-amber-400/40 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25" : "border-white/10 bg-white/[0.06] text-slate-300 hover:border-white/25 hover:bg-white/[0.12] hover:text-white"}`}
            >
              <Star className={`h-4 w-4 ${isFav ? "fill-amber-300" : ""}`} />
            </button>
            <button type="button" onClick={share} className={btn} aria-label="Dalintis">
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? "Nuoroda nukopijuota" : "Dalintis"}</span>
            </button>
            <a href={channelUrl} target="_blank" rel="noopener noreferrer" className={btn}>
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Atidaryti {IN_PLACE[platform]}</span>
              <span className="sm:hidden">{LABEL[platform]}</span>
            </a>
            <button type="button" onClick={close} aria-label="Uždaryti" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-slate-300 transition-colors hover:border-white/25 hover:bg-white/[0.12] hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Perjungimas tarp platformų, jei transliuoja keliose */}
        {feeds.length > 1 && (
          <div className="relative flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2 sm:px-4" role="group" aria-label="Žiūrėti platformoje">
            {feeds.map((f) => {
              const p = f.channel.platform;
              const act = p === feed?.channel.platform;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={act}
                  onClick={() => { setOn(p); setClipId(null); }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${act ? "border-white/30 bg-white/15 text-white" : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"}`}
                >
                  <span style={{ color: PCOL[p] }}>{brand(p, "h-3.5 w-3.5")}</span>
                  {LABEL[p]}
                  <span className="tabular-nums text-slate-400">{fmt(f.viewers)}</span>
                </button>
              );
            })}
          </div>
        )}

        <div ref={body} className="relative min-h-0 flex-1 overflow-y-auto">
          {dual && embB && secondFeed ? (
            (() => {
              /* Du streamai (tik dideliame ekrane): trys išdėstymai, atskiras garsas ir chatų pasirinkimas */
              type Col = { k: "a" | "b"; n: string; pl: Plat; player: string | null; chat: string | null; face: string | null; sound: boolean; toggle: () => void };
              const cols: Col[] = [
                { k: "a", n: name, pl: platform, player: playerSrc, chat: emb.chat, face: avatar, sound: audA, toggle: () => setAudA((v) => !v) },
                { k: "b", n: secondFeed.channel.displayName, pl: secondFeed.channel.platform, player: embB.player, chat: embB.chat, face: secondFeed.channel.avatarUrl, sound: audB, toggle: () => setAudB((v) => !v) },
              ];
              const focus = layout === "focus";
              const view = focus && chatView === "both" ? "a" : chatView;
              const showChat = (k: "a" | "b") => view === "both" || view === k;
              const iframe = (src: string | null, title: string) => (
                <iframe key={src ?? ""} src={src ?? ""} title={title} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
              );
              const soundBtn = (c: Col) => (
                <button
                  type="button"
                  onClick={c.toggle}
                  aria-pressed={c.sound}
                  title={c.sound ? "Nutildyti šį streamą (grotuvas persikraus)" : "Įjungti šio streamo garsą (grotuvas persikraus)"}
                  className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${c.sound ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25" : "border-white/10 bg-white/[0.06] text-slate-300 hover:bg-white/15 hover:text-white"}`}
                >
                  {c.sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {c.sound ? "Garsas įjungtas" : "Be garso"}
                </button>
              );
              const caption = (c: Col) => (
                <div className="flex items-center gap-2 px-3 py-2 text-xs">
                  <Face name={c.n} src={c.face} size={22} live />
                  <span className="min-w-0 flex-1 truncate font-semibold text-white">{c.n}</span>
                  {soundBtn(c)}
                </div>
              );
              const chatBox = (c: Col, cls: string) =>
                c.chat ? (
                  <div className={`relative bg-[#0e0e10] ${cls}`}>{iframe(c.chat, `${c.n} – chatas`)}</div>
                ) : (
                  <div className={`grid place-items-center bg-[#0e0e10] text-xs text-slate-500 ${cls}`}>Šios platformos chato čia parodyti nepavyksta</div>
                );
              const seg = (k: typeof chatView, label: string) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={view === k}
                  onClick={() => setChatView(k)}
                  className={`inline-flex h-8 max-w-[150px] items-center rounded-full border px-3 text-xs font-semibold transition-colors ${view === k ? "border-white/30 bg-white/15 text-white" : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"}`}
                >
                  <span className="truncate">{label}</span>
                </button>
              );
              const lay = (k: typeof layout, label: string) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={layout === k}
                  onClick={() => setLayout(k)}
                  className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${layout === k ? "border-white/30 bg-white/15 text-white" : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"}`}
                >
                  {label}
                </button>
              );

              let stage: ReactNode;
              if (layout === "below") {
                const side = view === "a" ? cols[0] : view === "b" ? cols[1] : null;
                stage = (
                  <div className={`grid ${side?.chat ? "grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
                    <div className="grid grid-cols-2 gap-px bg-white/10">
                      {cols.map((c) => (
                        <div key={c.k} className="min-w-0 bg-[#0d0a1f]">
                          <div className="relative aspect-video bg-black">{iframe(c.player, `${c.n} – ${LABEL[c.pl]} transliacija`)}</div>
                          {caption(c)}
                          {view === "both" && chatBox(c, "h-[clamp(260px,34dvh,440px)] border-t border-white/10")}
                        </div>
                      ))}
                    </div>
                    {side && chatBox(side, "min-h-[420px] border-l border-white/10")}
                  </div>
                );
              } else if (layout === "rows") {
                stage = (
                  <div className="flex flex-col">
                    {cols.map((c) => (
                      <div
                        key={c.k}
                        className="grid border-b border-white/10"
                        style={{
                          height: "max(340px, calc((100dvh - 150px) / 2))",
                          // grotuvo plotis pagal eilutės aukštį (be juodų juostų), likusi vieta – chatui
                          gridTemplateColumns: showChat(c.k) ? "calc((max(340px, calc((100dvh - 150px) / 2)) - 44px) * 16 / 9) minmax(300px, 560px)" : "minmax(0, 1fr)",
                          justifyContent: "center",
                        }}
                      >
                        <div className="flex min-h-0 min-w-0 flex-col bg-black">
                          <div className="relative min-h-0 flex-1">{iframe(c.player, `${c.n} – ${LABEL[c.pl]} transliacija`)}</div>
                          <div className="bg-[#0d0a1f]">{caption(c)}</div>
                        </div>
                        {showChat(c.k) && chatBox(c, "min-h-0 border-l border-white/10")}
                      </div>
                    ))}
                  </div>
                );
              } else {
                const big = main === "a" ? cols[0] : cols[1];
                const small = main === "a" ? cols[1] : cols[0];
                const chatC = view === "b" ? cols[1] : view === "none" ? null : cols[0];
                const swap = () => { setMain((m) => (m === "a" ? "b" : "a")); setAudA(audB); setAudB(audA); };
                stage = (
                  <div className={`grid ${chatC ? "grid-cols-[minmax(0,1fr)_minmax(320px,24vw)]" : ""}`}>
                    <div className="min-w-0 bg-[#0d0a1f]">
                      <div className="relative w-full bg-black" style={{ aspectRatio: "16 / 9", maxHeight: "calc(100dvh - 215px)" }}>
                        {iframe(big.player, `${big.n} – ${LABEL[big.pl]} transliacija`)}
                        <div className="absolute bottom-3 right-3 z-10 w-[28%] min-w-[220px] max-w-[400px] overflow-hidden rounded-xl border border-white/30 bg-black shadow-2xl shadow-black/60">
                          <div className="relative aspect-video">{iframe(small.player, `${small.n} – ${LABEL[small.pl]} transliacija`)}</div>
                          <div className="flex items-center gap-1.5 bg-[#0d0a1f]/95 px-2 py-1.5 text-[11px]">
                            <span className="min-w-0 flex-1 truncate font-semibold text-white">{small.n}</span>
                            <button type="button" onClick={swap} title="Padaryti šį streamą dideliu" className="inline-flex h-6 items-center rounded-md border border-white/15 bg-white/10 px-2 font-semibold text-white hover:bg-white/20">Padidinti</button>
                            <button type="button" onClick={small.toggle} aria-pressed={small.sound} title={small.sound ? "Nutildyti (grotuvas persikraus)" : "Įjungti garsą (grotuvas persikraus)"} className={`grid h-6 w-6 place-items-center rounded-md border ${small.sound ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" : "border-white/15 bg-white/10 text-slate-300 hover:bg-white/20"}`}>
                              {small.sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                      {caption(big)}
                    </div>
                    {chatC && chatBox(chatC, "min-h-[420px] border-l border-white/10")}
                  </div>
                );
              }

              return (
                <>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/10 bg-[#0d0a1f] px-3 py-2 sm:px-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-xs text-slate-400">Chatai:</span>
                      {!focus && seg("both", "Abu")}
                      {seg("a", name)}
                      {seg("b", secondFeed.channel.displayName)}
                      {seg("none", "Nė vieno")}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Columns2 className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-xs text-slate-400">Išdėstymas:</span>
                      {lay("rows", "Grotuvas + chatas")}
                      {lay("below", "Chatai apačioje")}
                      {lay("focus", "Didelis ir mažas")}
                    </div>
                    <button type="button" onClick={() => setSecond(null)} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10">
                      <X className="h-3.5 w-3.5" />Palikti tik {name}
                    </button>
                  </div>
                  {stage}
                </>
              );
            })()
          ) : (
            <div className={`grid ${deskChat ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
              {/* Grotuvas (telefone su atidarytu chatu lieka viršuje) */}
              <div className="sticky top-0 z-10 aspect-video w-full bg-black lg:relative">
                {playerSrc ? (
                  <iframe
                    key={playerSrc}
                    src={playerSrc}
                    title={`${name} – ${LABEL[platform]} ${clip ? "klipas" : "transliacija"}`}
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 h-full w-full border-0"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#17123a] to-[#0d0a1f] px-6 text-center">
                    <Face name={name} src={avatar} size={72} />
                    <p className="text-base font-bold text-white sm:text-lg">
                      {feed ? "Šios transliacijos čia parodyti nepavyksta" : `${name} šiuo metu netransliuoja`}
                    </p>
                    <p className="max-w-sm text-xs text-slate-400 sm:text-sm">
                      {feed ? "Žiūrėkite ją pačioje platformoje." : myClips.length ? "Kol kas pažiūrėkite populiariausius jo klipus žemiau." : "Kai pradės transliuoti, pamatysite jį pagrindiniame puslapyje tarp gyvų transliacijų."}
                    </p>
                    <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-colors hover:bg-indigo-500">
                      <span style={{ color: "#fff" }}>{brand(platform, "h-4 w-4")}</span>
                      Eiti į kanalą
                    </a>
                  </div>
                )}
              </div>

              {/* Chatas šone (kompiuteryje) */}
              {deskChat && emb.chat && (
                <div className="relative min-h-[420px] border-l border-white/10 bg-[#0e0e10]">
                  <iframe key={emb.chat} src={emb.chat} title={`${name} – chatas`} referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
                </div>
              )}

              {/* Chatas po grotuvu (telefone) */}
              {mobChat && emb.chat && (
                <div className="relative h-[62dvh] border-t border-white/10 bg-[#0e0e10]">
                  <iframe key={emb.chat} src={emb.chat} title={`${name} – chatas`} referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
                </div>
              )}
            </div>
          )}

          {/* Rodomas klipas: kelias atgal į tiesioginę */}
          {clip && (
            <div className="relative flex flex-wrap items-center gap-2 border-b border-white/10 bg-indigo-500/10 px-3 py-2 text-xs text-slate-200 sm:px-4">
              <Play className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
              <span className="min-w-0 flex-1 truncate font-medium">Klipas: {clip.title}</span>
              <button type="button" onClick={() => setClipId(null)} className="inline-flex h-7 items-center rounded-lg border border-white/15 bg-white/10 px-2.5 font-semibold text-white transition-colors hover:bg-white/20">
                {feed ? "Atgal į tiesioginę" : "Uždaryti klipą"}
              </button>
            </div>
          )}

          {/* Informacija po grotuvu */}
          {feed && (
            <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 sm:px-4">
              <h3 className="w-full text-sm font-bold text-white sm:text-base">{feed.title || name}</h3>
              {feed.game && (
                <button
                  type="button"
                  onClick={() => { onGame(feed.game); close(); }}
                  title={`Rodyti visas transliacijas: ${feed.game}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] py-1 pl-1.5 pr-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10"
                >
                  <MiniArt name={feed.game} src={artOf(feed.game)} />
                  {feed.game}
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-slate-200">
                <Users className="h-3.5 w-3.5 text-emerald-400" />{fmt(feed.viewers)} žiūrovų
              </span>
              {rank && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300" title="Vieta Streameriai.Lt reitinge">
                  <Trophy className="h-3.5 w-3.5" />#{rank} reitinge
                </span>
              )}
              {badges.length > 0 && <span className="inline-flex items-center"><BadgeRow items={badges} w={44} max={3} /></span>}
              <span className="ml-auto flex items-center gap-2">
                {chatReady && (
                  <button type="button" onClick={() => setPhoneChat((v) => !v)} aria-pressed={phoneChat} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 lg:hidden">
                    <MessageSquare className="h-3.5 w-3.5" />{phoneChat ? "Slėpti chatą" : "Chatas"}
                  </button>
                )}
                {emb.chat && !dual && (
                  <button type="button" onClick={() => setChatOn((v) => !v)} className="hidden h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 lg:inline-flex">
                    <MessageSquare className="h-3.5 w-3.5" />{chatOn ? "Slėpti chatą" : "Rodyti chatą"}
                  </button>
                )}
                {others.length > 0 && !dual && (
                  <button type="button" onClick={() => setPick((v) => !v)} aria-pressed={pick} className="hidden h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 lg:inline-flex">
                    <Columns2 className="h-3.5 w-3.5" />Pridėti antrą streamą
                  </button>
                )}
              </span>
              {emb.chatOut && (
                <a href={emb.chatOut} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1 text-xs text-slate-400 underline-offset-2 hover:text-white hover:underline lg:inline-flex">
                  Atidaryti chatą <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {/* „Žiūrėti kartu“: pasirinkite antrą streamerį */}
          {pick && wide && !dual && (
            <div className="relative mx-3 mb-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:mx-4">
              <p className="mb-2 text-xs font-semibold text-slate-300">Pasirinkite antrą streamerį – rodysime jį greta su {name}, kiekvieną su savo chatu</p>
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
                {others.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => { setSecond(ident(o.channel)); setPick(false); setClipId(null); setAudA(true); setAudB(false); setChatView("both"); setLayout("rows"); setMain("a"); body.current?.scrollTo({ top: 0 }); }}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] p-2 text-left transition-colors hover:border-white/25 hover:bg-white/10"
                  >
                    <Face name={o.channel.displayName} src={o.channel.avatarUrl} size={28} live />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-white">{o.channel.displayName}</span>
                      <span className="block truncate text-[11px] text-slate-400">{o.game || LABEL[o.channel.platform]}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-emerald-400">{fmt(o.viewers)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* VIP rėmėjas */}
          {sponsor && (
            <div
              className="relative mx-3 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-3 py-2.5 sm:mx-4"
              style={{ borderColor: `${sponsor.def.accent}40`, background: `linear-gradient(90deg, ${sponsor.def.accent}1f, transparent 70%)` }}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: sponsor.def.light }}>
                <Crown className="h-3.5 w-3.5" style={{ color: sponsor.def.accent }} />{sponsor.def.label}
              </span>
              <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {([["Svetainė", GlobeIcon, sponsor.web], ["Discord", DiscordIcon, sponsor.discord], ["Instagram", InstagramIcon, sponsor.insta], ["TikTok", TikTokIcon, sponsor.tiktok]] as const)
                  .filter(([, , u]) => !!u)
                  .map(([label, Icon, u]) => (
                    <a key={label} href={u ?? undefined} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 transition-colors hover:text-white">
                      <Icon className="h-3.5 w-3.5" />{label}
                    </a>
                  ))}
              </span>
            </div>
          )}

          {/* Populiariausi klipai (iš jau užkrautų klipų duomenų) */}
          {myClips.length > 0 && (
            <section className="relative px-3 pb-4 sm:px-4">
              <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Play className="h-3 w-3" />Populiariausi klipai
              </h4>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {myClips.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setClipId(c.id); body.current?.scrollTo({ top: 0, behavior: "smooth" }); }}
                    aria-pressed={clipId === c.id}
                    className="group w-44 shrink-0 text-left sm:w-52"
                  >
                    <span className={`relative block aspect-video overflow-hidden rounded-lg bg-slate-900 ring-1 transition-all group-hover:ring-white/40 ${clipId === c.id ? "ring-2 ring-indigo-400" : "ring-white/10"}`}>
                      {c.thumbnailUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      )}
                      <span className="absolute inset-0 grid place-items-center bg-black/0 transition-colors group-hover:bg-black/30">
                        <Play className="h-7 w-7 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100" fill="currentColor" />
                      </span>
                      <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">{fmt(c.views)} perž.</span>
                      {c.durationSec > 0 && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">{clock(c.durationSec)}</span>}
                    </span>
                    <span className="mt-1.5 line-clamp-2 block text-xs font-medium leading-snug text-slate-200">{c.title}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  , document.body);
}
