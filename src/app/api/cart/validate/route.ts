import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = z
      .object({
        items: z.array(
          z.object({
            variantId: z.string().uuid(),
            qty: z.number().int().min(1)
          })
        )
      })
      .parse(await request.json());

    if (body.items.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const ids = Array.from(new Set(body.items.map((i) => i.variantId)));
    const variants = await db.productVariant.findMany({
      where: { id: { in: ids } },
      include: {
        product: { select: { status: true, title: true } }
      }
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));

    const results = body.items.map((reqItem) => {
      const v = variantMap.get(reqItem.variantId);
      if (!v || !v.active || v.product.status !== "ACTIVE") {
        return {
          variantId: reqItem.variantId,
          availableQty: 0,
          allowPreorder: false,
          active: false,
          unitPriceCents: v ? v.salePriceCents ?? v.priceCents : 0,
          status: "UNAVAILABLE" as const
        };
      }

      const availableQty = Math.max(0, v.onHandQty - v.reservedQty);
      const unitPriceCents = v.salePriceCents ?? v.priceCents;

      if (availableQty <= 0 && !v.allowPreorder) {
        return {
          variantId: v.id,
          availableQty: 0,
          allowPreorder: false,
          active: true,
          unitPriceCents,
          status: "OUT_OF_STOCK" as const
        };
      }

      if (!v.allowPreorder && reqItem.qty > availableQty) {
        return {
          variantId: v.id,
          availableQty,
          allowPreorder: false,
          active: true,
          unitPriceCents,
          status: "INSUFFICIENT" as const
        };
      }

      return {
        variantId: v.id,
        availableQty,
        allowPreorder: v.allowPreorder,
        active: true,
        unitPriceCents,
        status: "OK" as const
      };
    });

    return NextResponse.json({ items: results });
  } catch {
    return NextResponse.json({ error: "Could not validate bag items." }, { status: 400 });
  }
}
