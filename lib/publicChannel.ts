// Kanalo laukai, kuriuos galima siųsti viešiesiems API. Vidinių laukų (admin pastaba, savininko ID, šalinimo priežastis ir kt.) čia nėra.
export const PUBLIC_CHANNEL = {
  id: true,
  platform: true,
  login: true,
  platformId: true,
  displayName: true,
  avatarUrl: true,
  url: true,
  verified: true,
  platformVerified: true,
  language: true,
  followers: true,
  mergeKey: true,
} as const;
