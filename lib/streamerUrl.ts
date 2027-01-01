// Streamerio lango adresai: /streamer/{platforma}/{vardas}. YouTube atveju vietoje vardo – kanalo ID.
export type Plat = "TWITCH" | "KICK" | "YOUTUBE";
export type WatchTarget = { platform: Plat; key: string };
export type ChannelLike = { platform: Plat; login: string; platformId?: string | null; url?: string | null };

const SLUG: Record<Plat, string> = { TWITCH: "twitch", KICK: "kick", YOUTUBE: "youtube" };

// Kanalo raktas adrese: Twitch/Kick – prisijungimo vardas, YouTube – kanalo ID (jei žinomas), kitaip vardas
export function channelKey(ch: ChannelLike): string {
  if (ch.platform !== "YOUTUBE") return ch.login;
  return ch.platformId || ch.url?.match(/\/channel\/([\w-]+)/)?.[1] || ch.login;
}

export function streamerPath(ch: ChannelLike): string {
  return `/streamer/${SLUG[ch.platform]}/${encodeURIComponent(channelKey(ch))}`;
}

export function parseStreamerPath(path: string): WatchTarget | null {
  const m = path.match(/^\/streamer\/(twitch|kick|youtube)\/([^/?#]+)\/?$/i);
  if (!m) return null;
  try {
    return { platform: m[1].toUpperCase() as Plat, key: decodeURIComponent(m[2]) };
  } catch {
    return null;
  }
}

// Ar šis kanalas yra adrese nurodytas kanalas (palyginama ir su ID, ir su vardu)
export function isTarget(ch: ChannelLike, t: WatchTarget): boolean {
  if (ch.platform !== t.platform) return false;
  const k = t.key.toLowerCase();
  return channelKey(ch).toLowerCase() === k || ch.login.toLowerCase() === k || (ch.platformId ?? "").toLowerCase() === k;
}
