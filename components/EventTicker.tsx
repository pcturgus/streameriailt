"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, Crown, Radio, Sparkles, TrendingUp, UserPlus } from "lucide-react";
import type { SiteEvent } from "@/lib/events";
import { BadgeSticker } from "@/components/BadgeSticker";
import { BADGES } from "@/lib/badges";
import { MiniArt, useGameArt } from "@/components/GameArt";

const KIND: Record<SiteEvent["kind"], { Icon: typeof Radio; color: string }> = {
  join: { Icon: UserPlus, color: "text-emerald-300" },
  live: { Icon: Radio, color: "text-red-400" },
  badge: { Icon: Award, color: "text-amber-300" },
  rank: { Icon: TrendingUp, color: "text-sky-300" },
  top: { Icon: Crown, color: "text-amber-300" },
  newrank: { Icon: Sparkles, color: "text-fuchsia-300" },
};

function ago(iso: string | null): string {
  if (!iso) return "";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "ką tik";
  if (m < 60) return `prieš ${m} min.`;
  const h = Math.round(m / 60);
  if (h < 24) return `prieš ${h} val.`;
  return `prieš ${Math.round(h / 24)} d.`;
}

/** Besikeičianti įvykių eilutė: kas prisijungė, pradėjo transliuoti, gavo ženkliuką, pakilo reitinge */
export default function EventTicker() {
  const [events, setEvents] = useState<SiteEvent[]>([]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/events").then((r) => r.json()).then((j: { events?: SiteEvent[] }) => { if (alive && Array.isArray(j.events)) setEvents(j.events); }).catch(() => {});
    load();
    const t = setInterval(load, 120_000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  useEffect(() => {
    if (events.length < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % events.length), 4500);
    return () => clearInterval(t);
  }, [events.length, paused]);

  const artOf = useGameArt(events.map((x) => x.game));
  const e = events.length ? events[i % events.length] : null;
  return (
    <div className="relative h-7 min-w-0 flex-1 overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <AnimatePresence mode="wait" initial={false}>
        {e ? (
          <motion.a
            key={e.id}
            href={e.href}
            {...(e.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            initial={{ y: 14, opacity: 0, filter: "blur(4px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -14, opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute inset-0 flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm text-slate-300 hover:text-white"
          >
            {!e.badge && (() => { const { Icon, color } = KIND[e.kind]; return <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} aria-hidden="true" />; })()}
            {e.avatar
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={e.avatar} alt="" referrerPolicy="no-referrer" className="h-4 w-4 shrink-0 rounded-full object-cover" />
              : null}
            <span className="truncate"><b className="font-semibold text-white">{e.name}</b> {e.text}</span>
            {e.game && <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-slate-400">· <MiniArt name={e.game} src={artOf(e.game)} /><span className="truncate">{e.game}</span></span>}
            {e.badge && BADGES[e.badge] && <span className="shrink-0" title={BADGES[e.badge].name}><BadgeSticker code={e.badge} w={42} /></span>}
            {e.note && <span className="hidden shrink-0 text-slate-400 sm:inline">· {e.note}</span>}
            {e.at && <span className="shrink-0 text-[11px] text-slate-500">{ago(e.at)}</span>}
          </motion.a>
        ) : (
          <motion.span key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex items-center whitespace-nowrap text-xs sm:text-sm font-medium tracking-wide text-indigo-200">
            Visi Lietuvos streameriai vienoje vietoje
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
