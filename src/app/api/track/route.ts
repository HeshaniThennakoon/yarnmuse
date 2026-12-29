import { NextResponse } from "next/server";
import { db } from "@/db";
import { normalizeSriLankaPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("order") ?? "").trim().toUpperCase();
  const contact = (searchParams.get("contact") ?? "").trim();

  if (!orderNumber) {
    return NextResponse.json({ error: "Order number is required." }, { status: 400 });
  }

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      shipments: {
        include: {
          events: {
            orderBy: { eventTime: "desc" }
          }
        },
        take: 1
      }
    }
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found. Please check your Order ID." }, { status: 404 });
  }

  // Optional privacy verification when contact provided
  if (contact) {
    const normContact = normalizeSriLankaPhone(contact).toLowerCase();
    const ok =
      order.customerPhone.toLowerCase().includes(normContact) ||
      order.customerEmail.toLowerCase() === contact.toLowerCase();
    if (!ok) {
      return NextResponse.json(
        { error: "Phone number or email does not match this Order ID." },
        { status: 403 }
      );
    }
  }

  const shipmentRow = order.shipments[0] ?? null;
  const events = shipmentRow?.events ?? [];
  const shipment = shipmentRow
    ? {
        id: shipmentRow.id,
        orderId: shipmentRow.orderId,
        carrierName: shipmentRow.carrierName,
        trackingNumber: shipmentRow.trackingNumber,
        milestoneIndex: shipmentRow.milestoneIndex,
        etaText: shipmentRow.etaText,
        proofPhotoUrl: shipmentRow.proofPhotoUrl,
        updatedAt: shipmentRow.updatedAt
      }
    : null;

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      orderType: order.orderType,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      customerName: order.customerName,
      district: order.district,
      city: order.city,
      province: order.province,
      giftWrapSelected: order.giftWrapSelected,
      hasFragileItems: order.hasFragileItems,
      totalCents: order.totalCents,
      discountCents: order.discountCents,
      shippingFeeCents: order.shippingFeeCents,
      createdAt: order.createdAt
    },
    items: order.items,
    shipment,
    events
  });
}
