import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile();
} catch {
  /* .env nerastas */
}

const prisma = new PrismaClient();

// Pašalina YouTube kanalus, kurie transliuoja NE žaidimų turinį (TV, kameros, politika ir pan.).
//   npm run cleanup:youtube            -> tik parodo, ką pašalintų
//   npm run cleanup:youtube -- --apply -> pašalina (statusas „Pašalintas“, vėliau galima aktyvuoti admin skydelyje)
// Neliečiami kanalai, kuriuos valdo prisijungęs savininkas.
async function main() {
  const apply = process.argv.includes("--apply");
  const rows = await prisma.channel.findMany({
    where: {
      platform: "YOUTUBE",
      status: "APPROVED",
      ownerId: null,
      NOT: { platformId: { startsWith: "seed-" } },
      live: { is: { category: { not: "gaming" } } },
    },
    select: { id: true, displayName: true, url: true, live: { select: { game: true, category: true } } },
  });

  console.log(`\nNe žaidimų YouTube kanalai (${rows.length}):`);
  for (const r of rows) console.log(`  - ${r.displayName} (${r.live?.game ?? "?"}) ${r.url}`);

  if (!rows.length) {
    console.log("Nėra ką šalinti.\n");
  } else if (!apply) {
    console.log("\nNieko nepakeista. Kad pašalintumėte, paleiskite: npm run cleanup:youtube -- --apply\n");
  } else {
    const ids = rows.map((r) => r.id);
    await prisma.channel.updateMany({ where: { id: { in: ids } }, data: { status: "EXPIRED", removedReason: "CLEANUP", removedAt: new Date() } });
    await prisma.liveStream.updateMany({ where: { channelId: { in: ids } }, data: { isLive: false, viewers: 0 } });
    console.log(`\nPašalinta: ${rows.length}\n`);
  }
  await prisma.$disconnect();
}
main();
