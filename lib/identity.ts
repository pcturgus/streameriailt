// Tas pats kūrėjas skirtingose platformose atpažįstamas pagal vienodą vartotojo vardą (be skyrybos ir didžiųjų raidžių)
export function identity(login: string): string {
  return login.toLowerCase().replace(/[^a-z0-9ąčęėįšųūž]/g, "");
}
