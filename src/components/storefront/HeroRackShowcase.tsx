"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import type { CatalogProductDTO } from "@/lib/storefront";
import { formatLKR, type CurrencyConfig } from "@/lib/currency";
import { deriveStockStatus } from "@/lib/stock";
import { sortSizes } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { ProductVisual3D } from "./ProductVisual3D";

type HeroRackShowcaseProps = {
  products: CatalogProductDTO[];
  currency: CurrencyConfig;
  lowStockThreshold: number;
  eyebrow: string;
  headline: string;
  ctaHref: string;
};

function HangerHook() {
  return (
    <svg
      viewBox="0 0 180 62"
      className="mx-auto h-14 w-40 shrink-0 drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ym-brass-hook" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2CC" />
          <stop offset="35%" stopColor="#D4A853" />
          <stop offset="70%" stopColor="#9B7228" />
          <stop offset="100%" stopColor="#E6C27A" />
        </linearGradient>
        <linearGradient id="ym-wood-body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8A6B52" />
          <stop offset="45%" stopColor="#634834" />
          <stop offset="100%" stopColor="#3B291C" />
        </linearGradient>
        <linearGradient id="ym-wood-highlight" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D8BFA8" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#F5E4D3" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#D8BFA8" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Brass Hook */}
      <path
        d="M90 3 C101 3 103 14 94 19 C90 21 90 24 90 28"
        fill="none"
        stroke="url(#ym-brass-hook)"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      {/* Hook Tip & Swivel Collar */}
      <circle cx="88" cy="4.5" r="2" fill="#FFF2CC" />
      <rect x="85.5" y="26" width="9" height="4.5" rx="2" fill="url(#ym-brass-hook)" />

      {/* Contoured Wooden Shoulders with Strap Notches */}
      <path
        d="M90 29 C72 29, 50 38, 16 50 C11 52, 12 58, 19 57 L40 53 L43 50 L47 50 L50 53 C68 48, 80 46, 90 46 C100 46, 112 48, 130 53 L133 50 L137 50 L140 53 L161 57 C168 58, 169 52, 164 50 C130 38, 108 29, 90 29 Z"
        fill="url(#ym-wood-body)"
        stroke="#2A1C13"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      {/* Top Bevel Wood Highlight */}
      <path
        d="M17 51 C50 39, 72 30.5, 90 30.5 C108 30.5, 130 39, 163 51"
        fill="none"
        stroke="url(#ym-wood-highlight)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Slot positions along the horizontal brass rail (centered active item)
function getSlotTransform(offset: number) {
  if (offset <= -2) {
    return { xPercent: -195, scale: 0.52, opacity: 0, zIndex: 5 };
  }
  if (offset === -1) {
    return { xPercent: -105, scale: 0.68, opacity: 0.75, zIndex: 20 };
  }
  if (offset === 0) {
    return { xPercent: 0, scale: 1, opacity: 1, zIndex: 30 };
  }
  if (offset === 1) {
    return { xPercent: 105, scale: 0.68, opacity: 0.75, zIndex: 20 };
  }
  return { xPercent: 195, scale: 0.52, opacity: 0, zIndex: 5 };
}

export function HeroRackShowcase({
  products,
  currency,
  lowStockThreshold
}: HeroRackShowcaseProps) {
  const { addItem, items, liveStockMap } = useCart();
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedColorByProduct, setSelectedColorByProduct] = useState<Record<string, string>>({});
  const [selectedSizeByProduct, setSelectedSizeByProduct] = useState<Record<string, string>>({});
  const wheelLockRef = useRef<number>(0);

  // Subtle 3D mouse parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const bgTextX = useTransform(smoothX, [-0.5, 0.5], [22, -22]);
  const bgTextY = useTransform(smoothY, [-0.5, 0.5], [12, -12]);
  const itemRotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);

  if (products.length === 0) return null;

  const total = products.length;
  const wrappedActive = ((activeIndex % total) + total) % total;
  const activeProduct = products[wrappedActive];

  const activeColorId =
    selectedColorByProduct[activeProduct.id] ?? activeProduct.swatches[0]?.id ?? "";

  const colorVariants = activeColorId
    ? activeProduct.variants.filter((v) => v.colorValueId === activeColorId)
    : activeProduct.variants;

  const sizes = sortSizes(
    Array.from(new Set(colorVariants.map((v) => v.sizeLabel).filter(Boolean))),
    activeProduct.sizeChart?.rows
  );

  const activeSize =
    selectedSizeByProduct[activeProduct.id] && sizes.includes(selectedSizeByProduct[activeProduct.id])
      ? selectedSizeByProduct[activeProduct.id]
      : sizes[0] ?? "";

  const activeSwatch = activeProduct.swatches.find((s) => s.id === activeColorId);
  const activeImage =
    activeSwatch?.imageUrl || activeProduct.media[0]?.url || "/seed/brand-logo-card.png";

  const activeVariant =
    colorVariants.find((v) => !v.sizeLabel || v.sizeLabel === activeSize) ??
    colorVariants[0] ??
    activeProduct.variants[0];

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

  const watermarkWord = (
    activeProduct.category?.name ||
    activeProduct.productType.slug ||
    "YARNMUSE"
  )
    .split(" ")[0]
    .toUpperCase();

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePrev() {
    setActiveIndex((i) => i - 1);
  }

  function handleNext() {
    setActiveIndex((i) => i + 1);
  }

  function handleWheel(e: React.WheelEvent<HTMLElement>) {
    if (total <= 1) return;
    if (Math.abs(e.deltaX) > 16 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const now = Date.now();
      if (now - wheelLockRef.current < 340) return;
      wheelLockRef.current = now;
      if (e.deltaX > 0) handleNext();
      else handlePrev();
    }
  }

  function handleAddToBag() {
    if (!activeVariant || stock.status === "OUT_OF_STOCK" || maxReachedInBag) return;
    addItem({
      variantId: activeVariant.id,
      productId: activeProduct.id,
      slug: activeProduct.slug,
      title: activeProduct.title,
      variantTitle: activeVariant.title,
      sku: activeVariant.sku,
      imageUrl: activeImage,
      unitPriceCents: salePrice,
      qty: 1,
      isFragile: activeProduct.isFragile,
      allowGiftWrap: activeProduct.allowGiftWrap,
      maxStock: stock.availableQty,
      allowPreorder: activeVariant.allowPreorder
    });
  }

  function getVisualFor(p: CatalogProductDTO) {
    const cId = selectedColorByProduct[p.id] ?? p.swatches[0]?.id;
    const sw = p.swatches.find((s) => s.id === cId);
    const fallbackMedia = p.media[0];
    return {
      imageUrl: sw?.imageUrl || fallbackMedia?.url || "/seed/brand-logo-card.png",
      mediaType: sw?.mediaType ?? fallbackMedia?.mediaType ?? "image",
      model3dUrl: sw?.model3dUrl ?? fallbackMedia?.model3dUrl ?? ""
    };
  }

  // Render continuous virtual rack slots centered around activeIndex
  const slotOffsets = total === 1 ? [0] : [-2, -1, 0, 1, 2];

  return (
    <section
      onMouseMove={handleMouseMove}
      onWheel={handleWheel}
      style={{
        background:
          "linear-gradient(125deg, var(--ym-ink) 0%, #3A302B 48%, var(--ym-cta) 100%)",
        perspective: "1200px"
      }}
      className="relative min-h-[78vh] flex flex-col justify-between overflow-hidden border-b border-[var(--ym-border)] text-[var(--ym-bg)]"
    >
      {/* Subtle Botanical Depth Silhouette */}
      <svg
        viewBox="0 0 600 600"
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[85%] w-auto opacity-20"
      >
        <path
          d="M120 600 C130 420, 210 260, 340 120 C240 280, 220 440, 260 600 Z"
          fill="var(--ym-blush)"
        />
        <path
          d="M40 600 C60 440, 120 310, 240 190 C140 340, 120 470, 150 600 Z"
          fill="var(--ym-taupe)"
        />
        <path
          d="M220 600 C250 470, 330 350, 450 260 C340 380, 310 490, 330 600 Z"
          fill="var(--ym-blush)"
        />
      </svg>

      {/* Top Brushed Brass Hanging Rail */}
      <div
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(180deg, #FFF3D1 0%, #D4A853 45%, #7A581B 100%)"
        }}
        className="relative z-20 mx-auto mt-6 h-[5px] w-[94%] max-w-7xl rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.45)] opacity-90"
      />

      {/* Giant Background Watermark Typography */}
      <motion.div
        style={{ x: bgTextX, y: bgTextY }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
      >
        <AnimatePresence mode="wait">
          <motion.span
            key={watermarkWord}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 0.12, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            style={{ color: "var(--ym-blush)" }}
            className="font-heading text-[24vw] sm:text-[17vw] font-bold tracking-widest leading-none whitespace-nowrap"
          >
            {watermarkWord}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      {/* Continuous Sliding Rack Track (Both Hanger & Cloth Move Together Along the Rail) */}
      <motion.div
        drag={total > 1 ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.2}
        onDragEnd={(_, info) => {
          if (info.offset.x < -45 || info.velocity.x < -280) handleNext();
          else if (info.offset.x > 45 || info.velocity.x > 280) handlePrev();
        }}
        className="relative z-20 mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 cursor-grab active:cursor-grabbing"
      >
        <div className="relative h-[300px] sm:h-[360px] lg:h-[420px] w-full">
          {slotOffsets.map((offset) => {
            const virtualIdx = activeIndex + offset;
            const prodIdx = ((virtualIdx % total) + total) % total;
            const p = products[prodIdx];
            const isCenter = offset === 0;
            const visual = getVisualFor(p);
            const t = getSlotTransform(offset);
            const swLabel =
              p.swatches.find((s) => s.id === (selectedColorByProduct[p.id] ?? p.swatches[0]?.id))?.label ?? "";

            return (
              <motion.div
                key={virtualIdx}
                initial={false}
                animate={{
                  x: `${t.xPercent}%`,
                  scale: t.scale,
                  opacity: t.opacity
                }}
                transition={{
                  type: "spring",
                  stiffness: 170,
                  damping: 24,
                  mass: 0.9
                }}
                style={{
                  zIndex: t.zIndex,
                  transformOrigin: "top center",
                  rotateY: isCenter ? itemRotateY : 0
                }}
                className="absolute left-1/2 -translate-x-1/2 -top-1 flex flex-col items-center"
              >
                <HangerHook />
                {isCenter ? (
                  <div className="group -mt-2 relative h-64 w-64 sm:h-80 sm:w-80 lg:h-96 lg:w-96">
                    <ProductVisual3D
                      imageUrl={visual.imageUrl}
                      mediaType={visual.mediaType === "video" ? "image" : visual.mediaType}
                      model3dUrl={visual.mediaType === "video" ? "" : visual.model3dUrl}
                      alt={p.title}
                      style={{ filter: "drop-shadow(0 28px 36px rgba(0,0,0,0.45))" }}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <Link
                      href={`/product/${p.slug}${swLabel ? `?color=${encodeURIComponent(swLabel)}` : ""}`}
                      aria-label={`View ${p.title}`}
                      className="absolute bottom-2 right-2 rounded-full border border-[var(--ym-blush)]/40 bg-black/35 px-3 py-1 text-[10px] font-semibold text-[var(--ym-bg)] opacity-0 backdrop-blur-sm transition group-hover:opacity-100"
                    >
                      View →
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveIndex(virtualIdx)}
                    className="-mt-2 hidden md:block cursor-pointer"
                    aria-label={`Select ${p.title}`}
                  >
                    <img
                      src={visual.imageUrl}
                      alt={p.title}
                      style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.35))" }}
                      className="h-64 w-64 sm:h-80 sm:w-80 lg:h-96 lg:w-96 object-contain"
                    />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Bottom HUD Overlay: Left (Title, Price, Sizes, Add to Bag) & Right (Swatches, Prev/Next) */}
      <div className="relative z-30 mx-auto w-full max-w-7xl px-4 pb-8 pt-2 sm:px-6 lg:pb-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          {/* Bottom-Left Controls */}
          <div className="space-y-3 max-w-md">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProduct.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-1"
              >
                <Link
                  href={`/product/${activeProduct.slug}`}
                  className="block font-heading text-3xl sm:text-4xl font-semibold text-[var(--ym-bg)] hover:underline"
                >
                  {activeProduct.title}
                </Link>
                {activeProduct.subtitle && (
                  <p className="text-xs sm:text-sm text-[var(--ym-blush)]/85 line-clamp-1">
                    {activeProduct.subtitle}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-2xl font-bold text-[var(--ym-bg)]">
                {formatLKR(salePrice, currency)}
              </span>
              {hasSale && (
                <span className="text-sm text-[var(--ym-blush)]/65 line-through">
                  {formatLKR(basePrice, currency)}
                </span>
              )}
            </div>

            {/* Circular Size Pills (S M L XL) */}
            {sizes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {sizes.map((sz) => {
                  const isSelected = sz === activeSize;
                  return (
                    <motion.button
                      key={sz}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() =>
                        setSelectedSizeByProduct((prev) => ({ ...prev, [activeProduct.id]: sz }))
                      }
                      style={
                        isSelected
                          ? {
                              backgroundColor: "var(--ym-bg)",
                              color: "var(--ym-ink)",
                              borderColor: "var(--ym-bg)"
                            }
                          : {
                              backgroundColor: "transparent",
                              color: "var(--ym-bg)",
                              borderColor: "rgba(250,245,242,0.4)"
                            }
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition hover:border-[var(--ym-bg)]"
                    >
                      {sz}
                    </motion.button>
                  );
                })}
              </div>
            )}

            {/* Add to Bag Pill */}
            <div className="pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                disabled={stock.status === "OUT_OF_STOCK" || maxReachedInBag}
                onClick={handleAddToBag}
                style={
                  stock.status === "OUT_OF_STOCK" || maxReachedInBag
                    ? undefined
                    : { backgroundColor: "var(--ym-cta)", color: "var(--ym-bg)" }
                }
                className="min-w-[200px] rounded-full px-8 py-3 text-xs sm:text-sm font-semibold shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/60"
              >
                {stock.status === "OUT_OF_STOCK"
                  ? "Out of Stock"
                  : maxReachedInBag
                  ? `Max (${stock.availableQty}) in Bag`
                  : "Add to bag"}
              </motion.button>
            </div>
          </div>

          {/* Bottom-Right Controls: Swatches & Previous / Next */}
          <div className="flex flex-col items-start md:items-end gap-3">
            {activeProduct.swatches.length > 0 && (
              <div className="flex items-center gap-2.5">
                {activeProduct.swatches.map((sw) => {
                  const isActive = sw.id === activeColorId;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() =>
                        setSelectedColorByProduct((prev) => ({
                          ...prev,
                          [activeProduct.id]: sw.id
                        }))
                      }
                      title={sw.label}
                      aria-label={`Select color ${sw.label}`}
                      className="relative flex h-9 w-9 items-center justify-center rounded-full"
                    >
                      {isActive && (
                        <motion.span
                          layoutId="heroSwatchRing"
                          className="absolute inset-0 rounded-full border-2 border-[var(--ym-bg)]"
                          transition={{ type: "spring", stiffness: 320, damping: 26 }}
                        />
                      )}
                      <span
                        className="h-7 w-7 rounded-full border border-white/25 shadow-sm"
                        style={{ backgroundColor: sw.hexColor }}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {total > 1 && (
              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handlePrev}
                  className="rounded-full border border-[var(--ym-blush)]/45 bg-black/15 px-5 py-1.5 text-xs font-medium text-[var(--ym-bg)] backdrop-blur-sm transition hover:bg-black/30"
                >
                  Previous
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleNext}
                  className="rounded-full border border-[var(--ym-blush)]/45 bg-black/15 px-5 py-1.5 text-xs font-medium text-[var(--ym-bg)] backdrop-blur-sm transition hover:bg-black/30"
                >
                  Next
                </motion.button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
