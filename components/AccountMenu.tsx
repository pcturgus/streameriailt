"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronDown, Crown, Film, LogOut, Medal, MessageCircle, Share2, Shield, TrendingUp } from "lucide-react";
import PlatformIcon from "@/components/PlatformIcon";
import BadgeRow from "@/components/BadgeSticker";
import type { BadgeInfo } from "@/lib/badges";

export type MeChannel = { id: string; displayName: string; platform: string; rank: number | null; total: number };
export type MeData = {
  user: { id: string; displayName: string; avatarUrl: string | null; isAdmin?: boolean };
  unseenReplies?: number;
  unreadNotifications?: number;
  hasVip?: boolean;
  channel?: MeChannel | null;
  badges?: BadgeInfo[];
};

type Note = { id: string; type: string; title: string; link: string | null; createdAt: string; read: boolean };
const NOTE_ICON: Record<string, { cls: string; icon: ReactNode }> = {
  badge: { cls: "bg-amber-400/15 text-amber-300", icon: <Medal className="w-4 h-4" /> },
  rank: { cls: "bg-emerald-400/15 text-emerald-300", icon: <TrendingUp className="w-4 h-4" /> },
  clip: { cls: "bg-cyan-400/15 text-cyan-300", icon: <Film className="w-4 h-4" /> },
  warn: { cls: "bg-rose-400/15 text-rose-300", icon: <AlertTriangle className="w-4 h-4" /> },
};
// Demonstracinis režimas (tik administratoriui, adresas ?demo=1): netikri duomenys meniu peržiūrai
const DEMO_BADGES: BadgeInfo[] = [
  { code: "top1", period: "2026-11", expiresAt: null },
  { code: "streak30", period: "", expiresAt: null },
  { code: "viewers500", period: "", expiresAt: null },
  { code: "week2", period: "2026-W50", expiresAt: null },
  { code: "vip", period: "", expiresAt: null },
];
const demoNotes = (): Note[] => {
  const now = Date.now();
  const mk = (id: string, type: string, title: string, minAgo: number): Note => ({ id, type, title, link: "/", createdAt: new Date(now - minAgo * 60000).toISOString(), read: false });
  return [
    mk("d1", "warn", "Jei per kelias dienas nestreaminsi, kanalas bus pašalintas iš reitingo (po 14 d. be transliacijų)", 120),
    mk("d2", "badge", "Gavai ženkliuką „Savaitės #2“", 300),
    mk("d3", "rank", "Pakilai į #1 Lietuvos reitinge (buvo #3)", 1500),
    mk("d4", "clip", "Tavo klipas pasiekė 500 peržiūrų", 1700),
    mk("d5", "badge", "Gavai ženkliuką „500+ žiūrovų“", 4000),
    mk("d6", "rank", "Pakilai į TOP 10 (dabar #8)", 8000),
    mk("d7", "badge", "Gavai ženkliuką „30 dienų serija“", 11000),
  ];
};
function ago(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "Ką tik";
  if (m < 60) return `Prieš ${m} min.`;
  const h = Math.round(m / 60);
  if (h < 24) return `Prieš ${h} val.`;
  const d = Math.round(h / 24);
  return d === 1 ? "Vakar" : `Prieš ${d} d.`;
}
const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

function Av({ name, src, size }: { name: string; src: string | null; size: number }) {
  const [bad, setBad] = useState(false);
  const st = { width: size, height: size };
  if (src && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} style={st} className="rounded-full object-cover shrink-0" />;
  }
  return (
    <span style={{ ...st, background: `linear-gradient(135deg,hsl(${hue(name)} 70% 50%),hsl(${(hue(name) + 50) % 360} 70% 40%))`, fontSize: size * 0.4 }} className="rounded-full shrink-0 flex items-center justify-center font-bold text-white">
      {name[0]}
    </span>
  );
}

type Item = { key: string; label: string; icon: ReactNode; href?: string; onClick?: () => void; count?: number; tone?: "vip" | "admin" | "danger" };

