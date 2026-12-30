"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CatalogProductDTO } from "@/lib/storefront";
import { formatLKR, type CurrencyConfig } from "@/lib/currency";
import { deriveStockStatus } from "@/lib/stock";

export function ProductCard({
  product,
  currency,
  lowStockThreshold
}: {
  product: CatalogProductDTO;
  currency: CurrencyConfig;
  lowStockThreshold: number;
}) {
  const [selectedColorId, setSelectedColorId] = useState<string>(
    product.swatches[0]?.id ?? ""
  );

  const activeSwatch = product.swatches.find((s) => s.id === selectedColorId);
  const displayedImage =
    activeSwatch?.imageUrl || product.media[0]?.url || "/seed/brand-logo-card.png";

  const colorVariants = selectedColorId
    ? product.variants.filter((v) => v.colorValueId === selectedColorId)
    : product.variants;

  const activeVariants = colorVariants.length > 0 ? colorVariants : product.variants;
  const totalOnHand = activeVariants.reduce((sum, v) => sum + v.onHandQty, 0);
  const totalReserved = activeVariants.reduce((sum, v) => sum + v.reservedQty, 0);
  const allowPreorder = activeVariants.some((v) => v.allowPreorder);
  const stock = deriveStockStatus(totalOnHand, totalReserved, lowStockThreshold, allowPreorder);

  const sampleVariant = activeVariants[0] ?? product.variants[0];
  const basePrice = sampleVariant?.priceCents ?? 0;
  const salePrice = sampleVariant?.salePriceCents ?? basePrice;
  const hasSale = salePrice < basePrice;
  const pct = hasSale && basePrice > 0 ? Math.round(((basePrice - salePrice) / basePrice) * 100) : 0;

  const detailHref = activeSwatch
    ? `/product/${product.slug}?color=${encodeURIComponent(activeSwatch.label)}`
    : `/product/${product.slug}`;

  const badgeClass =
    stock.status === "IN_STOCK"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
      : stock.status === "LOW_STOCK"
      ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
      : stock.status === "PREORDER"
      ? "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800"
      : "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800";

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] transition-shadow hover:shadow-lg"
    >
      <Link
        href={detailHref}
        className="relative aspect-[4/4] overflow-hidden border-b border-[var(--ym-border)] bg-[var(--ym-bg)]"
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={displayedImage}
            src={displayedImage}
            alt={activeSwatch ? `${product.title} — ${activeSwatch.label}` : product.title}
            initial={{ opacity: 0, scale: 0.95, rotate: -1.5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 1.02, rotate: 1.5 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </AnimatePresence>
        <span
          className={`absolute left-2.5 top-2.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
        >
          {stock.label}
        </span>
        {hasSale && (
          <span
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
          >
            -{pct}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <div className="space-y-0.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ym-muted)]">
            {product.category?.name ?? product.productType.name}
          </p>
          <Link
            href={detailHref}
            className="block truncate text-sm font-semibold text-[var(--ym-ink)] hover:underline"
          >
            {product.title}
          </Link>
        </div>

        {/* Interactive Color / Finish Swatches — switches image & stock live! */}
        {product.swatches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {product.swatches.map((sw) => {
              const active = sw.id === selectedColorId;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setSelectedColorId(sw.id)}
                  title={sw.label}
                  aria-label={`Preview ${sw.label}`}
                  className="h-5 w-5 rounded-full transition"
                  style={{
                    backgroundColor: sw.hexColor,
                    border: active ? "2px solid var(--ym-ink)" : "1px solid var(--ym-border)",
                    boxShadow: active
                      ? "0 0 0 2px var(--ym-surface), 0 0 0 3.5px var(--ym-taupe)"
                      : "none"
                  }}
                />
              );
            })}
            {activeSwatch && (
              <span className="text-[11px] text-[var(--ym-muted)]">{activeSwatch.label}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-1 tabular-nums">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-[var(--ym-ink)]">
              {formatLKR(salePrice, currency)}
            </span>
            {hasSale && (
              <span className="text-xs text-[var(--ym-muted)] line-through">
                {formatLKR(basePrice, currency)}
              </span>
            )}
          </div>
          {product.isFragile && (
            <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--ym-muted)]">
              Fragile
            </span>
          )}
        </div>

        <Link
          href={detailHref}
          className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] py-2 text-center text-xs font-semibold text-[var(--ym-ink)] transition hover:bg-[var(--ym-blush)]"
        >
          {product.productType.showSizeChart ? "View Size Chart & Buy" : "View Details & Buy"}
        </Link>
      </div>
    </motion.article>
  );
}
