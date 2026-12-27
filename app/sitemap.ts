import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const revalidate = 3600;
const BASE = "https://streameriai.lt";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${BASE}/zenkliukai`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/privatumas`, changeFrequency: "yearly", priority: 0.2 },
  ];
  try {
    const ch = await prisma.channel.findMany({ where: { status: "APPROVED" }, select: { id: true, updatedAt: true }, take: 5000 });
    for (const c of ch) pages.push({ url: `${BASE}/k/${c.id}`, lastModified: c.updatedAt, changeFrequency: "daily", priority: 0.6 });
  } catch {
    /* DB nepasiekiama: grąžiname bent pagrindinius puslapius */
  }
  return pages;
}
