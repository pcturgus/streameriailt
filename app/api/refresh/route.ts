import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { refreshKey } from "@/lib/refreshKey";
import { refreshPublic } from "@/lib/publicData";

export const dynamic = "force-dynamic";

// POST /api/refresh { key } -> workeris praneša, kad bazėje yra naujų duomenų
export async function POST(req: Request) {
  const key = refreshKey();
  const b = (await req.json().catch(() => null)) as { key?: unknown } | null;
  const got = Buffer.from(typeof b?.key === "string" ? b.key : "");
  const want = Buffer.from(key ?? "");
  if (!key || got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  refreshPublic();
  return NextResponse.json({ ok: true });
}
