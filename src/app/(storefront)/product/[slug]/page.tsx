import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getCatalogProducts, getSiteShell } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string; variant?: string }>;
}) {
  const { slug } = await params;
  const { color, variant } = await searchParams;
  const [{ commerce }, allProducts] = await Promise.all([
    getSiteShell(),
    getCatalogProducts()
  ]);

  const product = allProducts.find((p) => p.slug === slug);
  if (!product) notFound();

  return (
    <ProductDetailClient
      product={product}
      initialColorLabel={color}
      initialVariantId={variant}
      currency={commerce}
      lowStockThreshold={commerce.lowStockThreshold}
    />
  );
}
