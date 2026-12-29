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
};

/** Raktas aktyvių VIP aibei: platforma + mažosiomis raidėmis vardas */
export const vipKey = (platform: string, login: string) => `${platform}:${login.toLowerCase()}`;
