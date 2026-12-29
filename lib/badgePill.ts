// Ženkliukų išvaizda (neoninis piluliukas): ikona ir spalvos kiekvienam kodui.
// Failas be priklausomybių. Pavadinimai, aprašymai ir retumas yra lib/badges.ts.

export type PillIcon = "crown" | "medal" | "shield" | "trending" | "trophy" | "users" | "flame" | "moon" | "radio" | "award" | "heart" | "star" | "clap" | "gem";
export type PillLook = { i: PillIcon; ac: string; tx: string; rainbow?: boolean };

export const PILL: Record<string, PillLook> = {
  top1: { i: "crown", ac: "#fcd34d", tx: "#fff3c4" },
  top2: { i: "medal", ac: "#cbd5e1", tx: "#f1f5f9" },
  top3: { i: "medal", ac: "#f59e5b", tx: "#ffe2c9" },
  top10: { i: "medal", ac: "#22d3ee", tx: "#d0f7fd" },
  rising1: { i: "trending", ac: "#4ade80", tx: "#d1fadf" },
  week1: { i: "trophy", ac: "#f472b6", tx: "#ffdcec" },
  week2: { i: "medal", ac: "#22d3ee", tx: "#d0f7fd" },
  week3: { i: "medal", ac: "#4ade80", tx: "#d1fadf" },
  viewers25: { i: "users", ac: "#34d399", tx: "#d3f9e9" },
  viewers50: { i: "users", ac: "#22d3ee", tx: "#d0f7fd" },
  viewers75: { i: "users", ac: "#38bdf8", tx: "#d6f1ff" },
  viewers100: { i: "users", ac: "#60a5fa", tx: "#dbeafe" },
  viewers150: { i: "users", ac: "#818cf8", tx: "#e0e3ff" },
  viewers200: { i: "users", ac: "#a78bfa", tx: "#e7defe" },
  viewers250: { i: "users", ac: "#c084fc", tx: "#f0defe" },
  viewers300: { i: "users", ac: "#e879f9", tx: "#fbe3ff" },
  viewers400: { i: "users", ac: "#f472b6", tx: "#ffdcec" },
  viewers500: { i: "users", ac: "#fb7185", tx: "#ffe1e6" },
  viewers750: { i: "users", ac: "#ef4444", tx: "#ffd9d6" },
  viewers1000: { i: "users", ac: "#fbbf24", tx: "#fff0c2" },
  viewers1500: { i: "users", ac: "#fb923c", tx: "#ffe3cf" },
  viewers2000: { i: "gem", ac: "#fcd34d", tx: "#fff3c4" },
  streak7: { i: "flame", ac: "#f59e0b", tx: "#ffeccb" },
  streak14: { i: "flame", ac: "#f97316", tx: "#ffe0cc" },
  streak30: { i: "flame", ac: "#ef4444", tx: "#ffd9d6" },
  streak100: { i: "flame", ac: "#fb2c5a", tx: "#ffd3dd" },
  veteran: { i: "award", ac: "#a78bfa", tx: "#e7defe" },
  vip: { i: "heart", ac: "#fb7185", tx: "#ffe1e6" },
  vippick: { i: "star", ac: "#a78bfa", tx: "#e7defe" },
  viprising: { i: "trending", ac: "#34d399", tx: "#d1fae5" },
  vipcomm: { i: "users", ac: "#f472b6", tx: "#fce7f3" },
  yearbest: { i: "star", ac: "#fcd34d", tx: "#fff3c4" },
  clipking: { i: "clap", ac: "#c084fc", tx: "#f0defe" },
  record: { i: "trophy", ac: "#fcd34d", tx: "#fff3c4" },
};

export const PILL_FALLBACK: PillLook = { i: "star", ac: "#94a3b8", tx: "#e2e8f0" };
