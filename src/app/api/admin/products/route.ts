import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const SwatchInputSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().min(1),
  hexColor: z.string().min(4),
  imageUrl: z.string().optional().default(""),
  mediaType: z.enum(["image", "video", "model3d"]).optional().default("image"),
  model3dUrl: z.string().optional().default(""),
  priceCents: z.number().int().min(0),
  salePriceCents: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0).default(10)
});

function makeSku(slug: string, colorIndex: number, size: string) {
  const rand = Math.floor(Math.random() * 900 + 100);
  const szPart = size ? `-${size.toUpperCase()}` : "";
  return `YM-${slug.slice(0, 5).toUpperCase()}-${colorIndex + 1}${szPart}-${rand}`;
}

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
        featured: z.boolean().optional().default(true),
        status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional().default("ACTIVE"),
        specs: z.record(z.string()).optional().default({}),
        optionName: z.string().optional().default("Color"),
        swatches: z.array(SwatchInputSchema).min(1),
        sizes: z.array(z.string()).optional().default([])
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
        featured: body.featured,
        status: body.status
      }
    });

    const opt = await db.productOption.create({
      data: { productId: created.id, name: body.optionName, kind: "swatch", sortOrder: 1 }
    });

    const sizeList = body.sizes.map((s) => s.trim()).filter(Boolean);

    for (let i = 0; i < body.swatches.length; i++) {
      const sw = body.swatches[i];
      const val = await db.productOptionValue.create({
        data: { optionId: opt.id, label: sw.label, hexColor: sw.hexColor, sortOrder: i + 1 }
      });

      if (sw.imageUrl || sw.model3dUrl) {
        const resolvedType = sw.model3dUrl
          ? sw.mediaType === "video"
            ? "video"
            : "model3d"
          : "image";
        await db.productMedia.create({
          data: {
            productId: created.id,
            optionValueId: val.id,
            url: sw.imageUrl || sw.model3dUrl,
            mediaType: resolvedType,
            model3dUrl: sw.model3dUrl || "",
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
              sku: makeSku(slug, i, sz),
              title: `${sw.label} / ${sz}`,
              colorValueId: val.id,
              sizeLabel: sz,
              priceCents: sw.priceCents,
              salePriceCents: sw.salePriceCents ?? null,
              onHandQty: sw.stock,
              active: true
            }
          });
        }
      } else {
        await db.productVariant.create({
          data: {
            productId: created.id,
            sku: makeSku(slug, i, ""),
            title: sw.label,
            colorValueId: val.id,
            sizeLabel: "",
            priceCents: sw.priceCents,
            salePriceCents: sw.salePriceCents ?? null,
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

export async function PATCH(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        id: z.string().uuid(),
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
        featured: z.boolean().optional().default(false),
        status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional().default("ACTIVE"),
        optionName: z.string().optional().default("Color"),
        swatches: z.array(SwatchInputSchema).min(1).optional(),
        sizes: z.array(z.string()).optional()
      })
      .parse(await request.json());

    const existing = await db.product.findUnique({
      where: { id: body.id },
      include: {
        options: { where: { kind: "swatch" }, include: { values: true }, take: 1 },
        variants: true,
        media: true
      }
    });
    if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const updated = await db.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: body.id },
        data: {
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
          featured: body.featured,
          status: body.status
        }
      });

      if (body.swatches) {
        let swatchOpt = existing.options[0];
        if (!swatchOpt) {
          swatchOpt = await tx.productOption.create({
            data: { productId: prod.id, name: body.optionName, kind: "swatch", sortOrder: 1 },
            include: { values: true }
          });
        }

        const sizeList = (body.sizes ?? []).map((s) => s.trim()).filter(Boolean);
        const keptValueIds = new Set<string>();

        for (let i = 0; i < body.swatches.length; i++) {
          const sw = body.swatches[i];
          let valId = sw.id;

          if (valId && swatchOpt.values.some((v) => v.id === valId)) {
            await tx.productOptionValue.update({
              where: { id: valId },
              data: { label: sw.label, hexColor: sw.hexColor, sortOrder: i + 1 }
            });
          } else {
            const createdVal = await tx.productOptionValue.create({
              data: {
                optionId: swatchOpt.id,
                label: sw.label,
                hexColor: sw.hexColor,
                sortOrder: i + 1
              }
            });
            valId = createdVal.id;
          }

          keptValueIds.add(valId);

          // Sync swatch image / 3D media
          const existingMedia = existing.media.find((m) => m.optionValueId === valId);
          if (sw.imageUrl || sw.model3dUrl) {
            const resolvedType = sw.model3dUrl
              ? sw.mediaType === "video"
                ? "video"
                : "model3d"
              : "image";
            const mediaUrl = sw.imageUrl || sw.model3dUrl;
            if (existingMedia) {
              await tx.productMedia.update({
                where: { id: existingMedia.id },
                data: {
                  url: mediaUrl,
                  mediaType: resolvedType,
                  model3dUrl: sw.model3dUrl || "",
                  altText: `${body.title} - ${sw.label}`,
                  sortOrder: i + 1
                }
              });
            } else {
              await tx.productMedia.create({
                data: {
                  productId: prod.id,
                  optionValueId: valId,
                  url: mediaUrl,
                  mediaType: resolvedType,
                  model3dUrl: sw.model3dUrl || "",
                  altText: `${body.title} - ${sw.label}`,
                  sortOrder: i + 1
                }
              });
            }
          } else if (existingMedia) {
            await tx.productMedia.delete({ where: { id: existingMedia.id } });
          }

          // Sync variants for this color & sizes
          const colorVariants = existing.variants.filter((v) => v.colorValueId === valId);
          const targetSizes = sizeList.length > 0 ? sizeList : [""];

          // Update or create variants for target sizes
          for (const sz of targetSizes) {
            const match = colorVariants.find((v) => v.sizeLabel === sz);
            const variantTitle = sz ? `${sw.label} / ${sz}` : sw.label;
            if (match) {
              await tx.productVariant.update({
                where: { id: match.id },
                data: {
                  title: variantTitle,
                  priceCents: sw.priceCents,
                  salePriceCents: sw.salePriceCents ?? null,
                  onHandQty: sw.stock
                }
              });
              if (sw.stock !== match.onHandQty) {
                await tx.stockMovement.create({
                  data: {
                    variantId: match.id,
                    deltaQty: sw.stock - match.onHandQty,
                    reason: "MANUAL_ADJUST",
                    note: `Updated via product edit by ${staff.email}`,
                    actorId: staff.id
                  }
                });
              }
            } else {
              await tx.productVariant.create({
                data: {
                  productId: prod.id,
                  sku: makeSku(prod.slug, i, sz),
                  title: variantTitle,
                  colorValueId: valId,
                  sizeLabel: sz,
                  priceCents: sw.priceCents,
                  salePriceCents: sw.salePriceCents ?? null,
                  onHandQty: sw.stock,
                  active: true
                }
              });
            }
          }

          // Remove variants whose size was removed
          const staleVariants = colorVariants.filter((v) => !targetSizes.includes(v.sizeLabel));
          if (staleVariants.length > 0) {
            await tx.productVariant.deleteMany({
              where: { id: { in: staleVariants.map((v) => v.id) } }
            });
          }
        }

        // Delete removed color swatches and their variants/media
        const removedValIds = swatchOpt.values
          .filter((v) => !keptValueIds.has(v.id))
          .map((v) => v.id);
        if (removedValIds.length > 0) {
          await tx.productVariant.deleteMany({
            where: { productId: prod.id, colorValueId: { in: removedValIds } }
          });
          await tx.productMedia.deleteMany({
            where: { productId: prod.id, optionValueId: { in: removedValIds } }
          });
          await tx.productOptionValue.deleteMany({
            where: { id: { in: removedValIds } }
          });
        }
      }

      return prod;
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "products",
        entityId: updated.slug,
        action: "UPDATE",
        summary: `Updated product "${updated.title}" (${updated.status})`
      }
    });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/product/${updated.slug}`);
    return NextResponse.json({ ok: true, product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update product." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const id = z.string().uuid().parse(searchParams.get("id"));

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    await db.product.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "products",
        entityId: existing.slug,
        action: "DELETE",
        summary: `Deleted product "${existing.title}"`
      }
    });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/product/${existing.slug}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete product." },
      { status: 400 }
    );
  }
}
