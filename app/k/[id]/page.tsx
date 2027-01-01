import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getChannelPage, getLive } from "@/lib/publicData";
import { gameArt } from "@/lib/gameArt";
import { MiniArt } from "@/components/GameArt";
import { BadgeGrid } from "@/components/BadgeSticker";
import ScheduleView from "@/components/ScheduleView";
import ViewersChart from "@/components/ViewersChart";
import ShareButton from "@/components/ShareButton";
import { vipKind } from "@/lib/vip";
import VipChip, { VipKindIcon } from "@/components/VipChip";
import { DiscordIcon, InstagramIcon, TikTokIcon, GlobeIcon } from "@/components/SocialIcons";
import { Reveal } from "@/components/ui/reveal";
import { MotionRoot, PressLink, Stagger, StaggerItem, StaggerLink } from "@/components/ui/motion";

export const revalidate = 60; // puslapis keshuojamas minutei

const PL: Record<string, { label: string; text: string }> = {
  TWITCH: { label: "Twitch", text: "text-purple-400" },
  KICK: { label: "Kick", text: "text-emerald-400" },
  YOUTUBE: { label: "YouTube", text: "text-red-400" },
};
const fmt = (n: number) => n.toLocaleString("en-US");
const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Props = { params: Promise<{ id: string }> };

