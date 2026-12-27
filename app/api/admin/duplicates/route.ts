import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { creatorId } from "@/lib/identity";

export const dynamic = "force-dynamic";

// GET -> kūrėjai, kurie dabar gali būti suskaičiuoti kaip keli skirtingi žmonės
//  1) „owner“: tas pats prisijungęs vartotojas valdo kelis kanalus, bet jų vardai skiriasi (reitinge – atskirai)
//  2) „similar“: panašūs vardai skirtingose platformose (vienas vardas yra kito dalis)
//  merged: kiek žmonių jau automatiškai sujungta (vienodas vardas keliose platformose)
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const chs = await prisma.channel.findMany({
    where: { status: "APPROVED", NOT: { platformId: { startsWith: "seed-" } } },
    select: { id: true, login: true, displayName: true, mergeKey: true, platform: true, avatarUrl: true, ownerId: true, owner: { select: { displayName: true } } },
  });
  const key = (c: { login: string; displayName: string; mergeKey: string | null; id: string }) => creatorId(c);

  const byKey = new Map<string, typeof chs>();
  for (const c of chs) byKey.set(key(c), [...(byKey.get(key(c)) ?? []), c]);
  const merged = [...byKey.values()].filter((g) => new Set(g.map((x) => x.platform)).size > 1).length;

  const byOwner = new Map<string, typeof chs>();
  for (const c of chs) if (c.ownerId) byOwner.set(c.ownerId, [...(byOwner.get(c.ownerId) ?? []), c]);
  const owner = [...byOwner.values()]
    .filter((g) => new Set(g.map(key)).size > 1)
    .map((g) => ({ who: g[0].owner?.displayName ?? "", channels: g.map((c) => ({ id: c.id, name: c.displayName, platform: c.platform, avatarUrl: c.avatarUrl })) }));

  const keys = [...byKey.keys()].filter((k) => k.length >= 5);
  const seen = new Set<string>();
  const similar: { a: (typeof chs)[number]; b: (typeof chs)[number] }[] = [];
  for (const k of keys) {
    for (const o of keys) {
      if (k === o || !o.includes(k) || o.length - k.length > 4) continue;
      const id = `${k}|${o}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const a = byKey.get(k)![0], b = byKey.get(o)![0];
      if (a.platform === b.platform || (a.ownerId && a.ownerId === b.ownerId)) continue;
      similar.push({ a, b });
      if (similar.length >= 30) break;
    }
  }
  const manualMap = new Map<string, typeof chs>();
  for (const c of chs) if (c.mergeKey) manualMap.set(c.mergeKey, [...(manualMap.get(c.mergeKey) ?? []), c]);
  const manual = [...manualMap.entries()].map(([k, g]) => ({
    key: k,
    channels: [...(byKey.get(k) ?? []).filter((x) => !x.mergeKey), ...g].map((c) => ({ id: c.id, name: c.displayName, platform: c.platform, merged: !!c.mergeKey })),
  }));
  const slim = (c: (typeof chs)[number]) => ({ id: c.id, name: c.displayName, platform: c.platform, avatarUrl: c.avatarUrl });
  return NextResponse.json({ merged, manual, owner, similar: similar.map((s) => ({ a: slim(s.a), b: slim(s.b) })) });
}
