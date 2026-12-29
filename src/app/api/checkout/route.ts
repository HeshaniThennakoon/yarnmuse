import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { formatLKR } from "@/lib/currency";
import { emitAdminEvent } from "@/lib/realtime";
import { normalizeSriLankaPhone } from "@/lib/utils";
import { saveUploadedImage } from "@/lib/storage";

const CheckoutItemSchema = z.object({
  variantId: z.string().uuid(),
  qty: z.number().int().positive().max(20),
  customNote: z.string().max(300).optional()
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const payloadRaw = String(formData.get("payload") ?? "{}");
    const parsed = z
      .object({
        customerName: z.string().min(2),
        customerPhone: z.string().min(9),
        customerEmail: z.string().optional().default(""),
        district: z.string().min(2),
        city: z.string().min(2),
        addressLine: z.string().min(4),
        landmark: z.string().optional().default(""),
        paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
        bankAccountId: z.string().optional().default(""),
        referenceNote: z.string().optional().default(""),
        couponCode: z.string().optional().default(""),
        giftWrapSelected: z.boolean().optional().default(false),
        giftCardMessage: z.string().max(400).optional().default(""),
        hidePriceOnSlip: z.boolean().optional().default(false),
        notes: z.string().max(400).optional().default(""),
        items: z.array(CheckoutItemSchema).min(1)
      })
      .parse(JSON.parse(payloadRaw));

    const slipFile = formData.get("slip");
    let slipImageUrl = "";
    if (parsed.paymentMethod === "BANK_TRANSFER" && slipFile instanceof File && slipFile.size > 0) {
      const saved = await saveUploadedImage(slipFile, "slips");
      slipImageUrl = saved.url;
    }

    const [commerce, zone] = await Promise.all([
      db.commerceSettings.findUnique({ where: { id: "default" } }),
      db.shippingZone.findFirst({ where: { district: parsed.district, active: true } })
    ]);

    if (!zone) {
      return NextResponse.json({ error: "Selected district is not available." }, { status: 400 });
    }

    const normalizedPhone = normalizeSriLankaPhone(parsed.customerPhone);
    const lowStockThreshold = commerce?.lowStockThreshold ?? 5;
    const prefix = commerce?.orderPrefix ?? "YM";

    const txResult = await db.$transaction(async (tx) => {
      let subtotalCents = 0;
      let hasFragileItems = false;
      const lineSnapshots: Array<{
        variantId: string;
        productId: string;
        productTitleSnapshot: string;
        variantTitleSnapshot: string;
        skuSnapshot: string;
        unitPriceCentsSnapshot: number;
        qty: number;
        isFreeGift: boolean;
        isFragile: boolean;
        customNote: string;
        newOnHandQty: number;
      }> = [];

      for (const reqItem of parsed.items) {
        const variantRow = await tx.productVariant.findUnique({
          where: { id: reqItem.variantId },
          include: { product: true }
        });

        if (!variantRow) {
          throw new Error("One of the selected items is no longer available.");
        }

        // Atomic stock check & decrement (prevents overselling!)
        const updated = await tx.$queryRaw<Array<{ id: string; on_hand_qty: number }>>`
          UPDATE product_variants
          SET on_hand_qty = on_hand_qty - ${reqItem.qty}, updated_at = NOW()
          WHERE id = ${reqItem.variantId}::uuid
            AND (allow_preorder = true OR (on_hand_qty - reserved_qty) >= ${reqItem.qty})
          RETURNING id, on_hand_qty
        `;

        if (updated.length === 0) {
          throw new Error(
            `"${variantRow.product.title} (${variantRow.title})" just sold out. Please adjust your bag.`
          );
        }

        const unitPrice = variantRow.salePriceCents ?? variantRow.priceCents;
        subtotalCents += unitPrice * reqItem.qty;
        if (variantRow.product.isFragile) hasFragileItems = true;

        lineSnapshots.push({
          variantId: variantRow.id,
          productId: variantRow.product.id,
          productTitleSnapshot: variantRow.product.title,
          variantTitleSnapshot: variantRow.title,
          skuSnapshot: variantRow.sku,
          unitPriceCentsSnapshot: unitPrice,
          qty: reqItem.qty,
          isFreeGift: false,
          isFragile: variantRow.product.isFragile,
          customNote: reqItem.customNote ?? "",
          newOnHandQty: updated[0].on_hand_qty
        });

        await tx.stockMovement.create({
          data: {
            variantId: variantRow.id,
            deltaQty: -reqItem.qty,
            reason: "SALE",
            note: "Customer checkout order"
          }
        });
      }

      // Apply coupon (THANKYOU20, FREESHIP, fixed LKR, etc.)
      let discountCents = 0;
      let freeShippingByCoupon = false;
      let appliedCouponId: string | null = null;
      let appliedCouponCode = "";

      const code = parsed.couponCode.trim().toUpperCase();
      if (code) {
        const coupon = await tx.coupon.findUnique({ where: { code } });
        const now = new Date();
        if (!coupon || !coupon.active) {
          throw new Error(`Coupon "${code}" is invalid or inactive.`);
        }
        if (coupon.startsAt && coupon.startsAt > now) {
          throw new Error(`Coupon "${code}" is not active yet.`);
        }
        if (coupon.endsAt && coupon.endsAt < now) {
          throw new Error(`Coupon "${code}" has expired.`);
        }
        if (coupon.usageLimitTotal && coupon.timesUsed >= coupon.usageLimitTotal) {
          throw new Error(`Coupon "${code}" has reached its usage limit.`);
        }
        if (subtotalCents < coupon.minSpendCents) {
          throw new Error(
            `Coupon "${code}" requires a minimum spend of ${formatLKR(coupon.minSpendCents, commerce ?? undefined)}.`
          );
        }
        if (coupon.discountType === "PERCENT") {
          discountCents = Math.round((subtotalCents * coupon.discountValue) / 100);
          if (coupon.maxDiscountCents && discountCents > coupon.maxDiscountCents) {
            discountCents = coupon.maxDiscountCents;
          }
        } else if (coupon.discountType === "FIXED_LKR") {
          discountCents = Math.min(subtotalCents, coupon.discountValue);
        } else if (coupon.discountType === "FREE_SHIPPING") {
          freeShippingByCoupon = true;
        }
        appliedCouponId = coupon.id;
        appliedCouponCode = coupon.code;
      }

      // Free Gift With Purchase rule check
      const giftRuleRows = await tx.freeGiftRule.findMany({
        where: { active: true },
        include: {
          giftVariant: {
            include: { product: true }
          }
        }
      });

      for (const gr of giftRuleRows) {
        if (subtotalCents >= gr.minSpendCents && gr.giftVariant.onHandQty > 0) {
          await tx.productVariant.update({
            where: { id: gr.giftVariant.id },
            data: { onHandQty: { decrement: 1 } }
          });
          lineSnapshots.push({
            variantId: gr.giftVariant.id,
            productId: gr.giftVariant.product.id,
            productTitleSnapshot: `FREE GIFT: ${gr.giftVariant.product.title}`,
            variantTitleSnapshot: gr.giftVariant.title,
            skuSnapshot: gr.giftVariant.sku,
            unitPriceCentsSnapshot: 0,
            qty: 1,
            isFreeGift: true,
            isFragile: gr.giftVariant.product.isFragile,
            customNote: gr.title,
            newOnHandQty: Math.max(0, gr.giftVariant.onHandQty - 1)
          });
          break; // add top matching gift
        }
      }

      const freeThreshold = commerce?.freeShippingThresholdCents ?? 1500000;
      const shippingFeeCents =
        freeShippingByCoupon || subtotalCents >= freeThreshold ? 0 : zone.feeCents;
      const giftWrapFeeCents =
        parsed.giftWrapSelected && commerce?.giftWrapEnabled
          ? commerce.giftWrapFeeCents
          : 0;

      const totalCents = Math.max(0, subtotalCents - discountCents + shippingFeeCents + giftWrapFeeCents);
      const orderNumber = `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;

      const initialStatus =
        parsed.paymentMethod === "BANK_TRANSFER" ? "BANK_SLIP_REVIEW" : "CONFIRMED";
      const initialPaymentStatus =
        parsed.paymentMethod === "BANK_TRANSFER" ? "SLIP_REVIEW" : "PENDING";

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerName: parsed.customerName,
          customerPhone: normalizedPhone,
          customerEmail: parsed.customerEmail,
          province: zone.province,
          district: zone.district,
          city: parsed.city,
          addressLine: parsed.addressLine,
          landmark: parsed.landmark,
          orderType: "STANDARD",
          paymentMethod: parsed.paymentMethod,
          paymentStatus: initialPaymentStatus,
          status: initialStatus,
          subtotalCents,
          discountCents,
          couponCode: appliedCouponCode,
          shippingFeeCents,
          giftWrapSelected: parsed.giftWrapSelected,
          giftWrapFeeCents,
          giftCardMessage: parsed.giftCardMessage,
          hidePriceOnSlip: parsed.hidePriceOnSlip,
          hasFragileItems,
          totalCents,
          notes: parsed.notes
        }
      });

      await tx.orderItem.createMany({
        data: lineSnapshots.map((l) => ({
          orderId: order.id,
          variantId: l.variantId,
          productTitleSnapshot: l.productTitleSnapshot,
          variantTitleSnapshot: l.variantTitleSnapshot,
          skuSnapshot: l.skuSnapshot,
          unitPriceCentsSnapshot: l.unitPriceCentsSnapshot,
          qty: l.qty,
          isFreeGift: l.isFreeGift,
          isFragile: l.isFragile,
          customNote: l.customNote
        }))
      });

      if (appliedCouponId) {
        await tx.couponRedemption.create({
          data: {
            couponId: appliedCouponId,
            orderId: order.id,
            customerIdentifier: normalizedPhone,
            discountAppliedCents: discountCents
          }
        });
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { timesUsed: { increment: 1 } }
        });
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          method: parsed.paymentMethod,
          amountCents: totalCents,
          status: initialPaymentStatus,
          bankAccountId: parsed.bankAccountId || null,
          slipImageUrl,
          referenceNote: parsed.referenceNote
        }
      });

      const shipment = await tx.shipment.create({
        data: {
          orderId: order.id,
          carrierName: "Islandwide Express",
          trackingNumber: `${prefix}-LK-${Math.floor(100000 + Math.random() * 899999)}`,
          milestoneIndex: parsed.paymentMethod === "COD" ? 1 : 0,
          etaText: `${zone.etaMinDays}–${zone.etaMaxDays} Working Days`
        }
      });

      await tx.shipmentEvent.create({
        data: {
          shipmentId: shipment.id,
          statusLabel:
            parsed.paymentMethod === "BANK_TRANSFER"
              ? "Order Placed — Bank Slip Review"
              : "Order Confirmed (COD)",
          location: "Online Store",
          description:
            parsed.paymentMethod === "BANK_TRANSFER"
              ? "Thank you! Our team is verifying your bank transfer slip."
              : "Cash on Delivery order confirmed and sent to packing queue."
        }
      });

      // Persist Admin Notification!
      const notifType: "BANK_SLIP_UPLOADED" | "NEW_ORDER" =
        parsed.paymentMethod === "BANK_TRANSFER" && slipImageUrl
          ? "BANK_SLIP_UPLOADED"
          : "NEW_ORDER";
      const notifTitle =
        notifType === "BANK_SLIP_UPLOADED"
          ? `Bank Slip Order #${order.orderNumber} — ${formatLKR(totalCents, commerce ?? undefined)}`
          : `New Order #${order.orderNumber} — ${formatLKR(totalCents, commerce ?? undefined)}`;
      const notifMsg = `${parsed.city} (${zone.district}) · ${parsed.customerName} · ${parsed.paymentMethod === "COD" ? "Cash on Delivery" : "Bank Transfer"}${parsed.giftWrapSelected ? " · Gift Wrapped" : ""}`;

      await tx.adminNotification.create({
        data: {
          type: notifType,
          title: notifTitle,
          message: notifMsg,
          orderId: order.id,
          linkHref: `/admin/orders`,
          isRead: false
        }
      });

      // Check Low Stock / Out of Stock notifications
      const stockAlerts: Array<{
        type: "LOW_STOCK" | "OUT_OF_STOCK";
        title: string;
        message: string;
        productId: string;
        variantId: string;
        newOnHandQty: number;
      }> = [];

      for (const l of lineSnapshots) {
        if (l.isFreeGift) continue;
        if (l.newOnHandQty <= lowStockThreshold) {
          const stType = l.newOnHandQty <= 0 ? "OUT_OF_STOCK" : "LOW_STOCK";
          const alert = {
            type: stType as "LOW_STOCK" | "OUT_OF_STOCK",
            title: `${stType === "OUT_OF_STOCK" ? "Out of Stock" : "Low Stock"}: ${l.productTitleSnapshot} (${l.variantTitleSnapshot})`,
            message: `${Math.max(0, l.newOnHandQty)} unit(s) remaining after order #${order.orderNumber}.`,
            productId: l.productId,
            variantId: l.variantId,
            newOnHandQty: Math.max(0, l.newOnHandQty)
          };
          stockAlerts.push(alert);
          await tx.adminNotification.create({
            data: {
              type: stType,
              title: alert.title,
              message: alert.message,
              productId: l.productId,
              linkHref: `/admin/catalog`,
              isRead: false
            }
          });
        }
      }

      return { order, notifType, notifTitle, notifMsg, stockAlerts, lineSnapshots };
    });

    // Push instant real-time SSE alerts to open Admin tabs & Catalog view!
    emitAdminEvent({
      type: txResult.notifType,
      title: txResult.notifTitle,
      message: txResult.notifMsg,
      orderId: txResult.order.id,
      linkHref: `/admin/orders`,
      createdAt: new Date().toISOString()
    });

    for (const l of txResult.lineSnapshots) {
      emitAdminEvent({
        type: "STOCK_UPDATED",
        title: `Stock Updated: ${l.skuSnapshot}`,
        message: `Now ${Math.max(0, l.newOnHandQty)} in stock`,
        productId: l.productId,
        variantId: l.variantId,
        newOnHandQty: Math.max(0, l.newOnHandQty),
        createdAt: new Date().toISOString()
      });
    }

    for (const al of txResult.stockAlerts) {
      emitAdminEvent({
        ...al,
        linkHref: `/admin/catalog`,
        createdAt: new Date().toISOString()
      });
    }

    return NextResponse.json({
      orderNumber: txResult.order.orderNumber,
      totalCents: txResult.order.totalCents,
      status: txResult.order.status
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not place order.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
