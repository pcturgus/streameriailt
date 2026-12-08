import type { PrismaClient } from "@prisma/client";

// Kiek minučių turėtų praeiti tarp paleidimų ir po kiek laiko darbą laikome „užstrigusiu“
export const JOBS: Record<string, { label: string; every: number; staleAfter: number }> = {
  twitch: { label: "Twitch sinchronizacija", every: 20, staleAfter: 65 },
  kick: { label: "Kick sinchronizacija", every: 20, staleAfter: 65 },
  youtube: { label: "YouTube sinchronizacija", every: 20, staleAfter: 65 },
  "discover-youtube": { label: "YouTube paieška", every: 120, staleAfter: 400 },
  clips: { label: "Klipai", every: 60, staleAfter: 200 },
  ranking: { label: "Reitingas", every: 60, staleAfter: 200 },
  badges: { label: "Ženkliukai", every: 60, staleAfter: 200 },
  expire: { label: "Neaktyvių kanalų šalinimas", every: 60, staleAfter: 200 },
};

// Fono darbas pasako, kad jis pasileido (ok = pavyko). Niekada nemeta klaidos.
export async function reportRun(prisma: PrismaClient, job: string, ok: boolean, note?: string) {
  try {
    const now = new Date();
    const err = ok ? null : (note ?? "klaida").slice(0, 500);
    await prisma.syncStatus.upsert({
      where: { job },
      create: { job, lastRunAt: now, lastOkAt: ok ? now : null, lastError: err, note: ok ? (note ?? null) : null },
      update: { lastRunAt: now, ...(ok ? { lastOkAt: now, note: note ?? null } : {}), lastError: err },
    });
  } catch {
    /* būsenos įrašymas neprivalomas */
  }
}

export type Health = {
  job: string; label: string; status: "ok" | "stale" | "error" | "never";
  lastRunAt: Date | null; lastOkAt: Date | null; lastError: string | null; note: string | null; every: number;
};

export function evaluateHealth(rows: { job: string; lastRunAt: Date; lastOkAt: Date | null; lastError: string | null; note: string | null }[]): Health[] {
  const now = Date.now();
  return Object.entries(JOBS).map(([job, cfg]) => {
    const r = rows.find((x) => x.job === job);
    if (!r) return { job, label: cfg.label, status: "never", lastRunAt: null, lastOkAt: null, lastError: null, note: null, every: cfg.every };
    const age = (now - r.lastRunAt.getTime()) / 60_000;
    const status: Health["status"] = age > cfg.staleAfter ? "stale" : r.lastError ? "error" : "ok";
    return { job, label: cfg.label, status, lastRunAt: r.lastRunAt, lastOkAt: r.lastOkAt, lastError: r.lastError, note: r.note, every: cfg.every };
  });
}
