import Link from "next/link";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { ProductCard } from "@/components/storefront/ProductCard";
import { getCatalogProducts, getCategoriesAndTypes, getSiteShell } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams
}: {
  searchParams: Promise<{ type?: string; category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const [{ commerce }, { productTypes }, products] = await Promise.all([
    getSiteShell(),
    getCategoriesAndTypes(),
    getCatalogProducts({
      typeSlug: sp.type,
      categorySlug: sp.category,
      search: sp.q
    })
  ]);

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col gap-4 border-b border-[var(--ym-border)] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-heading text-4xl font-semibold text-[var(--ym-ink)]">
              Shop Collection
            </h1>
            <p className="text-sm text-[var(--ym-muted)]">
              {products.length} item{products.length === 1 ? "" : "s"} · Prices in {commerce.currencyCode} ({commerce.currencySymbol})
            </p>
          </div>
          <form method="GET" action="/shop" className="flex gap-2">
            {sp.type && <input type="hidden" name="type" value={sp.type} />}
            <input
              type="search"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Search shirts, earrings, crochet..."
              className="w-full sm:w-64 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-4 py-2 text-xs focus:outline-none"
            />
            <button
              type="submit"
              style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
              className="rounded-full px-4 py-2 text-xs font-semibold"
            >
              Search
            </button>
          </form>
        </div>

        {/* Product Type Filter Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Link
            href="/shop"
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              !sp.type
                ? "border-[var(--ym-ink)] bg-[var(--ym-ink)] text-[var(--ym-bg)]"
                : "border-[var(--ym-border)] bg-[var(--ym-surface)] text-[var(--ym-ink)]"
            }`}
          >
            All Items
          </Link>
          {productTypes.map((pt) => {
            const active = sp.type === pt.slug;
            return (
              <Link
                key={pt.id}
                href={`/shop?type=${pt.slug}`}
                className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--ym-ink)] bg-[var(--ym-ink)] text-[var(--ym-bg)]"
                    : "border-[var(--ym-border)] bg-[var(--ym-surface)] text-[var(--ym-ink)] hover:bg-[var(--ym-wash)]"
                }`}
              >
                {pt.name}
              </Link>
            );
          })}
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={commerce}
                lowStockThreshold={commerce.lowStockThreshold}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--ym-border)] bg-[var(--ym-surface)] p-12 text-center text-sm text-[var(--ym-muted)]">
            No matching items found. Try clearing your filter or search query.
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
