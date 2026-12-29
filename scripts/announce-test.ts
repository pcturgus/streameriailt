import { announce, announceEnabled, SITE } from "../lib/announce";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

// Išsiunčia bandomąjį skelbimą, kad patikrintum, ar webhook veikia: npm run announce:test
async function main() {
  if (!announceEnabled()) {
    console.log("Nenustatytas DISCORD_ANNOUNCE_WEBHOOK_URL (įrašyk į .env arba GitHub Secrets).");
    return;
  }
  const ok = await announce({ title: "✅ Bandomasis skelbimas", description: "Jei matai šią žinutę, Streameriai.Lt skelbimai į Discord veikia.", color: 0x23a559, url: SITE });
  console.log(ok ? "Išsiųsta." : "Nepavyko išsiųsti (patikrink webhook adresą).");
}
main();
