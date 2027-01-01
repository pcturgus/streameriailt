// VIP rėmėjai valdomi admin panelės skiltyje „VIP“ (duomenų bazėje), o ne kode.
export type VipSponsor = {
  id: string;
  platform: "TWITCH" | "KICK" | "YOUTUBE";
  login: string; // tas pats vartotojo vardas, kuris rodomas katalogo kanalo kortelėje
  displayName: string;
  avatarUrl?: string | null;
  url?: string | null;
  title?: string | null; // rodoma, kai kanalas offline
  game?: string | null;
  // vizitinės kortelės nuorodos (rodomos baneryje)
  websiteUrl?: string | null;
  discordUrl?: string | null;
  instagramUrl?: string | null;
  tiktokUrl?: string | null;
  kind?: string | null; // žr. VIP_KINDS
  group?: string; // to paties kūrėjo kelios platformos turi tą patį (baneryje rodomos viena kortele)
};

/** Raktas aktyvių VIP aibei: platforma + mažosiomis raidėmis vardas */
export const vipKey = (platform: string, login: string) => `${platform}:${login.toLowerCase()}`;

// VIP tipai: mokamas rėmėjas arba autoriaus dovanota vieta (skirtingas užrašas, spalva ir ženkliukas).
// Naujam tipui pakanka pridėti eilutę čia (+ ženkliuką lib/badges.ts ir lib/badgePill.ts).
export type VipKindKey = "PAID" | "WEEK_PICK" | "RISING" | "COMMUNITY" | "BOOST";
export type VipKindDef = {
  key: VipKindKey;
  gift: boolean;
  label: string; // ilgas užrašas (admin, kanalo puslapis)
  chip: string; // trumpas užrašas mažoms kortelėms
  footer: string; // apatinė banerio eilutė
  badge: string; // ženkliuko kodas (tuščias = ženkliuko nėra)
  promo?: boolean; // mokama reklama: rodoma sąraše su žyma „Reklama“, ne baneryje ir be ženkliuko
  accent: string; light: string; alt: string; // spalvos (rėmelis ir žymos)
  ring: string; border: string; // Tailwind klasės banerio blokui
  glow: string;
  adminHint: string;
};
export const VIP_KINDS: Record<VipKindKey, VipKindDef> = {
  PAID: {
    key: "PAID", gift: false, label: "VIP rėmėjas", chip: "VIP", footer: "Rezervuota tik VIP rėmėjams", badge: "vip",
    accent: "#fbbf24", light: "#fde68a", alt: "#f97316", ring: "ring-amber-400/25", border: "border-amber-400/20", glow: "rgba(251,191,36,0.22)",
    adminHint: "Moka už VIP vietą",
  },
  WEEK_PICK: {
    key: "WEEK_PICK", gift: true, label: "Savaitės pasirinkimas", chip: "PASIRINKIMAS", footer: "Savaitės pasirinkimas · dovana už aktyvumą", badge: "vippick",
    accent: "#a78bfa", light: "#ddd6fe", alt: "#818cf8", ring: "ring-violet-400/30", border: "border-violet-400/25", glow: "rgba(167,139,250,0.22)",
    adminHint: "Dovana už aktyvumą ar gerą savaitę",
  },
  RISING: {
    key: "RISING", gift: true, label: "Kylanti žvaigždė", chip: "KYLA", footer: "Kylanti žvaigždė · sparčiausiai augantis kanalas", badge: "viprising",
    accent: "#34d399", light: "#a7f3d0", alt: "#22d3ee", ring: "ring-emerald-400/30", border: "border-emerald-400/25", glow: "rgba(52,211,153,0.2)",
    adminHint: "Mažesnis kanalas, kuris sparčiai auga",
  },
  COMMUNITY: {
    key: "COMMUNITY", gift: true, label: "Bendruomenės pasirinkimas", chip: "BENDRUOMENĖ", footer: "Bendruomenės pasirinkimas · išrinko žiūrovai", badge: "vipcomm",
    accent: "#f472b6", light: "#fbcfe8", alt: "#fb7185", ring: "ring-pink-400/30", border: "border-pink-400/25", glow: "rgba(244,114,182,0.2)",
    adminHint: "Laimėjo žiūrovų balsavimą ar žaidimą",
  },
  BOOST: {
    key: "BOOST", gift: false, promo: true, label: "Kanalo pakėlimas", chip: "REKLAMA", footer: "Nerodoma baneryje", badge: "",
    accent: "#38bdf8", light: "#bae6fd", alt: "#6366f1", ring: "ring-sky-400/25", border: "border-sky-400/20", glow: "rgba(56,189,248,0.2)",
    adminHint: "Moka už pakėlimą: kortelė transliacijų sąraše rodoma pirma su žyma „Reklama“",
  },
};
export const VIP_KIND_KEYS = Object.keys(VIP_KINDS) as VipKindKey[];
export const VIP_BADGE_CODES = VIP_KIND_KEYS.map((k) => VIP_KINDS[k].badge).filter(Boolean);

// Kainos, rodomos „Tapkite VIP rėmėju“ lange (keisti čia)
export const BOOST_PRICE_DAY_EUR = 3;
export const BOOST_PRICE_WEEK_EUR = 12;
export const vipKind = (k?: string | null): VipKindDef => VIP_KINDS[(k as VipKindKey)] ?? VIP_KINDS.PAID;
export const isBoostKind = (k?: string | null) => k === "BOOST";
export const isVipKind = (k: unknown): k is VipKindKey => typeof k === "string" && k in VIP_KINDS;
