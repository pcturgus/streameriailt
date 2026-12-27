import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

// GET /api/admin/logs?q=&action=&page= -> administratoriaus veiksmai su paieška ir puslapiavimu
export async function GET(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const action = sp.get("action")?.trim();
  const hideOpen = sp.get("hideOpen") === "1" && !action;

  const where: Prisma.AdminLogWhereInput = {
    ...(action ? { action } : {}),
    ...(hideOpen ? { NOT: { action: "Atidarytas admin skydelis" } } : {}),
    ...(q ? { OR: [{ target: { contains: q, mode: "insensitive" } }, { adminName: { contains: q, mode: "insensitive" } }, { action: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const total = await prisma.adminLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1), totalPages);

  const [items, actions] = await Promise.all([
    prisma.adminLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.adminLog.groupBy({ by: ["action"], _count: true, orderBy: { _count: { action: "desc" } }, take: 40 }),
  ]);
  return NextResponse.json({ items, total, page, totalPages, actions: actions.map((a) => a.action) });
}
