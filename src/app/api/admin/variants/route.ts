import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { emitAdminEvent } from "@/lib/realtime";

export async function PATCH(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER", "WAREHOUSE"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        variantId: z.string().uuid(),
        onHandQty: z.number().int().min(0).optional(),
        priceCents: z.number().int().min(0).optional(),
        salePriceCents: z.number().int().min(0).nullable().optional(),
        active: z.boolean().optional()
      })
      .parse(await request.json());

    const existing = await db.productVariant.findUnique({
      where: { id: body.variantId }
    });
    if (!existing) return NextResponse.json({ error: "Variant not found." }, { status: 404 });

    const newQty = body.onHandQty ?? existing.onHandQty;
    const newPrice = body.priceCents ?? existing.priceCents;
    const newSale = body.salePriceCents !== undefined ? body.salePriceCents : existing.salePriceCents;

    await db.productVariant.update({
      where: { id: existing.id },
      data: {
        onHandQty: newQty,
        priceCents: newPrice,
        salePriceCents: newSale,
        active: body.active ?? existing.active
      }
    });

    if (newQty !== existing.onHandQty) {
      await db.stockMovement.create({
        data: {
          variantId: existing.id,
          deltaQty: newQty - existing.onHandQty,
          reason: "MANUAL_ADJUST",
          note: `Updated by ${staff.email}`,
          actorId: staff.id
        }
      });
      emitAdminEvent({
        type: "STOCK_UPDATED",
        title: `Stock Adjusted: ${existing.sku}`,
        message: `${existing.onHandQty} → ${newQty}`,
        variantId: existing.id,
        productId: existing.productId,
        newOnHandQty: newQty,
        createdAt: new Date().toISOString()
      });
    }

    if (newPrice !== existing.priceCents || newSale !== existing.salePriceCents) {
      await db.priceHistory.create({
        data: {
          variantId: existing.id,
          oldPriceCents: existing.priceCents,
          newPriceCents: newPrice,
          oldSaleCents: existing.salePriceCents,
          newSaleCents: newSale,
          actorId: staff.id
        }
      });
    }

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "product_variants",
        entityId: existing.sku,
        action: "UPDATE",
        summary: `Updated ${existing.sku} (qty=${newQty}, price=${newPrice})`
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update variant." },
      { status: 400 }
    );
  }
}
