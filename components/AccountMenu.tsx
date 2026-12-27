"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Crown, LogOut, Medal, MessageCircle, Share2, Shield, TrendingUp, BadgeCheck } from "lucide-react";
import BadgeRow from "@/components/BadgeSticker";
import type { BadgeInfo } from "@/lib/badges";

export type MeChannel = { id: string; displayName: string; platform: string; rank: number | null; total: number };
export type MeData = {
  user: { id: string; displayName: string; avatarUrl: string | null; isAdmin?: boolean };
  unseenReplies?: number;
  hasVip?: boolean;
  channel?: MeChannel | null;
  badges?: BadgeInfo[];
};

const PL: Record<string, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };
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
  const [open, setOpen] = useState(false);
  const [hov, setHov] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { user, channel } = me;
  const unseen = me.unseenReplies ?? 0;
  const badges = me.badges ?? [];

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
    if (!channel) return;
    const url = `https://streameriai.lt/k/${channel.id}`;
    const text = channel.rank ? `${channel.displayName} yra #${channel.rank} Lietuvos streamerių reitinge` : `${channel.displayName} – Streameriai.Lt`;
    try {
      if (navigator.share) { await navigator.share({ title: `${channel.displayName} – Streameriai.Lt`, text, url }); return; }
    } catch { return; }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { window.prompt("Nukopijuokite nuorodą", url); }
  }

  const items: Item[] = [];
  if (channel) {
    items.push({ key: "k", label: "Mano kanalas", icon: <TrendingUp className="w-[18px] h-[18px]" />, href: `/k/${channel.id}` });
    items.push({ key: "z", label: "Mano ženkliukas", icon: <Medal className="w-[18px] h-[18px]" />, href: "/zenkliukai" });
    items.push({ key: "s", label: copied ? "Nuoroda nukopijuota" : "Pasidalinti kanalu", icon: <Share2 className="w-[18px] h-[18px]" />, onClick: share });
  }
  items.push({ key: "m", label: "Žinutės", icon: <MessageCircle className="w-[18px] h-[18px]" />, href: "/kontaktai", count: unseen });
  if (me.hasVip) items.push({ key: "v", label: "VIP kortelė", icon: <Crown className="w-[18px] h-[18px]" />, href: "/vip", tone: "vip" });
  if (user.isAdmin) items.push({ key: "a", label: "Admin", icon: <Shield className="w-[18px] h-[18px]" />, href: "/admin", tone: "admin" });

  const tone = (t?: Item["tone"]) => (t === "vip" ? "text-amber-300" : t === "admin" ? "text-violet-300" : t === "danger" ? "text-rose-400" : "text-indigo-300");
  const rowCls = "relative w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-[13px] text-slate-100 text-left";

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Paskyros meniu" className="relative flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
        <span className="rounded-full p-[2px] bg-gradient-to-br from-indigo-400 to-violet-500"><span className="block rounded-full bg-[#0B0F17] p-[1px]"><Av name={user.displayName} src={user.avatarUrl} size={32} /></span></span>
        <span className="hidden sm:block text-xs font-semibold text-slate-200 max-w-[8rem] truncate">{user.displayName}</span>
        {unseen > 0 && <span className="absolute -top-1 -left-1 sm:left-6 min-w-[16px] h-4 px-1 rounded-full bg-emerald-400 text-[10px] font-bold text-emerald-950 flex items-center justify-center border-2 border-[#0B0F17]">{unseen}</span>}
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
                  {channel && <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><BadgeCheck className="w-3.5 h-3.5 text-emerald-300" />{PL[channel.platform] ?? channel.platform}</div>}
                </div>
                {channel?.rank != null && (
                  <div className="ml-auto shrink-0 text-center rounded-xl bg-black/25 px-2.5 py-1.5">
                    <div className="text-lg font-bold leading-none text-amber-300">#{channel.rank}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">iš {channel.total}</div>
                  </div>
                )}
              </div>
              {channel && badges.length > 0 && (
                <div className="mt-3">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Mano ženkliukai · {badges.length}</span>
                    <a href={`/k/${channel.id}`} className="inline-flex items-center text-indigo-300 hover:text-white">Visi<ChevronRight className="w-3 h-3" /></a>
                  </div>
                  <BadgeRow items={badges} w={40} max={6} />
                </div>
              )}
            </div>

            <div className="mt-1.5" onMouseLeave={() => setHov(null)}>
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
