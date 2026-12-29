import type { PrismaClient } from "@prisma/client";
import { creatorId } from "./identity";

// Vieši skelbimai į Discord (savaitės ir mėnesio TOP, nauji ženkliukai, rekordai, mėnesio klipas).
// Naudoja ATSKIRĄ webhook (DISCORD_ANNOUNCE_WEBHOOK_URL), kad nesimaišytų su administratoriaus pranešimais.
// Nenustatytas webhook = nieko nesiunčiama (pvz. paleidus vietiniame kompiuteryje). Niekada nemeta klaidos.

export const SITE = "https://streameriai.lt";

export type Embed = {
  title: string;
  description?: string;
  color?: number;
  url?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: string;
  thumbnail?: string; // mažas paveikslėlis dešinėje (kanalo avataras)
  image?: string; // didelis paveikslėlis apačioje (pvz. klipo miniatiūra)
};

export const announceEnabled = () => !!process.env.DISCORD_ANNOUNCE_WEBHOOK_URL;

export async function announce(embed: Embed | Embed[], content?: string): Promise<boolean> {
  const url = process.env.DISCORD_ANNOUNCE_WEBHOOK_URL;
  if (!url) return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Streameriai.Lt",
        content: content?.slice(0, 1800),
        embeds: (Array.isArray(embed) ? embed : [embed]).slice(0, 10).map((e) => ({
          title: e.title.slice(0, 250),
          description: e.description?.slice(0, 3800),
          color: e.color ?? 0x7c3aed,
          url: e.url,
          fields: e.fields?.slice(0, 10).map((f) => ({ name: f.name.slice(0, 250), value: f.value.slice(0, 1000), inline: f.inline })),
          footer: e.footer ? { text: e.footer } : undefined,
          thumbnail: e.thumbnail?.startsWith("https://") ? { url: e.thumbnail } : undefined,
          image: e.image?.startsWith("https://") ? { url: e.image } : undefined,
        })),
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(8000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Tas pats skelbimas siunčiamas tik kartą (raktas saugomas BadgeRun lentelėje su priešdėliu „ann:“). Raktas įrašomas tik po sėkmingo išsiuntimo.
export async function announceOnce(prisma: PrismaClient, key: string, embed: Embed | Embed[], content?: string): Promise<boolean> {
  const id = `ann:${key}`.slice(0, 190);
  try {
    if (await prisma.badgeRun.findUnique({ where: { period: id } })) return false;
    if (!(await announce(embed, content))) return false;
    await prisma.badgeRun.create({ data: { period: id } });
    return true;
  } catch (e) {
    console.error("Discord skelbimo klaida (nekenkia pagrindiniam darbui):", e);
    return false;
  }
}

// Kūrėjo raktas -> rodomas vardas ir kanalo nuoroda svetainėje
export type CreatorInfo = { name: string; url: string; avatar?: string };
export async function creatorInfo(prisma: PrismaClient): Promise<Map<string, CreatorInfo>> {
  const chs = await prisma.channel.findMany({ where: { status: "APPROVED" }, select: { id: true, login: true, displayName: true, mergeKey: true, avatarUrl: true }, orderBy: { createdAt: "asc" } });
  const m = new Map<string, CreatorInfo>();
  for (const c of chs) {
    const k = creatorId(c);
    const cur = m.get(k);
    if (!cur) m.set(k, { name: c.displayName, url: `${SITE}/k/${c.id}`, avatar: c.avatarUrl ?? undefined });
    else if (!cur.avatar && c.avatarUrl) cur.avatar = c.avatarUrl; // jei pirmas kanalas be avataro, imamas kitos platformos
  }
  return m;
}

export const nameLink = (i?: { name: string; url: string }, fallback = "?") => (i ? `[${i.name}](${i.url})` : fallback);
export const MEDAL = ["🥇", "🥈", "🥉"];
