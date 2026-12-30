import Link from "next/link";
import { Gift, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { HeroRackShowcase } from "@/components/storefront/HeroRackShowcase";
import {
  getCatalogProducts,
  getCategoriesAndTypes,
  getHomeSections,
  getSiteShell
} from "@/lib/storefront";

export const dynamic = "force-dynamic";

type HomeSection = {
  id: string;
  type: string;
  enabled: boolean;
  config?: Record<string, unknown> | null;
};

type HomeProductType = {
  id: string;
  slug: string;
  name: string;
};

export default async function HomePage() {
  const [{ store, commerce, dbReady }, sections, products, { productTypes }] = await Promise.all([
    getSiteShell(),
    getHomeSections(),
    getCatalogProducts({ featuredOnly: true }),
    getCategoriesAndTypes()
  ]);

  const fallbackSections: HomeSection[] = [
    {
      id: "hero",
      type: "hero",
      enabled: true,
      config: {
        eyebrow: store.tagline,
        headline: "Clothing, Crochet & Keepsake Gifts",
        subtitle:
          "Breathable Sri Lankan linen, artisan yarn crafts, delicate earrings & pendants, and curated gift boxes — delivered islandwide with Cash on Delivery & Bank Transfer.",
        ctaLabel: "Shop Collection",
        ctaHref: "/shop",
        secondaryLabel: "Track My Order",
        secondaryHref: "/track"
      }
    },
    { id: "cats", type: "categories", enabled: true, config: {} },
    { id: "feat", type: "featured_products", enabled: true, config: {} },
    {
      id: "ty",
      type: "thankyou_card",
      enabled: true,
      config: {
        heading: "From Us To You — 20% Off Your Next Order",
        body: "Use code THANKYOU20 after your first order, or enter our seasonal giveaway for a chance to win a curated gift box!",
        imageUrl: "/seed/brand-thankyou-card.jpg",
        ctaLabel: "Enter Giveaway",
        ctaHref: "/giveaway/handmade-gift-draw"
      }
    },
    { id: "trust", type: "trust_badges", enabled: true, config: {} }
  ];

  const activeSections: HomeSection[] = (sections.length > 0 ? sections : fallbackSections).filter(
    (s: HomeSection) => s.enabled
  );

  return (
    <>
      {!dbReady && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900">
          Database is not connected yet. Follow the setup steps to start PostgreSQL and run{" "}
          <code className="font-mono font-semibold">npm run db:push</code> and{" "}
          <code className="font-mono font-semibold">npm run db:seed</code> to activate live catalog &amp; Admin Panel.
        </div>
      )}

      {activeSections.map((sec: HomeSection) => {
        const cfg = (sec.config ?? {}) as Record<string, string>;

        if (sec.type === "hero") {
          if (products.length > 0) {
            return (
              <HeroRackShowcase
                key={sec.id}
                products={products}
                currency={commerce}
                lowStockThreshold={commerce.lowStockThreshold}
                eyebrow={cfg.eyebrow || store.tagline}
                headline={cfg.headline || "Curated With Love"}
                ctaHref={cfg.ctaHref || "/shop"}
              />
            );
          }

          return (
            <section
              key={sec.id}
              style={{
                background:
                  "linear-gradient(125deg, var(--ym-blush) 0%, var(--ym-wash) 56%, var(--ym-bg) 100%)"
              }}
              className="border-b border-[var(--ym-border)]"
            >
              <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-16 lg:py-20">
                <div className="space-y-4 md:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)]/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ym-taupe)]">
                    <Sparkles className="h-3 w-3" />
                    {cfg.eyebrow || store.tagline}
                  </span>
                  <h1 className="font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--ym-ink)] sm:text-5xl lg:text-6xl">
                    {cfg.headline || "Curated With Love"}
                  </h1>
                  <p className="max-w-xl text-sm leading-relaxed text-[var(--ym-muted)] sm:text-base">
                    {cfg.subtitle || store.seoDescription}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href={cfg.ctaHref || "/shop"}
                      style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                      className="rounded-full px-6 py-3 text-xs font-semibold tracking-wide transition hover:opacity-90 sm:text-sm"
                    >
                      {cfg.ctaLabel || "Shop Collection"}
                    </Link>
                    <Link
                      href={cfg.secondaryHref || "/track"}
                      className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-6 py-3 text-xs font-semibold text-[var(--ym-ink)] transition hover:bg-[var(--ym-wash)] sm:text-sm"
                    >
                      {cfg.secondaryLabel || "Track My Order"}
                    </Link>
                  </div>
                </div>

                <div className="md:col-span-5 flex justify-center">
                  <div className="relative overflow-hidden rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 shadow-sm max-w-sm w-full">
                    <img
                      src={store.lightLogoUrl || "/seed/brand-logo-card.png"}
                      alt={store.brandName}
                      className="aspect-square w-full rounded-2xl object-contain bg-[var(--ym-blush)]/40"
                    />
                    <div className="mt-3 flex items-center justify-between text-xs text-[var(--ym-muted)]">
                      <span className="font-medium text-[var(--ym-ink)]">Islandwide Sri Lanka</span>
                      <span>COD &amp; Bank Transfer</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === "categories" && productTypes.length > 0) {
          return (
            <section key={sec.id} className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-3xl font-semibold text-[var(--ym-ink)]">
                    Curated Worlds of Craft
                  </h2>
                  <p className="text-xs text-[var(--ym-muted)] sm:text-sm">
                    From breathable linen &amp; cozy crochet to keepsake jewelry &amp; thoughtful gifts — all in one cart.
                  </p>
                </div>
                <Link href="/shop" className="text-xs font-semibold text-[var(--ym-cta)] hover:underline whitespace-nowrap">
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {productTypes.map((pt: HomeProductType) => (
                  <Link
                    key={pt.id}
                    href={`/shop?type=${pt.slug}`}
                    className="group rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 transition hover:bg-[var(--ym-wash)]"
                  >
                    <div className="font-heading text-xl font-semibold text-[var(--ym-ink)] group-hover:translate-x-0.5 transition">
                      {pt.name}
                    </div>
                    <span className="mt-3 inline-block text-xs font-semibold text-[var(--ym-taupe)]">
                      Explore collection →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (sec.type === "featured_products") {
          return (
            <section key={sec.id} className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-3xl font-semibold text-[var(--ym-ink)]">
                    Featured Pieces
                  </h2>
                  <p className="text-xs text-[var(--ym-muted)] sm:text-sm">
                    Tap any color or finish dot under an item to preview that colorway live.
                  </p>
                </div>
                <Link href="/shop" className="text-xs font-semibold text-[var(--ym-cta)] hover:underline whitespace-nowrap">
                  Shop all →
                </Link>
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
                <div className="rounded-2xl border border-dashed border-[var(--ym-border)] bg-[var(--ym-surface)] p-10 text-center text-sm text-[var(--ym-muted)]">
                  No products published yet. Start PostgreSQL, run{" "}
                  <code className="font-mono font-semibold">npm run db:seed</code>, or add products from{" "}
                  <Link href="/admin/catalog" className="underline text-[var(--ym-ink)]">
                    Admin → Catalog
                  </Link>
                  .
                </div>
              )}
            </section>
          );
        }

        if (sec.type === "thankyou_card") {
          return (
            <section key={sec.id} className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
              <div className="overflow-hidden rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-wash)] grid md:grid-cols-12 items-center">
                <div className="p-6 sm:p-10 md:col-span-6 space-y-3">
                  <span className="inline-block rounded-full bg-[var(--ym-surface)] border border-[var(--ym-border)] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[var(--ym-taupe)]">
                    Appreciation &amp; Giveaways
                  </span>
                  <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[var(--ym-ink)]">
                    {cfg.heading || "From Us To You — 20% Off"}
                  </h2>
                  <p className="text-sm text-[var(--ym-muted)] leading-relaxed">
                    {cfg.body || "Use code THANKYOU20 on your next order."}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href={cfg.ctaHref || "/giveaway/handmade-gift-draw"}
                      style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                      className="rounded-full px-5 py-2.5 text-xs font-semibold hover:opacity-90"
                    >
                      {cfg.ctaLabel || "Enter Giveaway"}
                    </Link>
                    <Link
                      href="/shop"
                      className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-5 py-2.5 text-xs font-semibold text-[var(--ym-ink)]"
                    >
                      Use THANKYOU20
                    </Link>
                  </div>
                </div>
                <div className="md:col-span-6">
                  <img
                    src={cfg.imageUrl || "/seed/brand-thankyou-card.jpg"}
                    alt="Thank you card"
                    className="h-full w-full object-cover max-h-80 md:max-h-96"
                  />
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === "trust_badges") {
          return (
            <section
              key={sec.id}
              className="border-t border-[var(--ym-border)] bg-[var(--ym-surface)]/70"
            >
              <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 text-xs">
                <div className="flex items-start gap-3">
                  <Truck className="h-5 w-5 text-[var(--ym-taupe)] shrink-0" />
                  <div>
                    <div className="font-semibold text-[var(--ym-ink)]">Islandwide Delivery</div>
                    <div className="text-[var(--ym-muted)]">All 25 Sri Lankan districts</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-[var(--ym-taupe)] shrink-0" />
                  <div>
                    <div className="font-semibold text-[var(--ym-ink)]">COD &amp; Bank Transfer</div>
                    <div className="text-[var(--ym-muted)]">Safe checkout with slip review</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Gift className="h-5 w-5 text-[var(--ym-taupe)] shrink-0" />
                  <div>
                    <div className="font-semibold text-[var(--ym-ink)]">Gift Wrap &amp; Cards</div>
                    <div className="text-[var(--ym-muted)]">Custom note · hide prices on slip</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="h-5 w-5 text-[var(--ym-taupe)] shrink-0" />
                  <div>
                    <div className="font-semibold text-[var(--ym-ink)]">Live Order Tracking</div>
                    <div className="text-[var(--ym-muted)]">Step-by-step milestone updates</div>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        return null;
      })}
    </>
  );
}
