import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const CategorySchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(""),
  imageUrl: z.string().optional().default(""),
  productTypeId: z.string().uuid().nullable().optional(),
  featured: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0)
});

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = CategorySchema.parse(await request.json());
    const baseSlug = slugify(body.name) || "category";
    const existing = await db.category.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await db.category.create({
      data: {
        slug,
        name: body.name,
        description: body.description,
        imageUrl: body.imageUrl,
        productTypeId: body.productTypeId ?? null,
        featured: body.featured,
        sortOrder: body.sortOrder
      }
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "categories",
        entityId: created.slug,
        action: "CREATE",
        summary: `Created category "${created.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true, category: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create category." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = CategorySchema.extend({
      id: z.string().uuid()
    }).parse(await request.json());

    const existing = await db.category.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const updated = await db.category.update({
      where: { id: body.id },
      data: {
        name: body.name,
        description: body.description,
        imageUrl: body.imageUrl,
        productTypeId: body.productTypeId ?? null,
        featured: body.featured,
        sortOrder: body.sortOrder
      }
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "categories",
        entityId: updated.slug,
        action: "UPDATE",
        summary: `Updated category "${updated.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true, category: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update category." },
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

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    await db.category.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "categories",
        entityId: existing.slug,
        action: "DELETE",
        summary: `Deleted category "${existing.name}"`
      }
    });

    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/catalog");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete category." },
      { status: 400 }
    );
  }
}
