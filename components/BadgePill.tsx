import type { CSSProperties } from "react";
import { Award, Clapperboard, Crown, Flame, Gem, Heart, Medal, MoonStar, RadioTower, ShieldCheck, Star, TrendingUp, Trophy, Users, type LucideIcon } from "lucide-react";
import { BADGES } from "@/lib/badges";
import { PILL, PILL_FALLBACK, type PillIcon } from "@/lib/badgePill";

const ICONS: Record<PillIcon, LucideIcon> = {
  crown: Crown, medal: Medal, shield: ShieldCheck, trending: TrendingUp, trophy: Trophy, users: Users,
  flame: Flame, moon: MoonStar, radio: RadioTower, award: Award, heart: Heart, star: Star, clap: Clapperboard, gem: Gem,
};

export type PillSize = "card" | "profile";

// Neoninis ženkliukas. Animuoti (besisukantis rėmas ir blizgesys) tik legendiniai, žr. .bpill-legend app/globals.css
export function BadgePill({ code, size = "card", className = "" }: { code: string; size?: PillSize; className?: string }) {
  const def = BADGES[code];
  if (!def) return null;
  const look = PILL[code] ?? PILL_FALLBACK;
  const Icon = ICONS[look.i];
  const cls = ["bpill", size === "card" ? "bpill-card" : "bpill-profile", def.rarity === "legend" ? "bpill-legend" : "", look.rainbow ? "bpill-rainbow" : "", code === "week1" ? "bpill-hot" : "", className].filter(Boolean).join(" ");
  return (
    <span className={cls} style={{ "--ac": look.ac, "--tx": look.tx } as CSSProperties}>
      <Icon aria-hidden="true" strokeWidth={size === "card" ? 2.4 : 2.2} />
      <span>{def.name}</span>
    </span>
  );
}
