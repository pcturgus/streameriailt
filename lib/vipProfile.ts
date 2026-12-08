import { normalizeSchedule } from "./vipSchedule";

// VIP kanalo vizitinės kortelės laukų tikrinimas (naudoja ir adminas, ir pats rėmėjas)
export type VipProfileData = {
  about: string | null; schedule: string | null;
  discordUrl: string | null; instagramUrl: string | null; tiktokUrl: string | null; websiteUrl: string | null;
};

export function parseVipProfile(p: Record<string, unknown>): { data: VipProfileData } | { error: string } {
  const text = (k: string, max: number) =>
    typeof p[k] === "string" ? (p[k] as string).replace(/\r\n/g, "\n").trim().slice(0, max) || null : null;
  const url = (k: string): string | null | undefined => {
    const raw = typeof p[k] === "string" ? (p[k] as string).trim() : "";
    if (!raw) return null;
    try {
      const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
      return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 300) : undefined;
    } catch { return undefined; }
  };
  const discordUrl = url("discordUrl"), instagramUrl = url("instagramUrl"), tiktokUrl = url("tiktokUrl"), websiteUrl = url("websiteUrl");
  if (discordUrl === undefined || instagramUrl === undefined || tiktokUrl === undefined || websiteUrl === undefined) {
    return { error: "Neteisinga nuoroda (turi prasidėti https://)" };
  }
  return { data: { about: text("about", 600), schedule: normalizeSchedule(p.schedule), discordUrl, instagramUrl, tiktokUrl, websiteUrl } };
}
