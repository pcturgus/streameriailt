import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { logAdmin } from "@/lib/adminlog";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin – Streameriai.Lt", robots: { index: false, follow: false } };

const ACTION = "Atidarytas admin skydelis";

export default async function AdminPage() {
  const user = await currentUser();
  if (!user?.isAdmin) redirect("/");

  // Pranešimas į Discord apie admin skydelio atidarymą (ne dažniau kaip kas 30 min. vienam adminui)
  try {
    const recent = await prisma.adminLog.findFirst({
      where: { adminId: user.id, action: ACTION, createdAt: { gte: new Date(Date.now() - 30 * 60_000) } },
      select: { id: true },
    });
    if (!recent) await logAdmin(user, ACTION, user.displayName, true);
  } catch {
    /* neprivaloma */
  }
  return <AdminClient name={user.displayName} />;
}
