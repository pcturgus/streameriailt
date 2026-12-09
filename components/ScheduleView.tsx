"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { motion } from "framer-motion";
import { DAYS_SHORT, parseSchedule } from "@/lib/vipSchedule";

// Šiandienos diena pagal Lietuvos laiką (0 = pirmadienis). Skaičiuojama naršyklėje, nes puslapis keshuojamas.
function todayIdx(): number {
  const wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Vilnius" }).format(new Date());
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(wd);
}

export default function ScheduleView({ raw }: { raw: string }) {
  const s = parseSchedule(raw);
  const [today, setToday] = useState(-1);
  useEffect(() => setToday(todayIdx()), []);
  const any = s.days.some((d) => d);
  const t = today >= 0 ? s.days[today] : null;

  if (!any) return s.note ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-300"><Clock className="w-4 h-4 text-amber-300 shrink-0" />{s.note}</p> : null;
  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400"><Clock className="w-3.5 h-3.5 text-amber-300" />Tvarkaraštis</span>
        {today >= 0 && (t
          ? <span className="text-xs font-semibold text-emerald-300">Šiandien {t.from}–{t.to}</span>
          : <span className="text-xs text-slate-500">Šiandien netransliuoja</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {DAYS_SHORT.map((d, i) => {
          const slot = s.days[i];
          const isToday = i === today;
          return (
            <motion.div key={d} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.04 }}
              className={`rounded-lg border px-0.5 py-1.5 text-center sm:px-1 sm:py-2 ${slot ? "border-amber-400/35 bg-amber-500/[0.09]" : "border-white/[0.07] bg-white/[0.025]"} ${isToday ? "ring-2 ring-amber-300/70 shadow-[0_0_18px_rgba(252,211,77,0.25)]" : ""}`}>
              <div className={`text-[10px] font-bold uppercase sm:text-xs ${slot ? "text-amber-200" : "text-slate-500"}`}>{d}</div>
              {slot ? (
                <div className="mt-1 text-[10px] leading-tight text-white tabular-nums sm:text-xs"><div>{slot.from}</div><div className="text-slate-400">{slot.to}</div></div>
              ) : (
                <div className="mt-1 text-[10px] text-slate-700 sm:text-xs">–</div>
              )}
            </motion.div>
          );
        })}
      </div>
      {s.note && <p className="mt-2 text-xs text-slate-400">{s.note}</p>}
      <p className="mt-1 text-[10px] text-slate-600">Laikas pagal Lietuvos laiką</p>
    </div>
  );
}
