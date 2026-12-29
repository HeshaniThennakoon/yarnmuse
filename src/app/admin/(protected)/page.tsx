import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { formatLKR } from "@/lib/currency";
import { getSiteShell } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const staff = await requireStaff();
  if (!staff) redirect("/admin/login");

  const { commerce } = await getSiteShell();

  const [allOrders, allVariants] = await Promise.all([
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    db.productVariant.findMany()
  ]);

  const totalRevenueCents = allOrders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.totalCents, 0);
  const pendingSlips = allOrders.filter((o) => o.paymentStatus === "SLIP_REVIEW").length;
  const lowStockCount = allVariants.filter(
    (v) => v.onHandQty > 0 && v.onHandQty <= commerce.lowStockThreshold
  ).length;
  const outStockCount = allVariants.filter((v) => v.onHandQty <= 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Dashboard</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Live Sri Lanka sales, bank slip approvals &amp; stock health.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/admin/catalog" className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-4 py-2 font-semibold hover:bg-[var(--ym-wash)]">
            + Add Product
          </Link>
          <Link href="/admin/promotions" style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="rounded-full px-4 py-2 font-semibold">
            + Coupon / Giveaway
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4">
          <div className="text-xs text-[var(--ym-muted)]">Total Sales</div>
          <div className="mt-1 text-2xl font-bold tabular-nums">{formatLKR(totalRevenueCents, commerce)}</div>
        </div>
        <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4">
          <div className="text-xs text-[var(--ym-muted)]">Orders</div>
          <div className="mt-1 text-2xl font-bold tabular-nums">{allOrders.length}</div>
        </div>
        <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4">
          <div className="text-xs text-[var(--ym-muted)]">Bank Slips to Review</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">{pendingSlips}</div>
        </div>
        <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4">
          <div className="text-xs text-[var(--ym-muted)]">Low / Out of Stock SKUs</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-300">
            {lowStockCount} / {outStockCount}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--ym-border)] px-5 py-3.5">
          <h2 className="text-sm font-bold">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-semibold text-[var(--ym-cta)] hover:underline">
            Manage all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-2.5">Order ID</th>
                <th className="px-4 py-2.5">Customer &amp; City</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {allOrders.slice(0, 8).map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-semibold">#{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{o.customerName}</div>
                    <div className="text-[var(--ym-muted)]">{o.city}, {o.district}</div>
                  </td>
                  <td className="px-4 py-3">{o.paymentMethod}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatLKR(o.totalCents, commerce)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-2.5 py-0.5 font-semibold">
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
