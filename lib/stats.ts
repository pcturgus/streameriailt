// Bendra dienos statistikos logika Twitch / Kick / YouTube sinchronizacijoms

const GAP_CAP_MS = 40 * 60_000; // įprastas tarpas tarp patikrinimų (workeris leidžiamas kas 20 min.)
const NEW_STREAM_MS = 30 * 60_000; // transliacija prasidėjo tarp patikrinimų – įskaitome tikrą laiką nuo pradžios
const SESSION_GAP_CAP_MS = 3 * 3_600_000; // ta pati transliacija, bet workeris kurį laiką nedirbo – laiką vis tiek įskaitome
const FIRST_SEEN_CREDIT_H = 5 / 60; // pirmo pastebėjimo kreditas

// Kiek transliacijos valandų pridėti nuo praėjusio patikrinimo
export function hoursSince(
  prev: { isLive: boolean; updatedAt: Date; startedAt: Date | null } | null,
  nowMs: number,
  newStartedAt: Date | null
): number {
  if (prev?.isLive) {
    const d = nowMs - prev.updatedAt.getTime();
    if (d >= 0 && d <= GAP_CAP_MS) return d / 3_600_000;
    const sameSession = !!prev.startedAt && !!newStartedAt && prev.startedAt.getTime() === newStartedAt.getTime();
    if (sameSession && d > GAP_CAP_MS && d <= SESSION_GAP_CAP_MS) return d / 3_600_000;
  }
  if (newStartedAt) {
    const age = nowMs - newStartedAt.getTime();
    if (age >= 0 && age <= NEW_STREAM_MS) return Math.max(age / 3_600_000, FIRST_SEEN_CREDIT_H);
  }
  return FIRST_SEEN_CREDIT_H;
}

// Naujos dienos statistikos reikšmės: tikras laiko svertinis vidurkis (žiūrovai × valandos / valandos)
export function nextDayStat(
  prev: { avgViewers: number; peakViewers: number; hoursStreamed: number; viewerHours: number } | null,
  viewers: number,
  addHours: number
) {
  const prevHours = prev?.hoursStreamed ?? 0;
  // senos dienos (iki šio atnaujinimo) neturi viewerHours – atkuriame iš vidurkio
  const prevVH = prev ? (prev.viewerHours > 0 ? prev.viewerHours : prev.avgViewers * prev.hoursStreamed) : 0;
  const hoursStreamed = prevHours + addHours;
  const viewerHours = prevVH + viewers * addHours;
  return {
    hoursStreamed,
    viewerHours,
    avgViewers: hoursStreamed > 0 ? Math.round(viewerHours / hoursStreamed) : viewers,
    peakViewers: Math.max(prev?.peakViewers ?? 0, viewers),
  };
}
