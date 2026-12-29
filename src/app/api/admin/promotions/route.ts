import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const raw = await request.json();

    if (raw.kind === "CREATE_COUPON") {
      const b = z
        .object({
          code: z.string().min(2),
          description: z.string().optional().default(""),
          discountType: z.enum(["PERCENT", "FIXED_LKR", "FREE_SHIPPING"]),
          discountValue: z.number().int().min(0),
          minSpendCents: z.number().int().min(0).default(0),
          maxDiscountCents: z.number().int().min(0).nullable().optional(),
          usageLimitTotal: z.number().int().positive().nullable().optional()
        })
        .parse(raw);

      await db.coupon.create({
        data: {
          code: b.code.trim().toUpperCase(),
          description: b.description,
          discountType: b.discountType,
          discountValue: b.discountValue,
          minSpendCents: b.minSpendCents,
          maxDiscountCents: b.maxDiscountCents ?? null,
          usageLimitTotal: b.usageLimitTotal ?? null,
          active: true
        }
      });
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "TOGGLE_COUPON") {
      const b = z.object({ id: z.string().uuid(), active: z.boolean() }).parse(raw);
      await db.coupon.update({
        where: { id: b.id },
        data: { active: b.active }
      });
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "CREATE_GIVEAWAY") {
      const b = z
        .object({
          title: z.string().min(3),
          description: z.string().optional().default(""),
          rulesText: z.string().optional().default(""),
          bannerImageUrl: z.string().optional().default("")
        })
        .parse(raw);

      await db.giveawayCampaign.create({
        data: {
          slug: `${slugify(b.title)}-${Date.now().toString().slice(-4)}`,
          title: b.title,
          description: b.description,
          rulesText: b.rulesText,
          bannerImageUrl: b.bannerImageUrl,
          status: "ACTIVE"
        }
      });
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "PICK_WINNER") {
      const b = z.object({ campaignId: z.string().uuid() }).parse(raw);
      const entries = await db.giveawayEntry.findMany({
        where: { campaignId: b.campaignId }
      });
      if (entries.length === 0) {
        return NextResponse.json({ error: "No entries yet for this giveaway." }, { status: 400 });
      }
      const winnerIdx = crypto.randomInt(0, entries.length);
      const winnerEntry = entries[winnerIdx];

      const camp = await db.giveawayCampaign.findUnique({
        where: { id: b.campaignId }
      });

      const prizeOrderNumber = `YM-GIFT-${Math.floor(1000 + Math.random() * 8999)}`;
      const prizeOrder = await db.order.create({
        data: {
          orderNumber: prizeOrderNumber,
          customerName: winnerEntry.name,
          customerPhone: winnerEntry.phone,
          customerEmail: winnerEntry.email,
          province: "Pending Confirmation",
          district: "Colombo",
          city: "Confirm via WhatsApp",
          addressLine: "Giveaway Prize — confirm delivery address",
          orderType: "GIVEAWAY",
          paymentMethod: "FREE_PRIZE",
          paymentStatus: "PAID",
          status: "CONFIRMED",
          subtotalCents: 0,
          shippingFeeCents: 0,
          totalCents: 0,
          notes: `Giveaway winner for: ${camp?.title ?? ""}`
        }
      });

      const sh = await db.shipment.create({
        data: {
          orderId: prizeOrder.id,
          carrierName: "Islandwide Express",
          trackingNumber: `GIFT-${Math.floor(10000 + Math.random() * 89999)}`,
          milestoneIndex: 1,
          etaText: "Confirm Address via WhatsApp"
        }
      });

      await db.shipmentEvent.create({
        data: {
          shipmentId: sh.id,
          statusLabel: "Giveaway Winner Selected (Rs. 0)",
          location: "Admin Draw",
          description: "Fair random draw completed. NO COD collection — free prize."
        }
      });

      await db.giveawayWinner.create({
        data: {
          campaignId: b.campaignId,
          entryId: winnerEntry.id,
          prizeOrderId: prizeOrder.id,
          eligibleCount: entries.length,
          drawnBy: staff.id,
          status: "SELECTED"
        }
      });

      await db.auditLog.create({
        data: {
          actorId: staff.id,
          actorLabel: staff.email,
          entity: "giveaway_winners",
          entityId: b.campaignId,
          action: "RANDOM_DRAW",
          summary: `Drew ${winnerEntry.name} (${winnerEntry.phone}) from ${entries.length} entries -> Prize #${prizeOrderNumber}`
        }
      });

      return NextResponse.json({
        ok: true,
        winner: { name: winnerEntry.name, phone: winnerEntry.phone, prizeOrderNumber }
      });
    }

    return NextResponse.json({ error: "Unsupported promotion action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not process promotion action." },
      { status: 400 }
    );
  }
}
