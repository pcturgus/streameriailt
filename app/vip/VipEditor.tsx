"use client";

import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import ScheduleEditor from "@/components/ScheduleEditor";
import { DiscordIcon, InstagramIcon, TikTokIcon, GlobeIcon } from "@/components/SocialIcons";
import { parseSchedule, serializeSchedule } from "@/lib/vipSchedule";

type Vip = {
  id: string; platform: string; displayName: string; endsAt: string;
  about: string | null; schedule: string | null; discordUrl: string | null; instagramUrl: string | null; tiktokUrl: string | null; websiteUrl: string | null;
};
const PL: Record<string, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };
const field = "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500";

function Card({ v }: { v: Vip }) {
  const [sched, setSched] = useState(parseSchedule(v.schedule));
  const [f, setF] = useState({ about: v.about ?? "", discordUrl: v.discordUrl ?? "", instagramUrl: v.instagramUrl ?? "", tiktokUrl: v.tiktokUrl ?? "", websiteUrl: v.websiteUrl ?? "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setMsg(null); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/vip/mine", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: v.id, profile: { ...f, schedule: serializeSchedule(sched) ?? "" } }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      setMsg(r.ok ? { ok: true, text: "Išsaugota. Kanalo puslapyje pakeitimai atsinaujins per minutę." } : { ok: false, text: j.error ?? "Nepavyko išsaugoti" });
    } catch {
      setMsg({ ok: false, text: "Nepavyko pasiekti serverio" });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="rounded-xl bg-slate-900/60 border border-amber-400/25 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Crown className="w-4 h-4 text-amber-300" />
        <span className="text-sm font-semibold text-white">{v.displayName}</span>
        <span className="text-xs text-slate-500">{PL[v.platform] ?? v.platform} · VIP iki {new Date(v.endsAt).toLocaleDateString("lt-LT")}</span>
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1.5">Apie kanalą</label>
        <textarea value={f.about} onChange={set("about")} rows={4} maxLength={600} placeholder="Trumpai papasakokite apie savo kanalą" className={field} />
        <div className="text-right text-[11px] text-slate-500 mt-1 tabular-nums">{f.about.length} / 600</div>
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1.5">Transliacijų tvarkaraštis (Lietuvos laiku)</label>
        <ScheduleEditor value={sched} onChange={setSched} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {([["discordUrl", "Discord", <DiscordIcon key="d" />], ["instagramUrl", "Instagram", <InstagramIcon key="i" />], ["tiktokUrl", "TikTok", <TikTokIcon key="t" />], ["websiteUrl", "Svetainė", <GlobeIcon key="w" />]] as const).map(([k, label, icon]) => (
          <div key={k}>
            <label className="flex items-center gap-1.5 text-xs text-slate-400 mb-1.5">{icon}{label}</label>
            <input value={f[k]} onChange={set(k)} placeholder="https://..." className={field} />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button disabled={busy} className="px-4 py-2 rounded-lg bg-amber-500 text-black text-sm font-bold hover:brightness-110 disabled:opacity-50">{busy ? "Saugoma..." : "Išsaugoti"}</button>
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</span>}
      </div>
    </form>
  );
}

export default function VipEditor() {
  const [items, setItems] = useState<Vip[] | null>(null);
  useEffect(() => {
    fetch("/api/vip/mine", { cache: "no-store" }).then((r) => r.json()).then((j: { items?: Vip[] }) => setItems(j.items ?? [])).catch(() => setItems([]));
  }, []);
  if (!items) return <p className="text-sm text-slate-500">Kraunama...</p>;
  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-5">
        <p className="text-sm text-slate-300">Jūsų paskyrai priskirtų aktyvių VIP kanalų nerasta.</p>
        <p className="text-xs text-slate-500 mt-2">Jei esate VIP rėmėjas, bet kortelės nematote, parašykite mums ir sutvarkysime.</p>
        <a href="/kontaktai?tema=vip" className="inline-block mt-4 text-xs text-indigo-300 hover:text-indigo-200 underline underline-offset-2">Parašyti administratoriui</a>
      </div>
    );
  }
  return <div className="space-y-4">{items.map((v) => <Card key={v.id} v={v} />)}</div>;
}
