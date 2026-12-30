import { db } from "@/db";
import { getSiteShell } from "@/lib/storefront";
import { OrdersManagerClient } from "@/components/admin/OrdersManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { commerce } = await getSiteShell();
  const orderRows = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      items: true,
      payments: { take: 1 },
      shipments: {
        take: 1,
        include: {
          events: { orderBy: { eventTime: "desc" } }
        }
      }
    }
  });

  const enriched = orderRows.map((o) => {
    const pay = o.payments[0];
    const sh = o.shipments[0];
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      city: o.city,
      district: o.district,
      addressLine: o.addressLine,
      orderType: o.orderType,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      giftWrapSelected: o.giftWrapSelected,
      giftCardMessage: o.giftCardMessage,
      hidePriceOnSlip: o.hidePriceOnSlip,
      hasFragileItems: o.hasFragileItems,
      totalCents: o.totalCents,
      createdAt: o.createdAt.toISOString(),
      slipImageUrl: pay?.slipImageUrl ?? "",
      milestoneIndex: sh?.milestoneIndex ?? 0,
      trackingNumber: sh?.trackingNumber ?? "",
      carrierName: sh?.carrierName ?? "Islandwide Express",
      etaText: sh?.etaText ?? "",
      events: (sh?.events ?? []).map((ev) => ({
        id: ev.id,
        statusLabel: ev.statusLabel,
        location: ev.location,
        description: ev.description,
        eventTime: ev.eventTime.toISOString()
      })),
      items: o.items
    };
  });

  return <OrdersManagerClient orders={enriched} currency={commerce} />;
}
