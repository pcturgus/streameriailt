import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import ZenkliukaiClient from "./ZenkliukaiClient";

export const metadata: Metadata = {
  title: "Ženkliukas tavo kanalui – Streameriai.Lt",
  alternates: { canonical: "/zenkliukai" },
  description: "Gauk ženkliuką su savo vieta Lietuvos streamerių reitinge ir įdėk jį į Twitch, Kick ar YouTube aprašymą. Jis atsinaujina pats.",
};
export const dynamic = "force-dynamic";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const k = typeof sp.k === "string" ? sp.k : "";
  const rows = await prisma.ranking
    .findMany({
      where: { period: "30d", channel: { status: "APPROVED" } },
      orderBy: { rank: "asc" },
      select: { rank: true, channel: { select: { id: true, displayName: true, platform: true, login: true } } },
    })
    .catch(() => []);
  const channels = rows.map((r) => ({ id: r.channel.id, name: r.channel.displayName, login: r.channel.login, platform: r.channel.platform as string, rank: r.rank }));

  let mineId = "";
  try {
    const u = await currentUser();
    if (u) {
      const mine = await prisma.channel.findMany({ where: { ownerId: u.id, status: "APPROVED" }, select: { id: true } });
      const ids = new Set(channels.map((c) => c.id));
      mineId = mine.map((m) => m.id).find((id) => ids.has(id)) ?? "";
    }
  } catch { /* neprisijungęs */ }

  return <ZenkliukaiClient channels={channels} initialId={k && channels.some((c) => c.id === k) ? k : mineId} fromMe={!!mineId && !k} />;
}
