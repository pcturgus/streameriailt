import { refreshKey } from "../lib/refreshKey";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

// Po sinchronizacijos: išvalome svetainės kešą ir iškart jį užpildome, kol Neon bazė dar nemiega.
const SITE = (process.env.SITE_URL || "https://streameriailt.vercel.app").replace(/\/$/, "");
// _=... apeina CDN, kad užklausa tikrai pasiektų svetainę
const WARM = ["/api/streams/live", "/api/leaderboard?tab=main", "/api/leaderboard?tab=rising", "/api/leaderboard?tab=new", "/api/clips", "/api/vip"];

async function main() {
  const key = refreshKey();
  if (!key) throw new Error("Trūksta TWITCH_CLIENT_SECRET");
  const r = await fetch(`${SITE}/api/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`${SITE}/api/refresh grąžino ${r.status}`);
  for (const p of WARM) {
    const w = await fetch(`${SITE}${p}${p.includes("?") ? "&" : "?"}_=${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
    if (!w.ok) console.warn(`  ! ${p}: ${w.status}`);
  }
  console.log("Svetainės kešas atnaujintas");
}

// Nesėkmė nestabdo workerio: kešas vis tiek atsinaujins pats per 30 min.
main().catch((e) => console.log(`::warning::Svetainės kešo atnaujinti nepavyko: ${(e as Error).message}`));