export default function AccountMenu({ me }: { me: MeData }) {
  const demo = !!me.user.isAdmin && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo");
  const [open, setOpen] = useState(false);
  const [hov, setHov] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [unread, setUnread] = useState<number | null>(demo ? 7 : null);
  const wasOpen = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const { user } = me;
  const channel: MeChannel | null | undefined = demo ? { id: "demo", displayName: me.user.displayName, platform: "KICK", rank: 1, total: 158 } : me.channel;
  const unseen = me.unseenReplies ?? 0;
  const unreadNow = unread ?? me.unreadNotifications ?? 0;
  const total = unreadNow + unseen;
  const badges = demo ? DEMO_BADGES : me.badges ?? [];

  // atidarius – užkraunami pranešimai; uždarius – visi pažymimi perskaitytais
  useEffect(() => {
    if (demo) { if (open) setNotes(demoNotes()); return; }
    if (open) {
      wasOpen.current = true;
      fetch("/api/notifications").then((r) => r.json()).then((d: { items: Note[]; unread: number }) => { setNotes(d.items ?? []); setUnread(d.unread ?? 0); }).catch(() => {});
    } else if (wasOpen.current) {
      wasOpen.current = false;
      if (unreadNow > 0) { setUnread(0); fetch("/api/notifications", { method: "POST" }).catch(() => {}); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent | TouchEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("touchstart", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("touchstart", down); document.removeEventListener("keydown", key); };
  }, [open]);

  async function share() {
    if (demo) return;
    const url = channel ? `https://streameriai.lt/k/${channel.id}` : "https://streameriai.lt";
    const title = channel ? `${channel.displayName} – Streameriai.Lt` : "Streameriai.Lt";
    const text = channel ? (channel.rank ? `${channel.displayName} yra #${channel.rank} Lietuvos streamerių reitinge` : `${channel.displayName} – Streameriai.Lt`) : "Lietuvos streamerių reitingas, transliacijos ir klipai";
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
    } catch { return; }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { window.prompt("Nukopijuokite nuorodą", url); }
  }

  const items: Item[] = [];
  // visos funkcijos visiems; be prijungto kanalo „Mano kanalas“ veda į kanalo prijungimą
  items.push({ key: "k", label: channel ? "Mano kanalas" : "Prijungti kanalą", icon: <TrendingUp className="w-[18px] h-[18px]" />, href: channel ? (demo ? "/" : `/k/${channel.id}`) : "/?prisijungti=1" });
  items.push({ key: "z", label: "Mano ženkliukas", icon: <Medal className="w-[18px] h-[18px]" />, href: "/zenkliukai" });
  items.push({ key: "s", label: copied ? "Nuoroda nukopijuota" : channel ? "Pasidalinti kanalu" : "Pasidalinti svetaine", icon: <Share2 className="w-[18px] h-[18px]" />, onClick: share });
  items.push({ key: "m", label: "Žinutės", icon: <MessageCircle className="w-[18px] h-[18px]" />, href: "/kontaktai", count: unseen });
  items.push({ key: "v", label: "VIP kortelė", icon: <Crown className="w-[18px] h-[18px]" />, href: "/vip", tone: "vip" });
  if (user.isAdmin) items.push({ key: "a", label: "Admin", icon: <Shield className="w-[18px] h-[18px]" />, href: "/admin", tone: "admin" });

  const tone = (t?: Item["tone"]) => (t === "vip" ? "text-amber-300" : t === "admin" ? "text-violet-300" : t === "danger" ? "text-rose-400" : "text-indigo-300");
  const rowCls = "relative w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-[13px] text-slate-100 text-left";

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Paskyros meniu"
        className={`relative inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400 ${total > 0 ? "border-emerald-400/45 bg-emerald-500/10 hover:bg-emerald-500/15" : "border-indigo-300/35 bg-indigo-500/10 hover:bg-indigo-500/20"}`}>
        <span className="rounded-full p-[2px] bg-gradient-to-br from-indigo-400 to-violet-500"><span className="block rounded-full bg-[#0B0F17] p-[1px]"><Av name={user.displayName} src={user.avatarUrl} size={24} /></span></span>
        <span className="hidden sm:block text-xs font-semibold text-slate-100 max-w-[8rem] truncate">{user.displayName}</span>
        <ChevronDown className={`w-4 h-4 text-indigo-300 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        {total > 0 && <span className="absolute -top-2 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[11px] font-bold text-emerald-950 flex items-center justify-center border-2 border-[#0B0F17]">{total > 99 ? "99+" : total}</span>}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 top-full mt-3 z-[70] w-[300px] max-w-[calc(100vw-1.5rem)] rounded-[20px] border border-indigo-300/20 bg-[#0f1424]/95 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]"
          >
            <div className="rounded-2xl border border-indigo-300/20 bg-gradient-to-br from-indigo-500/15 to-violet-500/10 p-3">
              <div className="flex items-center gap-3">
                <Av name={user.displayName} src={user.avatarUrl} size={46} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{user.displayName}</div>
                  {channel ? <div className="mt-1"><PlatformIcon platform={channel.platform} size={20} /></div> : <a href="/?prisijungti=1" className="mt-1 inline-block text-xs text-indigo-300 hover:text-white">Prijungti savo kanalą ›</a>}
                </div>
                {channel?.rank != null && (
                  <div className="ml-auto shrink-0 text-center rounded-xl bg-black/25 px-2.5 py-1.5" title="Vieta tarp visų, kas transliavo per pastarąsias 30 dienų">
                    <div className="text-lg font-bold leading-none text-amber-300">#{channel.rank}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">iš {channel.total} transliavusių</div>
                  </div>
                )}
                {channel && channel.rank == null && (
                  <div className="ml-auto shrink-0 max-w-[104px] text-right text-[11px] leading-snug text-slate-400">Reitinge atsiras, kai pradėsi transliuoti</div>
                )}
              </div>
              {channel && badges.length > 0 && (
                <div className="mt-3">
                  <div className="mb-2 text-[11px] text-slate-400">Mano ženkliukai · {badges.length}</div>
                  <BadgeRow items={badges} w={40} max={6} />
                </div>
              )}
            </div>

            {notes.length > 0 && (
              <div className="mt-1.5">
                <div className="flex items-center justify-between px-2.5 pt-1.5 pb-1 text-[11px] text-slate-400">
                  <span>{notes.some((n) => !n.read) ? `Nauja · ${notes.filter((n) => !n.read).length}` : "Pranešimai"}</span>
                  {notes.length > 3 && <span>Slinkite pelės ratuku</span>}
                </div>
                <div className="max-h-[216px] overflow-y-auto overscroll-contain pr-0.5 [scrollbar-width:thin] [scrollbar-color:rgba(165,180,252,0.3)_transparent]">
                  {notes.map((n, i) => {
                    const ic = NOTE_ICON[n.type] ?? NOTE_ICON.badge;
                    const body = (
                      <>
                        <span className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] ${ic.cls}`}>{ic.icon}</span>
                        <span className="min-w-0 pr-3">
                          <span className="block text-[12.5px] leading-snug text-slate-100">{n.title}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-400">{ago(n.createdAt)}</span>
                        </span>
                        {!n.read && <span className="absolute right-2.5 top-3.5 h-[7px] w-[7px] rounded-full bg-indigo-400" />}
                      </>
                    );
                    const cls = `relative flex gap-2.5 rounded-xl px-2.5 py-2 text-left ${n.read ? "" : "bg-indigo-500/10"} ${n.link ? "hover:bg-white/[0.07]" : ""}`;
                    return n.link ? (
                      <motion.a key={n.id} href={n.link} className={cls} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 + Math.min(i, 6) * 0.03, duration: 0.18 }}>{body}</motion.a>
                    ) : (
                      <motion.div key={n.id} className={cls} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 + Math.min(i, 6) * 0.03, duration: 0.18 }}>{body}</motion.div>
                    );
                  })}
                </div>
                <div className="my-1.5 mx-2 h-px bg-white/10" />
              </div>
            )}

            <div className={notes.length > 0 ? "" : "mt-1.5"} onMouseLeave={() => setHov(null)}>
              {items.map((it, i) => {
                const inner = (
                  <>
                    {hov === it.key && <motion.span layoutId="acc-hover" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-xl bg-white/[0.07]" />}
                    <span className={`relative ${tone(it.tone)}`}>{it.icon}</span>
                    <span className="relative">{it.label}</span>
                    {it.count ? <span className="relative ml-auto min-w-[20px] text-center rounded-full bg-emerald-300 px-1.5 py-px text-[11px] font-bold text-emerald-950">{it.count}</span> : null}
                  </>
                );
                const anim = { initial: { opacity: 0, x: -6 }, animate: { opacity: 1, x: 0 }, transition: { delay: 0.04 + i * 0.03, duration: 0.18 } };
                return it.href ? (
                  <motion.a key={it.key} role="menuitem" href={it.href} onMouseEnter={() => setHov(it.key)} onFocus={() => setHov(it.key)} className={rowCls} {...anim}>{inner}</motion.a>
                ) : (
                  <motion.button key={it.key} role="menuitem" type="button" onClick={it.onClick} onMouseEnter={() => setHov(it.key)} onFocus={() => setHov(it.key)} className={rowCls} {...anim}>{inner}</motion.button>
                );
              })}
              <div className="my-1.5 mx-2 h-px bg-white/10" />
              <motion.button role="menuitem" type="button" onMouseEnter={() => setHov("out")} onFocus={() => setHov("out")}
                onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.reload(); }}
                className={`${rowCls} !text-rose-400`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 + items.length * 0.03, duration: 0.18 }}>
                {hov === "out" && <motion.span layoutId="acc-hover" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-xl bg-rose-500/10" />}
                <LogOut className="relative w-[18px] h-[18px]" /><span className="relative">Atsijungti</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
