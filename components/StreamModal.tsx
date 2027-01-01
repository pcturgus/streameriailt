"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ExternalLink, MessageSquare, Share2, Users, X } from "lucide-react";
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
  channel: ChannelLike & { mergeKey?: string | null; displayName: string; avatarUrl: string | null; url: string };
};
export type KnownChannel = ChannelLike & { displayName: string; avatarUrl: string | null; url: string };

type Props = {
  streams: WatchStream[];
  known: KnownChannel[];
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

function defaultChannelUrl(t: WatchTarget): string {
  const k = encodeURIComponent(t.key);
  return t.platform === "TWITCH" ? `https://www.twitch.tv/${k}` : t.platform === "KICK" ? `https://kick.com/${k}` : /^UC[\w-]{20,}$/.test(t.key) ? `https://www.youtube.com/channel/${k}` : `https://www.youtube.com/@${k}`;
}

// Grotuvas ir chatas kiekvienai platformai. Kick chatas įterpiamas per jų „popout“ puslapį.
function embeds(f: WatchStream, host: string): { player: string | null; chat: string | null; chatOut: string | null } {
  const c = f.channel;
  if (c.platform === "TWITCH") {
    const l = encodeURIComponent(c.login);
    return {
      player: `https://player.twitch.tv/?channel=${l}&parent=${host}&autoplay=true`,
      chat: `https://www.twitch.tv/embed/${l}/chat?parent=${host}&darkpopout`,
      chatOut: `https://www.twitch.tv/popout/${l}/chat?popout=`,
    };
  }
  if (c.platform === "KICK") {
    const l = encodeURIComponent(c.login);
    return { player: `https://player.kick.com/${l}?autoplay=true`, chat: `https://kick.com/popout/${l}/chat`, chatOut: `https://kick.com/popout/${l}/chat` };
  }
  const vid = f.videoId && /^[\w-]{6,20}$/.test(f.videoId) ? f.videoId : null;
  if (vid) {
    return {
      player: `https://www.youtube.com/embed/${vid}?autoplay=1`,
      chat: `https://www.youtube.com/live_chat?v=${vid}&embed_domain=${host}`,
      chatOut: `https://www.youtube.com/live_chat?is_popout=1&v=${vid}`,
    };
  }
  const id = channelKey(c);
  if (/^UC[\w-]{20,}$/.test(id)) return { player: `https://www.youtube.com/embed/live_stream?channel=${id}&autoplay=1`, chat: null, chatOut: null };
  return { player: null, chat: null, chatOut: null };
}

function LtFlag() {
  return (
    <svg viewBox="0 0 15 9" className="h-3 w-[18px] shrink-0 rounded-[2px]" aria-hidden="true">
      <rect width="15" height="3" fill="#fdb913" />
      <rect y="3" width="15" height="3" fill="#006a44" />
      <rect y="6" width="15" height="3" fill="#c1272d" />
    </svg>
  );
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

export default function StreamWatchHost({ streams, known, onGame, brand }: Props) {
  const [target, setTarget] = useState<WatchTarget | null>(null);
  const [on, setOn] = useState<Plat | null>(null);
  const [chatOn, setChatOn] = useState(true);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const panel = useRef<HTMLDivElement>(null);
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

  useEffect(() => { setOn(target?.platform ?? null); setCopied(false); }, [tkey]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const showChat = chatOn && !!emb.chat && !!emb.player;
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

  return (
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`${name}${feed ? ", transliuoja" : ""}`}>
      <div className="absolute inset-0 bg-[#050312]/85 sm:backdrop-blur-sm" onClick={close} aria-hidden="true" />
      <div
        ref={panel}
        tabIndex={-1}
        className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#0d0a1f] outline-none sm:h-auto sm:max-h-[94dvh] sm:max-w-[1320px] sm:rounded-2xl sm:border sm:border-white/10 sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"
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
              <span className="inline-flex items-center gap-1.5"><LtFlag />Lietuva</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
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
                  onClick={() => setOn(p)}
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

        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div className={`grid ${showChat ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
            {/* Grotuvas */}
            <div className="relative aspect-video w-full bg-black">
              {emb.player ? (
                <iframe
                  key={emb.player}
                  src={emb.player}
                  title={`${name} – ${LABEL[platform]} transliacija`}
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
                    {feed ? "Žiūrėkite ją pačioje platformoje." : "Kai pradės transliuoti, pamatysite jį pagrindiniame puslapyje tarp gyvų transliacijų."}
                  </p>
                  <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-colors hover:bg-indigo-500">
                    <span style={{ color: "#fff" }}>{brand(platform, "h-4 w-4")}</span>
                    Eiti į kanalą
                  </a>
                </div>
              )}
            </div>

            {/* Chatas (tik kompiuteryje) */}
            {showChat && emb.chat && (
              <div className="relative hidden min-h-[420px] border-l border-white/10 bg-[#0e0e10] lg:block">
                <iframe key={emb.chat} src={emb.chat} title={`${name} – chatas`} referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
              </div>
            )}
          </div>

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
              {emb.chat && (
                <button type="button" onClick={() => setChatOn((v) => !v)} className="ml-auto hidden h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 lg:inline-flex">
                  <MessageSquare className="h-3.5 w-3.5" />{chatOn ? "Slėpti chatą" : "Rodyti chatą"}
                </button>
              )}
              {emb.chatOut && (
                <a href={emb.chatOut} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1 text-xs text-slate-400 underline-offset-2 hover:text-white hover:underline lg:inline-flex">
                  Atidaryti chatą <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
