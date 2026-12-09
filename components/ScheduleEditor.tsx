"use client";

import { motion } from "framer-motion";
import { DAYS_FULL, DAYS_SHORT, type Schedule } from "@/lib/vipSchedule";

const time = "glass-input rounded-md px-2 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500 [color-scheme:dark] tabular-nums";

/** Savaitės kalendorius: įjungi dieną ir nustatai laiką */
export default function ScheduleEditor({ value, onChange }: { value: Schedule; onChange: (v: Schedule) => void }) {
  const setDay = (i: number, slot: Schedule["days"][number]) => onChange({ ...value, days: value.days.map((d, k) => (k === i ? slot : d)) });
  const first = value.days.find((d) => d);
  return (
    <div>
      <div className="space-y-1.5">
        {DAYS_FULL.map((name, i) => {
          const slot = value.days[i];
          return (
            <div key={name} className={`flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${slot ? "border-amber-400/40 bg-amber-500/[0.08]" : "border-white/[0.07] bg-white/[0.025]"}`}>
              <button
                type="button"
                role="switch"
                aria-checked={!!slot}
                aria-label={name}
                onClick={() => setDay(i, slot ? null : first ?? { from: "19:00", to: "23:00" })}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors ${slot ? "justify-end border-amber-400/60 bg-amber-500/30" : "justify-start border-white/15 bg-white/[0.06]"}`}
              >
                <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={`h-[18px] w-[18px] rounded-full ${slot ? "bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.7)]" : "bg-slate-500"}`} />
              </button>
              <span className={`w-28 text-sm ${slot ? "font-semibold text-white" : "text-slate-500"}`}>
                <span className="sm:hidden">{DAYS_SHORT[i]}</span><span className="hidden sm:inline">{name}</span>
              </span>
              {slot ? (
                <span className="flex items-center gap-1.5">
                  <input type="time" value={slot.from} onChange={(e) => setDay(i, { ...slot, from: e.target.value })} aria-label={`${name}: pradžia`} className={time} />
                  <span className="text-slate-500">–</span>
                  <input type="time" value={slot.to} onChange={(e) => setDay(i, { ...slot, to: e.target.value })} aria-label={`${name}: pabaiga`} className={time} />
                </span>
              ) : (
                <span className="text-xs text-slate-600">nestriminga</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => { const s = first ?? { from: "19:00", to: "23:00" }; onChange({ ...value, days: Array(7).fill(s) }); }} className="text-[11px] text-slate-400 hover:text-white underline underline-offset-2">Visos dienos tuo pačiu laiku</button>
        <button type="button" onClick={() => { const s = first ?? { from: "19:00", to: "23:00" }; onChange({ ...value, days: [s, s, s, s, s, null, null] }); }} className="text-[11px] text-slate-400 hover:text-white underline underline-offset-2">Darbo dienos</button>
        <button type="button" onClick={() => onChange({ ...value, days: Array(7).fill(null) })} className="text-[11px] text-slate-400 hover:text-white underline underline-offset-2">Išvalyti</button>
      </div>
      <input value={value.note} onChange={(e) => onChange({ ...value, note: e.target.value })} maxLength={120} placeholder="Pastaba (nebūtina), pvz. Laikas gali keistis" className="glass-input mt-2 w-full rounded-lg px-3 py-2 text-sm text-white focus:outline-none" />
    </div>
  );
}
