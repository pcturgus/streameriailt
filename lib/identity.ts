// Tas pats kūrėjas skirtingose platformose atpažįstamas pagal vienodą vartotojo vardą (be skyrybos ir didžiųjų raidžių)
export function identity(login: string): string {
  return login.toLowerCase().replace(/[^a-z0-9ąčęėįšųūž]/g, "");
}

// Kūrėjo raktas: admino sujungtas (mergeKey) arba vienodas vardas skirtingose platformose
export function creatorId(ch: { login: string; displayName: string; mergeKey?: string | null; id?: string }): string {
  return identity(ch.mergeKey || ch.login || ch.displayName) || ch.id || "";
}
