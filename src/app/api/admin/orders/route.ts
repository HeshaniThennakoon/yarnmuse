import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { TRACKING_MILESTONES } from "@/lib/constants";

export async function PATCH(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER", "WAREHOUSE"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        orderId: z.string().uuid(),
        action: z.enum(["APPROVE_SLIP", "REJECT_SLIP", "ADVANCE_TRACKING"]),
        location: z.string().optional().default("Colombo Hub"),
        description: z.string().optional().default(""),
        trackingNumber: z.string().optional(),
        carrierName: z.string().optional()
      })
      .parse(await request.json());

    const order = await db.order.findUnique({ where: { id: body.orderId } });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    const shipment = await db.shipment.findFirst({ where: { orderId: order.id } });

    if (body.action === "APPROVE_SLIP") {
      await db.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PAID", status: "CONFIRMED" }
      });
      await db.payment.updateMany({
        where: { orderId: order.id },
        data: { status: "APPROVED", reviewedBy: staff.id, reviewedAt: new Date() }
      });
      if (shipment) {
        await db.shipment.update({
          where: { id: shipment.id },
          data: { milestoneIndex: 1 }
        });
        await db.shipmentEvent.create({
          data: {
            shipmentId: shipment.id,
            statusLabel: "Bank Transfer Approved",
            location: "Colombo HQ",
            description: body.description || "Payment verified — order queued for packing."
          }
        });
      }
    } else if (body.action === "REJECT_SLIP") {
      await db.order.update({
        where: { id: order.id },
        data: { paymentStatus: "REJECTED", status: "CANCELLED" }
      });
      await db.payment.updateMany({
        where: { orderId: order.id },
        data: { status: "REJECTED", reviewedBy: staff.id, reviewedAt: new Date() }
      });
    } else if (shipment) {
      const nextIdx = Math.min(TRACKING_MILESTONES.length - 1, shipment.milestoneIndex + 1);
      const nextMs = TRACKING_MILESTONES[nextIdx];
      await db.shipment.update({
        where: { id: shipment.id },
        data: {
          milestoneIndex: nextIdx,
          trackingNumber: body.trackingNumber || shipment.trackingNumber,
          carrierName: body.carrierName || shipment.carrierName
        }
      });
      await db.order.update({
        where: { id: order.id },
        data: { status: nextMs.key }
      });
      await db.shipmentEvent.create({
        data: {
          shipmentId: shipment.id,
          statusLabel: nextMs.label,
          location: body.location,
          description: body.description || `Updated to ${nextMs.label}.`
        }
      });
    }

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "orders",
        entityId: order.orderNumber,
        action: body.action,
        summary: `${body.action} on #${order.orderNumber}`
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update order." },
      { status: 400 }
    );
  }
}
