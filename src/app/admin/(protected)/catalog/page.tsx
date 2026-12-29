import { db } from "@/db";
import { getSiteShell } from "@/lib/storefront";
import { CatalogManagerClient } from "@/components/admin/CatalogManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const { commerce } = await getSiteShell();
  const [types, cats, charts, varRowsRaw] = await Promise.all([
    db.productType.findMany({ orderBy: { sortOrder: "asc" } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.sizeChart.findMany(),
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

  const varRows = varRowsRaw.map((v) => ({
    id: v.id,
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
      variants={varRows}
      currency={commerce}
      lowStockThreshold={commerce.lowStockThreshold}
    />
  );
}
