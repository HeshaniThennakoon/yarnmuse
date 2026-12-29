import { db } from "@/db";
import { getSiteShell } from "@/lib/storefront";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [{ commerce }, banks, zones] = await Promise.all([
    getSiteShell(),
    db.bankAccount.findMany({ orderBy: { sortOrder: "asc" } }),
    db.shippingZone.findMany({ orderBy: [{ province: "asc" }, { district: "asc" }] })
  ]);

  return <SettingsClient commerce={commerce} banks={banks} zones={zones} />;
}
