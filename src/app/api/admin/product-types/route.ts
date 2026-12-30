import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const ProductTypeSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(""),
  showSizeChart: z.boolean().optional().default(false),
  isFragileDefault: z.boolean().optional().default(false),
  allowGiftOptions: z.boolean().optional().default(true),
  allowCustomNote: z.boolean().optional().default(false),
  defaultLeadTimeDays: z.number().int().min(0).optional().default(0),
  sortOrder: z.number().int().optional().default(0)
});

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = ProductTypeSchema.parse(await request.json());
    const baseSlug = slugify(body.name) || "type";
    const existing = await db.productType.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await db.productType.create({
      data: {
        slug,
        name: body.name,
        description: body.description,
        showSizeChart: body.showSizeChart,
        isFragileDefault: body.isFragileDefault,
        allowGiftOptions: body.allowGiftOptions,
        allowCustomNote: body.allowCustomNote,
        defaultLeadTimeDays: body.defaultLeadTimeDays,
        sortOrder: body.sortOrder
      }
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "product_types",
        entityId: created.slug,
        action: "CREATE",
        summary: `Created product type "${created.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true, productType: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create product type." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = ProductTypeSchema.extend({
      id: z.string().uuid()
    }).parse(await request.json());

    const existing = await db.productType.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: "Product type not found." }, { status: 404 });

    const updated = await db.productType.update({
      where: { id: body.id },
      data: {
        name: body.name,
        description: body.description,
        showSizeChart: body.showSizeChart,
        isFragileDefault: body.isFragileDefault,
        allowGiftOptions: body.allowGiftOptions,
        allowCustomNote: body.allowCustomNote,
        defaultLeadTimeDays: body.defaultLeadTimeDays,
        sortOrder: body.sortOrder
      }
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "product_types",
        entityId: updated.slug,
        action: "UPDATE",
        summary: `Updated product type "${updated.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true, productType: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update product type." },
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

    const existing = await db.productType.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } }
    });
    if (!existing) return NextResponse.json({ error: "Product type not found." }, { status: 404 });

    if (existing._count.products > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete "${existing.name}" because ${existing._count.products} product(s) still use it. Reassign or delete those products first.`
        },
        { status: 400 }
      );
    }

    await db.productType.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "product_types",
        entityId: existing.slug,
        action: "DELETE",
        summary: `Deleted product type "${existing.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete product type." },
      { status: 400 }
    );
  }
}