// Vienas užklausos rezultatas ir metaduomenims, ir puslapiui
const getChannel = cache((id: string) => getChannelPage(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const data = await getChannel(id);
  const ch = data?.ch;
  if (!ch) return { title: "Kanalas nerastas – Streameriai.Lt" };
  const pname = PL[ch.platform].label;
  const place = data?.rank ? ` Reitinge #${data.rank.rank} iš ${data.rankTotal} transliavusių Lietuvos streamerių.` : "";
  const title = `${ch.displayName} (${pname}): statistika, klipai ir reitingas – Streameriai.Lt`;
  const description = `${ch.displayName} (${pname}): transliacijų statistika, žiūrovų grafikas, klipai ir ženkliukai.${place}`;
  // ?v=2 – kad Discord/Facebook neimtų anksčiau išsaugoto (sugedusio) paveikslėlio
  const image = { url: `/k/${id}/opengraph-image?v=2`, width: 1200, height: 630, alt: `${ch.displayName} – Streameriai.Lt` };
  return {
    title,
    alternates: { canonical: `/k/${id}` },
    description,
    openGraph: { title, description, url: `/k/${id}`, locale: "lt_LT", type: "website", siteName: "Streameriai.Lt", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function ChannelPage({ params }: Props) {
  const { id } = await params;
  const data = await getChannel(id);
  if (!data) notFound();

  const { ch, badgeInfos, stats, rank, rankTotal, clips, others } = data;
  const now = new Date();
  const vip = data.vip && new Date(data.vip.endsAt) > now ? data.vip : null;
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29));

  // 30 dienų grafikas
  const byDay = new Map(stats.map((s) => [new Date(s.date).toISOString().slice(0, 10), s.avgViewers]));
  const bars = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(from.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { label: d.toLocaleDateString("lt-LT", { month: "short", day: "numeric" }), v: byDay.get(key) ?? 0 };
  });
  const max = Math.max(1, ...bars.map((b) => b.v));
  const hours = stats.reduce((a, s) => a + s.hoursStreamed, 0);
  const peak = stats.reduce((a, s) => Math.max(a, s.peakViewers), 0);
  const live = (await getLive()).find((s) => s.channelId === id) ?? null;
  const liveArt = live?.game ? (await gameArt([live.game]).catch(() => ({} as Record<string, string | null>)))[live.game] ?? null : null;
  const pl = PL[ch.platform];

  const card = "glass-card p-4 rounded-xl";
  return (
    <MotionRoot>
    <main className="min-h-screen text-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <a href="/" className="glass-input inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-indigo-300 hover:text-white transition-colors">← Streameriai.Lt</a>

        <Reveal className="glass-panel mt-6 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          {ch.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ch.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-24 h-24 rounded-2xl object-cover border border-white/15 shadow-[0_10px_30px_-10px_rgba(124,58,237,0.7)]" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-500/40 to-violet-700/30 border border-white/15 flex items-center justify-center text-3xl font-bold text-white">{ch.displayName[0]}</div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white truncate">
              {ch.displayName} {vip && <VipChip kind={vip.kind} className="align-middle ml-1 !text-[11px] !px-2 !py-1" iconClass="w-3.5 h-3.5" />} {ch.verified && <span className="text-indigo-400 text-xl align-middle" title="Patvirtintas kanalas">✓</span>}
            </h1>
            <p className={`text-sm mt-1 ${pl.text}`}>{pl.label}{ch.followers ? ` · ${fmt(ch.followers)} sekėjų` : ""}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0 max-sm:w-full">
            <PressLink href={ch.url} target="_blank" rel="noopener noreferrer" className="shrink-0 max-sm:w-full inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 text-white text-sm font-semibold shadow-[0_10px_28px_-10px_rgba(99,102,241,0.8),inset_0_1px_0_rgba(255,255,255,0.25)]">
            Atidaryti {pl.label}
          </PressLink>
            <ShareButton title={`${ch.displayName} – Streameriai.Lt`} text={rank ? `${ch.displayName} yra #${rank.rank} Lietuvos streamerių reitinge` : `${ch.displayName} Streameriai.Lt`} className="max-sm:w-full" />
          </div>
        </Reveal>

        {others.length > 0 && (
          <Reveal className="glass-card mt-6 rounded-xl p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Šis kūrėjas transliuoja ir čia</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {others.map((o) => (
                <a key={o.id} href={`/k/${o.id}`} className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm font-semibold text-slate-100 transition-all hover:-translate-y-0.5 hover:border-indigo-400/60">
                  <span className={PL[o.platform].text}>{PL[o.platform].label}</span>
                  <span className="text-slate-300">{o.displayName}</span>
                </a>
              ))}
            </div>
          </Reveal>
        )}

        <BadgeGrid items={badgeInfos} />

        {vip && (vip.about || vip.schedule || vip.discordUrl || vip.instagramUrl || vip.tiktokUrl || vip.websiteUrl) && (
          <Reveal className="glass-card mt-6 rounded-xl !border-amber-400/25 bg-gradient-to-br from-amber-500/[0.08] to-transparent p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: vipKind(vip.kind).accent }}><VipKindIcon kind={vip.kind} className="w-4 h-4" />Apie kanalą</div>
            {vip.about && <p className="mt-2 text-sm text-slate-200 whitespace-pre-wrap break-words">{vip.about}</p>}
            {vip.schedule && <ScheduleView raw={vip.schedule} />}
            {(vip.discordUrl || vip.instagramUrl || vip.tiktokUrl || vip.websiteUrl) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {([
                  ["Discord", vip.discordUrl, <DiscordIcon key="d" className="w-4 h-4" />, "hover:border-[#5865F2]/70 hover:text-[#aab1ff]"],
                  ["Instagram", vip.instagramUrl, <InstagramIcon key="i" className="w-4 h-4" />, "hover:border-pink-400/70 hover:text-pink-300"],
                  ["TikTok", vip.tiktokUrl, <TikTokIcon key="t" className="w-4 h-4" />, "hover:border-cyan-300/70 hover:text-cyan-200"],
                  ["Svetainė", vip.websiteUrl, <GlobeIcon key="w" className="w-4 h-4" />, "hover:border-amber-300/70 hover:text-amber-200"],
                ] as const).map(([label, href, icon, hov]) =>
                  href ? (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer nofollow sponsored" className={`inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-all hover:-translate-y-0.5 ${hov}`}>
                      {icon}{label}
                    </a>
                  ) : null
                )}
              </div>
            )}
          </Reveal>
        )}

        {live && (
          <Reveal className="glass-card mt-6 p-4 rounded-xl !border-red-500/35 !bg-red-500/[0.07] flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-red-300">GYVAI DABAR · {fmt(live.viewers)} žiūrovų</div>
              <div className="text-sm text-white truncate">{live.title}</div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400"><MiniArt name={live.game} src={liveArt} /><span className="truncate">{live.game}</span></div>
            </div>
            <a href={ch.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg px-3 py-2 shadow-[0_8px_20px_-8px_rgba(239,68,68,0.8)]">Žiūrėti</a>
          </Reveal>
        )}

        <Stagger className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <StaggerItem lift className={card}><div className="text-2xl font-bold text-white">{rank ? `#${rank.rank}` : "–"}</div><div className="text-[11px] text-slate-400 mt-0.5">Reitingo vieta{rank ? ` iš ${rankTotal} transliavusių` : " · per 30 d. nestreaminta"}</div></StaggerItem>
          <StaggerItem lift className={card}><div className="text-2xl font-bold text-indigo-300">{rank ? rank.score.toFixed(1) : "–"}</div><div className="text-[11px] text-slate-400 mt-0.5">Taškai</div></StaggerItem>
          <StaggerItem lift className={card}><div className="text-2xl font-bold text-white">{rank?.avgViewers ? fmt(rank.avgViewers) : "–"}</div><div className="text-[11px] text-slate-400 mt-0.5">Vid. žiūrovai (30 d.)</div></StaggerItem>
          <StaggerItem lift className={card}><div className="text-2xl font-bold text-white">{hours ? hours.toFixed(1) : "–"}</div><div className="text-[11px] text-slate-400 mt-0.5">Valandos (30 d.){peak ? ` · pikas ${fmt(peak)}` : ""}</div></StaggerItem>
        </Stagger>

        <section className="mt-8">
          <Reveal><h2 className="text-lg font-semibold text-white mb-3">Žiūrovai per 30 dienų</h2></Reveal>
          <div className={`${card} pt-6`}>
            <ViewersChart bars={bars} max={max} />
          </div>
        </section>

        <section className="mt-8">
          <Reveal><h2 className="text-lg font-semibold text-white mb-3">Klipai</h2></Reveal>
          {clips.length === 0 ? (
            <p className="text-sm text-slate-500">Klipų kol kas nėra.</p>
          ) : (
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {clips.map((c) => (
                <StaggerLink key={c.id} href={c.platform === "TWITCH" ? `https://clips.twitch.tv/${c.platformId}` : ch.url} target="_blank" rel="noopener noreferrer" className="group glass-card block rounded-xl overflow-hidden">
                  <div className="relative aspect-video bg-white/[0.04] overflow-hidden">
                    {c.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                    <span className="absolute bottom-2 right-2 bg-black/55 backdrop-blur-md border border-white/15 text-slate-100 text-[10px] font-semibold px-2 py-0.5 rounded">{dur(c.durationSec)}</span>
                  </div>
                  <div className="p-3"><div className="text-xs font-semibold text-white line-clamp-1 group-hover:text-indigo-300">{c.title}</div><div className="text-[11px] text-slate-500 mt-1">{fmt(c.views)} peržiūrų</div></div>
                </StaggerLink>
              ))}
            </Stagger>
          )}
        </section>
      </div>
    </main>
    </MotionRoot>
  );
}
