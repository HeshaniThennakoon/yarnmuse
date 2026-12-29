import { notFound } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getCatalogProducts, getSiteShell } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
}) {
  const { slug } = await params;
  const { color } = await searchParams;
  const [{ commerce }, allProducts] = await Promise.all([
    getSiteShell(),
    getCatalogProducts()
  ]);

  const product = allProducts.find((p) => p.slug === slug);
  if (!product) notFound();

  return (
    <StorefrontShell>
      <ProductDetailClient
        product={product}
        initialColorLabel={color}
        currency={commerce}
        lowStockThreshold={commerce.lowStockThreshold}
      />
    </StorefrontShell>
  );
}
