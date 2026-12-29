// Ženkliukų taisyklės, kurias naudoja ir skyrimo skriptas (scripts/award-badges.ts), ir admin „Kūrėjai“ skiltis.
export const STREAK_STEPS: [number, string][] = [[7, "streak7"], [14, "streak14"], [30, "streak30"], [100, "streak100"]];
export const ACTIVE_DAY_HOURS = 1; // diena serijai skaičiuojama, jei transliuota bent tiek valandų
export const VETERAN_DAYS = 180;
export const STAT_DAYS = 130; // kiek dienų istorijos skaitome (serijai iki 100 d.)
export const DAY = 86_400_000;

// Dabartinė serija: iš eilės einančios aktyvios dienos iki šiandien (arba iki vakar, jei šiandien dar netransliavo)
export function currentStreak(days: Map<number, number>, today: number): number {
  let t = (days.get(today) ?? 0) >= ACTIVE_DAY_HOURS ? today : today - DAY;
  let n = 0;
  while ((days.get(t) ?? 0) >= ACTIVE_DAY_HOURS) {
    n++;
    t -= DAY;
  }
  return n;
}
