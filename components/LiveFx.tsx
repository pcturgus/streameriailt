"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { MiniArt, useGameArt } from "@/components/GameArt";

/** Skaičius, kuris pasikeitus švelniai „persivynioja“: didėjant įslenka iš apačios, mažėjant – iš viršaus */
export function RollingNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const prev = useRef(value);
  const dir = value >= prev.current ? 1 : -1;
  useEffect(() => { prev.current = value; }, [value]);
  return (
    <span className="relative inline-flex overflow-hidden tabular-nums" style={{ height: "1.2em", lineHeight: "1.2em" }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: `${dir * 100}%`, opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: `${-dir * 100}%`, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="inline-block"
        >
          {format(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Kortelės trumpas sušvytėjimas, kai pasikeičia reikšmė (pirmą kartą nešviečia). Žalia – daugėja, rausva – mažėja. */
export function CardFlash({ value }: { value: number }) {
  const first = useRef(true);
  const prev = useRef(value);
  const [flash, setFlash] = useState<{ id: number; up: boolean } | null>(null);
  useEffect(() => {
    if (first.current) { first.current = false; prev.current = value; return; }
    if (value === prev.current) return;
    setFlash({ id: Date.now(), up: value > prev.current });
    prev.current = value;
  }, [value]);
  return (
    <AnimatePresence>
      {flash && (
        <motion.span
          key={flash.id}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[6] rounded-[inherit]"
          style={{ boxShadow: `inset 0 0 0 2px ${flash.up ? "rgba(52,211,153,0.9)" : "rgba(251,113,133,0.8)"}, inset 0 0 40px ${flash.up ? "rgba(52,211,153,0.35)" : "rgba(251,113,133,0.3)"}` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.6, times: [0, 0.2, 1], ease: "easeOut" }}
          onAnimationComplete={() => setFlash((f) => (f?.id === flash.id ? null : f))}
        />
      )}
    </AnimatePresence>
  );
}

export type ToastStream = { key: string; name: string; avatar: string | null; url: string; game: string; platform: "TWITCH" | "KICK" | "YOUTUBE" };
const PCOL = { TWITCH: "#9146FF", KICK: "#53FC18", YOUTUBE: "#FF0000" } as const;
const PNAME = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" } as const;

/** „Naujas streamas!“ pranešimai kampe. Pirmas duomenų įkėlimas pranešimų nesukuria – tik vėliau atsiradę kanalai. */
export function NewStreamToasts({ streams, ready }: { streams: ToastStream[]; ready: boolean }) {
  const known = useRef<Set<string> | null>(null);
  const [toasts, setToasts] = useState<ToastStream[]>([]);
  const artOf = useGameArt(toasts.map((t) => t.game));
  const keys = streams.map((s) => s.key).join("|");

  useEffect(() => {
    if (!ready) return;
    if (known.current === null) { known.current = new Set(streams.map((s) => s.key)); return; }
    const fresh = streams.filter((s) => !known.current!.has(s.key));
    for (const s of streams) known.current.add(s.key);
    if (fresh.length) setToasts((t) => [...fresh.slice(0, 3), ...t].slice(0, 3));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, ready]);

  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((x) => x.slice(0, -1)), 7000);
    return () => clearTimeout(t);
  }, [toasts]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((s) => (
          <motion.a
            key={s.key}
            layout
            href={s.url} target="_blank" rel="noopener noreferrer"
            initial={{ opacity: 0, x: 120, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 120, scale: 0.9, transition: { duration: 0.25 } }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            whileHover={{ scale: 1.02 }}
            className="glass-panel pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-2xl p-3 pr-9"
          >
            <span className="relative shrink-0">
              {s.avatar
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={s.avatar} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px #0b0820, 0 0 0 4px #ff2950` }} />
                : <span className="grid h-11 w-11 place-items-center rounded-full bg-indigo-500/30 text-sm font-bold text-white" style={{ boxShadow: `0 0 0 2px #0b0820, 0 0 0 4px #ff2950` }}>{s.name[0]}</span>}
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-red-600 px-1 text-[8px] font-extrabold leading-tight text-white">LIVE</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-300">Naujas streamas!</span>
              <span className="block truncate text-sm font-semibold text-white">{s.name}</span>
              <span className="block truncate text-xs text-slate-400"><span style={{ color: PCOL[s.platform] }}>{PNAME[s.platform]}</span>{s.game ? <> · <span className="inline-flex translate-y-[5px] items-center gap-1.5"><MiniArt name={s.game} src={artOf(s.game)} />{s.game}</span></> : null}</span>
            </span>
            <button
              type="button" aria-label="Uždaryti"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setToasts((t) => t.filter((x) => x.key !== s.key)); }}
              className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <motion.span aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-emerald-400 to-cyan-400" initial={{ width: "100%" }} animate={{ width: "0%" }} transition={{ duration: 7, ease: "linear" }} />
          </motion.a>
        ))}
      </AnimatePresence>
    </div>
  );
}
