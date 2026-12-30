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
        action: z.enum(["APPROVE_SLIP", "REJECT_SLIP", "ADVANCE_TRACKING", "ADD_CHECKPOINT"]),
        location: z.string().trim().min(1).optional().default("Colombo Sorting Hub"),
        description: z.string().trim().optional().default(""),
        statusLabel: z.string().trim().optional(),
        milestoneIndex: z.number().int().min(0).max(TRACKING_MILESTONES.length - 1).optional(),
        trackingNumber: z.string().trim().optional(),
        carrierName: z.string().trim().optional()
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
    } else if (body.action === "ADD_CHECKPOINT" && shipment) {
      const currentMs = TRACKING_MILESTONES[shipment.milestoneIndex] ?? TRACKING_MILESTONES[0];
      if (body.trackingNumber || body.carrierName) {
        await db.shipment.update({
          where: { id: shipment.id },
          data: {
            trackingNumber: body.trackingNumber || shipment.trackingNumber,
            carrierName: body.carrierName || shipment.carrierName
          }
        });
      }
      await db.shipmentEvent.create({
        data: {
          shipmentId: shipment.id,
          statusLabel: body.statusLabel || currentMs.label,
          location: body.location,
          description: body.description || `Parcel scanned at ${body.location}.`
        }
      });
    } else if (shipment) {
      const nextIdx =
        body.milestoneIndex !== undefined
          ? body.milestoneIndex
          : Math.min(TRACKING_MILESTONES.length - 1, shipment.milestoneIndex + 1);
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
          statusLabel: body.statusLabel || nextMs.label,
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

export async function DELETE(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER", "WAREHOUSE"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        orderId: z.string().uuid().optional(),
        eventId: z.string().uuid().optional()
      })
      .refine((v) => Boolean(v.orderId || v.eventId), {
        message: "Provide orderId or eventId."
      })
      .parse(await request.json());

    if (body.eventId) {
      const ev = await db.shipmentEvent.findUnique({
        where: { id: body.eventId },
        include: { shipment: { include: { order: true } } }
      });
      if (!ev) return NextResponse.json({ error: "Tracking checkpoint not found." }, { status: 404 });

      await db.shipmentEvent.delete({ where: { id: ev.id } });

      await db.auditLog.create({
        data: {
          actorId: staff.id,
          actorLabel: staff.email,
          entity: "orders",
          entityId: ev.shipment.order.orderNumber,
          action: "DELETE_TRACKING_EVENT",
          summary: `Deleted tracking checkpoint "${ev.statusLabel} · ${ev.location}" on #${ev.shipment.order.orderNumber}`
        }
      });

      return NextResponse.json({ ok: true });
    }

    if (body.orderId) {
      const order = await db.order.findUnique({ where: { id: body.orderId } });
      if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

      await db.order.delete({ where: { id: order.id } });

      await db.auditLog.create({
        data: {
          actorId: staff.id,
          actorLabel: staff.email,
          entity: "orders",
          entityId: order.orderNumber,
          action: "DELETE_ORDER",
          summary: `Deleted order #${order.orderNumber} and its tracking details`
        }
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete." },
      { status: 400 }
    );
  }
}
