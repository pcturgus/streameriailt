import { createHmac } from "crypto";

// Slaptas raktas, kuriuo workeris įrodo svetainei, kad gali atnaujinti kešą.
// Išvedamas iš TWITCH_CLIENT_SECRET (jį turi ir Vercel, ir GitHub), todėl naujų kintamųjų kurti nereikia.
export function refreshKey(): string | null {
  const s = process.env.TWITCH_CLIENT_SECRET?.trim();
  return s ? createHmac("sha256", s).update("streameriai-refresh-v1").digest("hex") : null;
}
