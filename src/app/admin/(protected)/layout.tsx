import { redirect } from "next/navigation";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { getSiteShell } from "@/lib/storefront";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const staff = await requireStaff();
  if (!staff) redirect("/admin/login");

  const { store } = await getSiteShell();
  let notifications: Array<{
    id: string;
    type: string;
    title: string;
    message: string;
    linkHref: string;
    isRead: boolean;
    createdAt: string;
  }> = [];

  try {
    const rows = await db.adminNotification.findMany({
      orderBy: { createdAt: "desc" },
      take: 20
    });
    notifications = rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      linkHref: r.linkHref,
      isRead: r.isRead,
      createdAt: r.createdAt.toISOString()
    }));
  } catch {
    notifications = [];
  }

  return (
    <AdminShell
      brandName={store.brandName}
      lightLogoUrl={store.lightLogoUrl}
      userName={staff.name}
      initialNotifications={notifications}
    >
      {children}
    </AdminShell>
  );
}
