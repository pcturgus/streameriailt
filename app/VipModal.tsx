"use client";

import { motion } from "framer-motion";
import { Crown, Radio, MessageSquare, Sparkles, Film, CalendarDays, PanelRight, Megaphone } from "lucide-react";
import { DiscordIcon, InstagramIcon, TikTokIcon, GlobeIcon } from "@/components/SocialIcons";
import { BOOST_PRICE_DAY_EUR, BOOST_PRICE_WEEK_EUR } from "@/lib/vip";
import { DAYS_SHORT } from "@/lib/vipSchedule";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export const VIP_PRICE_EUR = 15; // mėnesio kaina; keisti čia

export default function VipModal({ open, onClose, discordUrl }: { open: boolean; onClose: () => void; discordUrl: string }) {
  // shadcn/ui dialogas (Radix): pats užrakina slinkimą, tvarko Escape ir fokusą
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg md:max-w-4xl p-0 !border-amber-400/30 shadow-[0_0_60px_rgba(251,191,36,0.14),0_30px_80px_-20px_rgba(0,0,0,0.85)]">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-amber-500/15 blur-[80px]" />
        <div className="relative p-4 sm:p-5">
          <div className="vm-crown flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
            <Crown className="h-6 w-6" />
          </div>
          <DialogTitle className="mt-3 text-xl font-extrabold">Tapkite VIP rėmėju</DialogTitle>
          <DialogDescription className="text-sm">Jūsų kanalas matomas pirmame ekrane kiekvienam svetainės lankytojui.</DialogDescription>

          <div className="md:mt-1 md:grid md:grid-cols-[1.45fr_1fr] md:items-start md:gap-6">
          <div>
          <h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-amber-300">Ką gaunate</h3>
          <motion.ul className="mt-2 space-y-2" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } } }}>
            <motion.li variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] } } }} className="glass-card flex gap-3 rounded-xl p-2.5">
              <Radio className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">Vieta banerio VIP bloke</p>
                <p className="mt-0.5 text-xs text-slate-400">Jūsų kanalas rodomas pagrindiniame baneryje ir keičiasi su kitais rėmėjais kas 10 sekundžių. Kai transliuojate, rodoma LIVE būsena, pavadinimas, žaidimas ir žiūrovų skaičius.</p>
              </div>
            </motion.li>
            <motion.li variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] } } }} className="glass-card flex gap-3 rounded-xl p-2.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">Išskirta kortelė transliacijų sąraše</p>
                <p className="mt-0.5 text-xs text-slate-400">Kai transliuojate, jūsų kortelė turi judantį auksinį rėmelį ir VIP ženkliuką, todėl ją pastebi tarp visų kitų.</p>
              </div>
            </motion.li>
            <motion.li variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] } } }} className="glass-card flex gap-3 rounded-xl p-2.5">
              <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white">Kanalo vizitinė kortelė</p>
                <p className="mt-0.5 text-xs text-slate-400">Jūsų kanalo puslapyje rodomas aprašymas, savaitės tvarkaraštis kalendoriaus pavidalu ir nuorodos į jūsų tinklus. Viską galite keisti patys, kada tik norite.</p>
                <div className="mt-2 grid grid-cols-7 gap-1" aria-hidden="true">
                  {DAYS_SHORT.map((d, i) => (
                    <div key={d} className={`rounded-md border py-1 text-center text-[9px] font-bold ${[0, 2, 3, 4, 5].includes(i) ? "border-amber-400/35 bg-amber-500/10 text-amber-200" : "border-white/[0.07] bg-white/[0.03] text-slate-600"}`}>{d}</div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5" aria-hidden="true">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#5865F2]/40 bg-[#5865F2]/10 px-2 py-1 text-[10px] font-semibold text-[#aab1ff]"><DiscordIcon className="h-3 w-3" />Discord</span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-pink-400/40 bg-pink-500/10 px-2 py-1 text-[10px] font-semibold text-pink-300"><InstagramIcon className="h-3 w-3" />Instagram</span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-cyan-300/40 bg-cyan-400/10 px-2 py-1 text-[10px] font-semibold text-cyan-200"><TikTokIcon className="h-3 w-3" />TikTok</span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/40 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-200"><GlobeIcon className="h-3 w-3" />Svetainė</span>
                </div>
              </div>
            </motion.li>
            <motion.li variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] } } }} className="glass-card flex gap-3 rounded-xl p-2.5">
              <PanelRight className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">Rėmėjo blokas streamerio lange</p>
                <p className="mt-0.5 text-xs text-slate-400">Kai žiūrovai atidaro jūsų transliaciją svetainėje, po grotuvu rodomas jūsų blokas su aprašymu ir nuorodomis į Discord, Instagram, TikTok ar svetainę.</p>
              </div>
            </motion.li>
            <motion.li variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] } } }} className="glass-card flex gap-3 rounded-xl p-2.5">
              <Film className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">Visi jūsų klipai</p>
                <p className="mt-0.5 text-xs text-slate-400">Klipų skiltyje iš jūsų kanalo rodomi visi klipai, o ne tik du, kaip kitiems.</p>
              </div>
            </motion.li>
          </motion.ul>
          </div>

          <div>
          <div className="vm-price relative mt-4 flex items-end justify-between gap-3 overflow-hidden rounded-xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4">
            <span aria-hidden="true" className="vm-shine pointer-events-none absolute inset-y-0 left-0 w-1/3" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">Kaina</div>
              <div className="mt-0.5 text-3xl font-extrabold text-white tabular-nums">{VIP_PRICE_EUR} €<span className="ml-1 text-sm font-semibold text-slate-400">/ mėnesiui</span></div>
            </div>
            <p className="max-w-[11rem] text-right text-[11px] leading-snug text-slate-400">Atsiskaitymo būdą aptarsime pokalbyje, kai susisieksite.</p>
          </div>

          <div className="mt-3 rounded-xl border border-sky-400/25 bg-sky-500/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300"><Megaphone className="h-4 w-4" />Tik kanalo pakėlimas</div>
            <p className="mt-1.5 text-xs leading-snug text-slate-400">Be VIP: kai transliuojate, jūsų kortelė rodoma transliacijų sąrašo pradžioje su žyma „Reklama“ pasirinktą laiką.</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-white tabular-nums">
              <span className="text-xl font-extrabold">{BOOST_PRICE_DAY_EUR} €<span className="ml-1 text-xs font-semibold text-slate-400">/ diena</span></span>
              <span className="text-xl font-extrabold">{BOOST_PRICE_WEEK_EUR} €<span className="ml-1 text-xs font-semibold text-slate-400">/ savaitė</span></span>
            </div>
          </div>

          <h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-amber-300">Kaip tai vyksta</h3>
          <ol className="mt-2 space-y-1.5 text-sm text-slate-300">
            <li><span className="mr-2 font-bold text-amber-300">1.</span>Parašote mums žinutę.</li>
            <li><span className="mr-2 font-bold text-amber-300">2.</span>Aptariame kainą, atsiskaitymą ir terminą.</li>
            <li><span className="mr-2 font-bold text-amber-300">3.</span>Sutarus aktyvuojame jūsų VIP vietą ar pakėlimą.</li>
          </ol>

          <div className="mt-5 flex flex-col gap-2">
            <a href="/kontaktai?tema=vip" className="vm-cta relative overflow-hidden inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-black transition-all hover:brightness-110">
              <span aria-hidden="true" className="vm-shine vm-shine-fast pointer-events-none absolute inset-y-0 left-0 w-1/3" /><MessageSquare className="relative h-4 w-4" /><span className="relative">Parašyti administratoriui</span>
            </a>
            <a href={discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10">
              <DiscordIcon className="mr-2 h-4 w-4" />Discord
            </a>
          </div>
          </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-slate-500">Rašyti per svetainę gali prisijungę vartotojai. Atsakymą matysite puslapyje Kontaktai.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
