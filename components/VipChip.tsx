import { Crown, Star, TrendingUp, Heart, Megaphone } from "lucide-react";
import { vipKind } from "@/lib/vip";

const ICON = { PAID: Crown, WEEK_PICK: Star, RISING: TrendingUp, COMMUNITY: Heart, BOOST: Megaphone } as const;

// Maža žyma šalia kanalo vardo: „VIP“ (mokamas) arba dovanotos vietos tipas
export function VipKindIcon({ kind, className = "" }: { kind?: string | null; className?: string }) {
  const k = vipKind(kind);
  const Icon = ICON[k.key];
  return <Icon className={`${k.key === "PAID" ? "hb-crown" : ""} ${className}`} />;
}

export default function VipChip({ kind, className = "", iconClass = "w-2.5 h-2.5" }: { kind?: string | null; className?: string; iconClass?: string }) {
  const k = vipKind(kind);
  const style = k.gift ? { color: k.light, background: `${k.accent}24`, borderColor: `${k.accent}66` } : undefined;
  return (
    <span className={`vip-chip shrink-0 ${className}`} style={style} title={k.label}>
      <VipKindIcon kind={kind} className={iconClass} />{k.chip}
    </span>
  );
}
