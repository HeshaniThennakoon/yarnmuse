import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        title: z.string().min(2),
        subtitle: z.string().optional().default(""),
        description: z.string().optional().default(""),
        careNotes: z.string().optional().default(""),
        productTypeId: z.string().uuid(),
        categoryId: z.string().uuid().nullable().optional(),
        sizeChartId: z.string().uuid().nullable().optional(),
        isFragile: z.boolean().optional().default(false),
        allowGiftWrap: z.boolean().optional().default(true),
        leadTimeDays: z.number().int().min(0).optional().default(0),
        specs: z.record(z.string()).optional().default({}),
        optionName: z.string().optional().default("Color"),
        swatches: z
          .array(
            z.object({
              label: z.string().min(1),
              hexColor: z.string().min(4),
              imageUrl: z.string().optional().default(""),
              stock: z.number().int().min(0).default(10)
            })
          )
          .min(1),
        sizes: z.array(z.string()).optional().default([]),
        priceCents: z.number().int().min(0),
        salePriceCents: z.number().int().min(0).nullable().optional()
      })
      .parse(await request.json());

    const slug = `${slugify(body.title)}-${Date.now().toString().slice(-4)}`;

    const created = await db.product.create({
      data: {
        slug,
        title: body.title,
        subtitle: body.subtitle,
        description: body.description,
        careNotes: body.careNotes,
        productTypeId: body.productTypeId,
        categoryId: body.categoryId ?? null,
        sizeChartId: body.sizeChartId ?? null,
        isFragile: body.isFragile,
        allowGiftWrap: body.allowGiftWrap,
        leadTimeDays: body.leadTimeDays,
        specs: body.specs,
        featured: true,
        status: "ACTIVE"
      }
    });

    const opt = await db.productOption.create({
      data: { productId: created.id, name: body.optionName, kind: "swatch", sortOrder: 1 }
    });

    const sizeList = body.sizes.filter((s) => s.trim().length > 0);

    for (let i = 0; i < body.swatches.length; i++) {
      const sw = body.swatches[i];
      const val = await db.productOptionValue.create({
        data: { optionId: opt.id, label: sw.label, hexColor: sw.hexColor, sortOrder: i + 1 }
      });

      if (sw.imageUrl) {
        await db.productMedia.create({
          data: {
            productId: created.id,
            optionValueId: val.id,
            url: sw.imageUrl,
            altText: `${body.title} - ${sw.label}`,
            sortOrder: i + 1
          }
        });
      }

      if (sizeList.length > 0) {
        for (const sz of sizeList) {
          await db.productVariant.create({
            data: {
              productId: created.id,
              sku: `YM-${slug.slice(0, 5).toUpperCase()}-${i + 1}-${sz.toUpperCase()}-${Math.floor(Math.random() * 90 + 10)}`,
              title: `${sw.label} / ${sz}`,
              colorValueId: val.id,
              sizeLabel: sz,
              priceCents: body.priceCents,
              salePriceCents: body.salePriceCents ?? null,
              onHandQty: sw.stock,
              active: true
            }
          });
        }
      } else {
        await db.productVariant.create({
          data: {
            productId: created.id,
            sku: `YM-${slug.slice(0, 6).toUpperCase()}-${i + 1}-${Math.floor(Math.random() * 90 + 10)}`,
            title: sw.label,
            colorValueId: val.id,
            sizeLabel: "",
            priceCents: body.priceCents,
            salePriceCents: body.salePriceCents ?? null,
            onHandQty: sw.stock,
            active: true
          }
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/shop");
    return NextResponse.json({ ok: true, id: created.id, slug });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create product." },
      { status: 400 }
    );
  }
}
