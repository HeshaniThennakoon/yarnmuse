import { db } from "@/db";
import { getSiteShell } from "@/lib/storefront";
import { CatalogManagerClient } from "@/components/admin/CatalogManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const { commerce } = await getSiteShell();
  const [typesRaw, catsRaw, charts, productRowsRaw, varRowsRaw] = await Promise.all([
    db.productType.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } }
    }),
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        productType: { select: { name: true } },
        _count: { select: { products: true } }
      }
    }),
    db.sizeChart.findMany(),
    db.product.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        productType: { select: { name: true } },
        category: { select: { name: true } },
        options: {
          where: { kind: "swatch" },
          include: { values: { orderBy: { sortOrder: "asc" } } },
          take: 1
        },
        media: { orderBy: { sortOrder: "asc" } },
        variants: true
      }
    }),
    db.productVariant.findMany({
      include: {
        product: {
          include: {
            productType: true
          }
        }
      }
    })
  ]);

  const types = typesRaw.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    description: t.description,
    showSizeChart: t.showSizeChart,
    isFragileDefault: t.isFragileDefault,
    allowGiftOptions: t.allowGiftOptions,
    allowCustomNote: t.allowCustomNote,
    defaultLeadTimeDays: t.defaultLeadTimeDays,
    sortOrder: t.sortOrder,
    productCount: t._count.products
  }));

  const cats = catsRaw.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    imageUrl: c.imageUrl,
    productTypeId: c.productTypeId,
    productTypeName: c.productType?.name ?? "—",
    featured: c.featured,
    sortOrder: c.sortOrder,
    productCount: c._count.products
  }));

  const products = productRowsRaw.map((p) => {
    const swatchValues = p.options[0]?.values ?? [];
    const swatches = swatchValues.map((val) => {
      const media = p.media.find((m) => m.optionValueId === val.id);
      const matchingVariants = p.variants.filter((v) => v.colorValueId === val.id);
      const firstVar = matchingVariants[0];
      return {
        id: val.id,
        label: val.label,
        hexColor: val.hexColor || "#93857A",
        imageUrl: media?.url ?? "",
        mediaType: media?.mediaType ?? "image",
        model3dUrl: media?.model3dUrl ?? "",
        priceCents: firstVar?.priceCents ?? 450000,
        salePriceCents: firstVar?.salePriceCents ?? null,
        stock: firstVar?.onHandQty ?? 10
      };
    });

    const uniqueSizes = Array.from(
      new Set(p.variants.map((v) => v.sizeLabel).filter((s) => s.trim().length > 0))
    );

    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      careNotes: p.careNotes,
      productTypeId: p.productTypeId,
      productTypeName: p.productType.name,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? "—",
      sizeChartId: p.sizeChartId,
      isFragile: p.isFragile,
      allowGiftWrap: p.allowGiftWrap,
      leadTimeDays: p.leadTimeDays,
      featured: p.featured,
      status: p.status,
      imageUrl: p.media[0]?.url ?? "",
      variantCount: p.variants.length,
      sizes: uniqueSizes,
      swatches
    };
  });

  const varRows = varRowsRaw.map((v) => ({
    id: v.id,
    productId: v.productId,
    sku: v.sku,
    productTitle: v.product.title,
    productTypeName: v.product.productType.name,
    title: v.title,
    priceCents: v.priceCents,
    salePriceCents: v.salePriceCents,
    onHandQty: v.onHandQty,
    reservedQty: v.reservedQty,
    allowPreorder: v.allowPreorder,
    active: v.active
  }));

  return (
    <CatalogManagerClient
      productTypes={types}
      categories={cats}
      sizeCharts={charts}
      products={products}
      variants={varRows}
      currency={commerce}
      lowStockThreshold={commerce.lowStockThreshold}
    />
  );
}
