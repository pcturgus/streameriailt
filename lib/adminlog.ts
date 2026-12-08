import { after } from "next/server";
import { prisma } from "@/lib/db";
import { notifyDiscord } from "@/lib/discord";
import { refreshPublic } from "@/lib/publicData";

// Įrašo administratoriaus veiksmą į žurnalą (klaida niekada nestabdo paties veiksmo).
// alert = true: jautrus veiksmas (ištrynimas, blokavimas) – papildomai pranešama į Discord.
export async function logAdmin(admin: { id: string; displayName: string }, action: string, target: string, alert = false) {
  try {
    await prisma.adminLog.create({
      data: { adminId: admin.id, adminName: admin.displayName, action, target: target.slice(0, 300) },
    });
  } catch {
    /* žurnalas neprivalomas */
  }
  try {
    refreshPublic(true); // admin pakeitimas iškart matomas svetainėje
  } catch {
    /* ne užklausos kontekste */
  }
  if (alert) {
    try {
      after(() => notifyDiscord(`🛡️ Admin (${admin.displayName}): **${action}**\n${target.slice(0, 300)}`));
    } catch {
      /* ne užklausos kontekste */
    }
  }
}
