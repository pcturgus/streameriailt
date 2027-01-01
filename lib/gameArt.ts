import { unstable_cache } from "next/cache";

// Žaidimų viršeliai kategorijų plytelėms. Ieškoma pagal pavadinimą, ne pagal platformą:
//   1) Twitch (helix/games) – turi beveik visų žaidimų katalogą, tinka ir Kick/YouTube streamams;
//   2) Kick (public/v1/categories) – jo savos kategorijos (pvz. „Slots & Casino“), kurių Twitch neturi;
//   3) nieko neradus kešuojamas null – svetainė rodo spalvotą plytelę su emoji.
// Kiekvienas pavadinimas kešuojamas savaitei, todėl API kviečiami tik naujam žaidimui.

const ART_W = 144;
const ART_H = 192;
const WEEK = 7 * 24 * 3600;

let token = "";
let tokenExp = 0;
let kickToken = "";
let kickTokenExp = 0;

async function twitchToken(): Promise<string> {
  if (token && Date.now() < tokenExp) return token;
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.TWITCH_CLIENT_ID ?? "",
      client_secret: process.env.TWITCH_CLIENT_SECRET ?? "",
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`twitch token ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in?: number };
  token = j.access_token;
  tokenExp = Date.now() + ((j.expires_in ?? 3600) - 300) * 1000;
  return token;
}

async function getKickToken(): Promise<string> {
  if (kickToken && Date.now() < kickTokenExp) return kickToken;
  const r = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.KICK_CLIENT_ID ?? "",
      client_secret: process.env.KICK_CLIENT_SECRET ?? "",
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`kick token ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in?: number };
  kickToken = j.access_token;
  kickTokenExp = Date.now() + ((j.expires_in ?? 3600) - 300) * 1000;
  return kickToken;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");

async function kickArt(name: string): Promise<string | null> {
  if (!process.env.KICK_CLIENT_ID) return null;
  const r = await fetch(`https://api.kick.com/public/v1/categories?q=${encodeURIComponent(name)}`, {
    headers: { Authorization: `Bearer ${await getKickToken()}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (r.status === 401) kickTokenExp = 0;
  // 400/404 – Kick tokio žaidimo neturi arba nepriima užklausos: laikome „nerasta“ (kešuojama)
  if (r.status === 400 || r.status === 404) return null;
  if (!r.ok) throw new Error(`kick categories ${r.status}`);
  const j = (await r.json()) as { data?: { name?: string; thumbnail?: string | null }[] };
  const list = (j.data ?? []).filter((c) => c.thumbnail);
  // imame tik tikslų atitikmenį (be skyrybos ir raidžių dydžio), kad neparodytume svetimo žaidimo
  const hit = list.find((c) => c.name && norm(c.name) === norm(name));
  return hit?.thumbnail ?? null;
}

async function fetchArt(name: string): Promise<string | null> {
  const tw = await twitchArt(name);
  if (tw) return tw;
  return kickArt(name);
}

async function twitchArt(name: string): Promise<string | null> {
  if (!process.env.TWITCH_CLIENT_ID) return null;
  const r = await fetch(`https://api.twitch.tv/helix/games?name=${encodeURIComponent(name)}`, {
    headers: { Authorization: `Bearer ${await twitchToken()}`, "Client-Id": process.env.TWITCH_CLIENT_ID ?? "" },
    cache: "no-store",
  });
  if (r.status === 401) tokenExp = 0;
  // klaidos atveju metame klaidą, kad nekešuotume laikinos nesėkmės kaip „nėra viršelio“
  if (!r.ok) throw new Error(`helix games ${r.status}`);
  const j = (await r.json()) as { data?: { box_art_url?: string }[] };
  const url = j.data?.[0]?.box_art_url;
  return url ? url.replace("{width}", String(ART_W)).replace("{height}", String(ART_H)) : null;
}

const cachedArt = unstable_cache(async (name: string) => fetchArt(name), ["game-art-v2"], { revalidate: WEEK, tags: ["game-art"] });

/** Grąžina { pavadinimas: viršelio URL | null } */
export async function gameArt(names: string[]): Promise<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  if (!process.env.TWITCH_CLIENT_ID && !process.env.KICK_CLIENT_ID) return out;
  await Promise.all(
    names.map(async (n) => {
      try {
        out[n] = await cachedArt(n);
      } catch {
        /* laikina klaida – šį kartą be viršelio, kitą kartą bandys vėl */
      }
    })
  );
  return out;
}
