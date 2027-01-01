import { NextResponse } from "next/server";
import { getActiveVip, getActiveBoosts } from "@/lib/publicData";

// GET /api/vip -> šiuo metu aktyvūs VIP rėmėjai (rodomi pagrindiniame baneryje)
export async function GET() {
  try {
    return NextResponse.json({ sponsors: await getActiveVip(), boosts: await getActiveBoosts() }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ sponsors: [], boosts: [] });
  }
}
