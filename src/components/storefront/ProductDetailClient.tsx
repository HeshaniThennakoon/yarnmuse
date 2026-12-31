"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, Clock, Gift, ShieldAlert, X } from "lucide-react";
import type { CatalogProductDTO } from "@/lib/storefront";
import { formatLKR, type CurrencyConfig } from "@/lib/currency";
import { deriveStockStatus } from "@/lib/stock";
import { sortSizes } from "@/lib/utils";
import { SizeChartView } from "./SizeChartView";
import { useCart } from "./CartProvider";
import { ProductVisual3D } from "./ProductVisual3D";

export function ProductDetailClient({
  product,
  initialColorLabel,
  initialVariantId,
  currency,
  lowStockThreshold
}: {
  product: CatalogProductDTO;
  initialColorLabel?: string;
  initialVariantId?: string;
  currency: CurrencyConfig;
  lowStockThreshold: number;
}) {
  const { addItem, items, liveStockMap } = useCart();

  const initialVariant = initialVariantId
    ? product.variants.find((v) => v.id === initialVariantId)
    : undefined;

  const initialSwatch =
    (initialVariant?.colorValueId
      ? product.swatches.find((s) => s.id === initialVariant.colorValueId)
      : undefined) ??
    product.swatches.find(
      (s) => s.label.toLowerCase() === (initialColorLabel ?? "").toLowerCase()
    ) ??
    product.swatches[0];

  const [selectedColorId, setSelectedColorId] = useState<string>(initialSwatch?.id ?? "");

  const colorVariants = selectedColorId
    ? product.variants.filter((v) => v.colorValueId === selectedColorId)
    : product.variants;

  const sizes = sortSizes(
    Array.from(new Set(colorVariants.map((v) => v.sizeLabel).filter(Boolean))),
    product.sizeChart?.rows
  );

  const [selectedSize, setSelectedSize] = useState<string>(
    initialVariant?.sizeLabel && sizes.includes(initialVariant.sizeLabel)
      ? initialVariant.sizeLabel
      : sizes[0] ?? ""
  );
  const [customNote, setCustomNote] = useState("");
  const [addedBanner, setAddedBanner] = useState(false);
  const [viewMode, setViewMode] = useState<"3d" | "photo">("3d");

  const activeSwatch = product.swatches.find((s) => s.id === selectedColorId);
  const displayedImage =
    activeSwatch?.imageUrl || product.media[0]?.url || "/seed/brand-logo-card.png";
  const activeMediaType = activeSwatch?.mediaType ?? product.media[0]?.mediaType ?? "image";
  const activeModel3dUrl = activeSwatch?.model3dUrl ?? product.media[0]?.model3dUrl ?? "";
  const has3dOrClip = Boolean(activeModel3dUrl) && (activeMediaType === "model3d" || activeMediaType === "video");

  const activeVariant =
    colorVariants.find((v) => !v.sizeLabel || v.sizeLabel === selectedSize) ??
    colorVariants[0] ??
    product.variants[0];

  const liveOnHand =
    activeVariant && typeof liveStockMap[activeVariant.id] === "number"
      ? liveStockMap[activeVariant.id]
      : activeVariant?.onHandQty ?? 0;

  const stock = activeVariant
    ? deriveStockStatus(
        liveOnHand,
        activeVariant.reservedQty,
        lowStockThreshold,
        activeVariant.allowPreorder
      )
    : { status: "OUT_OF_STOCK" as const, availableQty: 0, label: "Out of Stock" };

  const inBagQty = activeVariant
    ? items.find((i) => i.variantId === activeVariant.id)?.qty ?? 0
    : 0;
  const maxReachedInBag =
    Boolean(activeVariant) &&
    !activeVariant?.allowPreorder &&
    stock.availableQty > 0 &&
    inBagQty >= stock.availableQty;

  const basePrice = activeVariant?.priceCents ?? 0;
  const salePrice = activeVariant?.salePriceCents ?? basePrice;
  const hasSale = salePrice < basePrice;

  function handleColorSelect(id: string) {
    setSelectedColorId(id);
    const nextColorVars = product.variants.filter((v) => v.colorValueId === id);
    const nextSizes = sortSizes(
      Array.from(new Set(nextColorVars.map((v) => v.sizeLabel).filter(Boolean))),
      product.sizeChart?.rows
    );
    if (nextSizes.length > 0 && !nextSizes.includes(selectedSize)) {
      setSelectedSize(nextSizes[0]);
    }
  }

  function handleAddToBag() {
    if (!activeVariant || stock.status === "OUT_OF_STOCK" || maxReachedInBag) return;
    const added = addItem({
      variantId: activeVariant.id,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      variantTitle: activeVariant.title,
      sku: activeVariant.sku,
      imageUrl: displayedImage,
      unitPriceCents: salePrice,
      qty: 1,
      isFragile: product.isFragile,
      allowGiftWrap: product.allowGiftWrap,
      customNote: customNote.trim() || undefined,
      maxStock: stock.availableQty,
      allowPreorder: activeVariant.allowPreorder
    });
    if (added) {
      setAddedBanner(true);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-28 lg:pb-12 space-y-8">
      <div className="text-xs text-[var(--ym-muted)]">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href={`/shop?type=${product.productType.slug}`} className="hover:underline">
          {product.productType.name}
        </Link>{" "}
        / <span className="text-[var(--ym-ink)]">{product.title}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Product Photo / 3D View synced to color/finish swatch */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4">
            {has3dOrClip && (
              <div className="absolute right-4 top-4 z-20 inline-flex rounded-full border border-[var(--ym-border)] bg-[var(--ym-bg)]/90 p-1 text-[11px] font-semibold shadow-sm backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setViewMode("3d")}
                  className={`rounded-full px-3 py-1 transition ${
                    viewMode === "3d"
                      ? "bg-[var(--ym-ink)] text-[var(--ym-bg)]"
                      : "text-[var(--ym-muted)]"
                  }`}
                >
                  {activeMediaType === "video" ? "Clip View" : "3D View"}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("photo")}
                  className={`rounded-full px-3 py-1 transition ${
                    viewMode === "photo"
                      ? "bg-[var(--ym-ink)] text-[var(--ym-bg)]"
                      : "text-[var(--ym-muted)]"
                  }`}
                >
                  Photo
                </button>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${displayedImage}-${activeModel3dUrl}-${viewMode}-${selectedColorId}`}
                initial={{ opacity: 0, scale: 0.94, rotate: -2.5 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.97, rotate: 2 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="aspect-square w-full rounded-2xl bg-[var(--ym-bg)] overflow-hidden"
              >
                <ProductVisual3D
                  imageUrl={displayedImage}
                  mediaType={viewMode === "3d" ? activeMediaType : "image"}
                  model3dUrl={viewMode === "3d" ? activeModel3dUrl : ""}
                  alt={activeSwatch ? `${product.title} — ${activeSwatch.label}` : product.title}
                  className="h-full w-full object-contain"
                />
              </motion.div>
            </AnimatePresence>
          </div>
          {product.swatches.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => handleColorSelect(sw.id)}
                  className={`overflow-hidden rounded-xl border p-1 transition ${
                    sw.id === selectedColorId
                      ? "border-[var(--ym-ink)] ring-1 ring-[var(--ym-taupe)]"
                      : "border-[var(--ym-border)] opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={sw.imageUrl} alt={sw.label} className="aspect-square w-full rounded-lg object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Adaptive Product Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--ym-wash)] border border-[var(--ym-border)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ym-taupe)]">
                {product.productType.name}
              </span>
              {product.isFragile && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                  <ShieldAlert className="h-3 w-3" /> Fragile · Protected Packaging
                </span>
              )}
              {product.leadTimeDays > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ym-surface)] border border-[var(--ym-border)] px-2.5 py-0.5 text-[11px] text-[var(--ym-muted)]">
                  <Clock className="h-3 w-3" /> Made to order: {product.leadTimeDays} days
                </span>
              )}
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[var(--ym-ink)]">
              {product.title}
            </h1>
            {product.subtitle && (
              <p className="text-sm text-[var(--ym-muted)]">{product.subtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-[var(--ym-ink)]">
              {formatLKR(salePrice, currency)}
            </span>
            {hasSale && (
              <span className="text-base text-[var(--ym-muted)] line-through">
                {formatLKR(basePrice, currency)}
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                stock.status === "IN_STOCK"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : stock.status === "LOW_STOCK"
                  ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300"
                  : stock.status === "PREORDER"
                  ? "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300"
                  : "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              {stock.label}
              {stock.availableQty > 0 ? ` · ${stock.availableQty} left` : ""}
            </span>
          </div>

          {/* Swatches (Color / Yarn / Finish / Box Theme) */}
          {product.swatches.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--ym-ink)]">
                Select Option: <span className="text-[var(--ym-muted)] font-normal">{activeSwatch?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.swatches.map((sw) => {
                  const active = sw.id === selectedColorId;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => handleColorSelect(sw.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-[var(--ym-ink)] bg-[var(--ym-wash)]"
                          : "border-[var(--ym-border)] bg-[var(--ym-surface)] hover:bg-[var(--ym-bg)]"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: sw.hexColor }}
                      />
                      {sw.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sizes (if applicable for this product type) */}
          {sizes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--ym-ink)]">
                Size: <span className="text-[var(--ym-muted)] font-normal">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((sz) => {
                  const active = sz === selectedSize;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className="min-w-[52px] rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition"
                      style={
                        active
                          ? { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)", borderColor: "var(--ym-ink)" }
                          : { backgroundColor: "var(--ym-surface)", color: "var(--ym-ink)", borderColor: "var(--ym-border)" }
                      }
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Note for Crochet / Gift Boxes */}
          {product.productType.allowCustomNote && (
            <label className="block space-y-1.5 text-xs font-medium">
              <span>Custom Note / Color Request (Optional)</span>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="e.g., Add initials, preferred yarn shade, or occasion note..."
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3.5 py-2.5 text-xs"
              />
            </label>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={stock.status === "OUT_OF_STOCK" || maxReachedInBag}
            onClick={handleAddToBag}
            style={
              stock.status === "OUT_OF_STOCK" || maxReachedInBag
                ? undefined
                : { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }
            }
            className="w-full rounded-full py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:border disabled:border-[var(--ym-border)] disabled:bg-[var(--ym-wash)] disabled:text-[var(--ym-muted)]"
          >
            {stock.status === "OUT_OF_STOCK"
              ? "Out of Stock"
              : maxReachedInBag
              ? `Max Available (${stock.availableQty}) in Bag`
              : stock.status === "PREORDER"
              ? `Pre-Order · ${formatLKR(salePrice, currency)}`
              : `Add to Bag · ${formatLKR(salePrice, currency)}`}
          </motion.button>

          <AnimatePresence>
            {addedBanner && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  className="relative w-full max-w-md rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-6 shadow-2xl space-y-4"
                >
                  <button
                    type="button"
                    onClick={() => setAddedBanner(false)}
                    aria-label="Close"
                    className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ym-border)] text-[var(--ym-muted)] hover:bg-[var(--ym-wash)] hover:text-[var(--ym-ink)]"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="flex items-start gap-3 pr-8">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                      <Check className="h-5 w-5" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-heading text-xl font-semibold text-[var(--ym-ink)]">
                        Added to Your Bag
                      </h3>
                      <p className="text-xs text-[var(--ym-muted)]">
                        {product.title}
                        {activeVariant ? ` · ${activeVariant.title}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Link
                      href="/cart"
                      onClick={() => setAddedBanner(false)}
                      style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                      className="flex-1 rounded-full px-5 py-2.5 text-center text-xs font-semibold transition hover:opacity-90"
                    >
                      View Bag →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setAddedBanner(false)}
                      className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2.5 text-xs font-semibold text-[var(--ym-ink)] hover:opacity-85"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {product.allowGiftWrap && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)]/70 px-3.5 py-2.5 text-xs text-[var(--ym-muted)]">
              <Gift className="h-4 w-4 text-[var(--ym-taupe)] shrink-0" />
              <span>Gift wrap, personal card note &amp; price-hidden packing slip available at checkout.</span>
            </div>
          )}

          {/* Description, Specs & Care (Auto-adapts for Clothing vs Jewelry vs Crochet vs Gifts!) */}
          <div className="space-y-3 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 text-xs">
            <p className="leading-relaxed text-[var(--ym-ink)]">{product.description}</p>
            {Object.keys(product.specs).length > 0 && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--ym-border)]">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k}>
                    <dt className="uppercase tracking-wider text-[10px] text-[var(--ym-muted)]">{k}</dt>
                    <dd className="font-semibold text-[var(--ym-ink)]">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {product.careNotes && (
              <div className="pt-2 border-t border-[var(--ym-border)] text-[var(--ym-muted)]">
                <strong className="text-[var(--ym-ink)]">Care:</strong> {product.careNotes}
              </div>
            )}
            {activeVariant && (
              <div className="pt-1 font-mono text-[10px] text-[var(--ym-muted)]">
                SKU: {activeVariant.sku}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Size Chart Shown With Garment Diagram/Image — ONLY when enabled for this Product Type (Clothing!) */}
      {product.productType.showSizeChart && product.sizeChart && (
        <SizeChartView
          chart={product.sizeChart}
          selectedSize={selectedSize}
          onSelectSize={sizes.length > 0 ? setSelectedSize : undefined}
        />
      )}

      {!product.productType.showSizeChart && product.isFragile && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 text-xs text-[var(--ym-muted)]">
          <AlertTriangle className="h-4 w-4 text-[var(--ym-gold)] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[var(--ym-ink)]">Jewelry &amp; Gift Protection:</strong> Every ornament, earring, pendant, and gift box is cushioned and sealed in protective packaging for safe Sri Lankan courier delivery.
          </div>
        </div>
      )}
    </div>
  );
}
