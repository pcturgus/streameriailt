// VIP savaitės tvarkaraštis. Saugomas kaip JSON tekstas VipSponsor.schedule lauke (naujos migracijos nereikia).
// Senesnis paprastas tekstas laikomas pastaba.
export type Slot = { from: string; to: string };
export type Schedule = { days: (Slot | null)[]; note: string };

export const DAYS_FULL = ["Pirmadienis", "Antradienis", "Trečiadienis", "Ketvirtadienis", "Penktadienis", "Šeštadienis", "Sekmadienis"];
export const DAYS_SHORT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const empty = (): Schedule => ({ days: Array(7).fill(null), note: "" });

export function parseSchedule(raw: string | null | undefined): Schedule {
  if (!raw) return empty();
  const t = raw.trim();
  if (!t.startsWith("{")) return { days: Array(7).fill(null), note: t.slice(0, 120) };
  try {
    const j = JSON.parse(t) as { d?: unknown; note?: unknown };
    const days: (Slot | null)[] = Array(7).fill(null);
    if (Array.isArray(j.d)) {
      for (let i = 0; i < 7; i++) {
        const s = j.d[i] as { from?: unknown; to?: unknown } | null | undefined;
        if (s && typeof s.from === "string" && typeof s.to === "string" && TIME.test(s.from) && TIME.test(s.to)) days[i] = { from: s.from, to: s.to };
      }
    }
    return { days, note: typeof j.note === "string" ? j.note.slice(0, 120) : "" };
  } catch {
    return empty();
  }
}

export function serializeSchedule(s: Schedule): string | null {
  const days = s.days.slice(0, 7).map((d) => (d && TIME.test(d.from) && TIME.test(d.to) ? d : null));
  const note = s.note.trim().slice(0, 120);
  if (!note && days.every((d) => !d)) return null;
  return JSON.stringify({ d: days, note });
}

/** Serverio pusėje: priima kliento tekstą, grąžina sutvarkytą JSON tekstą arba null */
export function normalizeSchedule(raw: unknown): string | null {
  return typeof raw === "string" ? serializeSchedule(parseSchedule(raw)) : null;
}
