import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PUBLIC_CHANNEL } from "@/lib/publicChannel";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 7;
const MAX = 400; // kiek klipų siunčiame naršyklei (filtruojama ten)

// GET /api/clips -> paskutinių 7 dienų klipai pagal peržiūras. Filtrai ir ribojimas "2 iš kanalo" taikomi puslapyje.
export async function GET() {
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000);
  const clips = await prisma.clip.findMany({
    where: { createdAt: { gte: since }, hidden: false, channel: { status: "APPROVED" } },
    include: { channel: { select: PUBLIC_CHANNEL } },
    orderBy: { views: "desc" },
    take: MAX,
  });
  return NextResponse.json({ clips }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
}
