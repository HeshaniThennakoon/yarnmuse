"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatLKR } from "@/lib/currency";
import { StoreHeader } from "@/components/storefront/StoreHeader";
import { useEffect, useState } from "react";

type ShellMeta = {
  brandName: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  logoMaxHeightPx: number;
  freeShippingThresholdCents: number;
  currencySymbol: string;
  currencyFormatMode: string;
  showDecimals: boolean;
};

export default function CartPage() {
  const { items, updateQty, removeItem, subtotalCents } = useCart();
  const [meta, setMeta] = useState<ShellMeta>({
    brandName: "YARNMUSE & CRAFTS",
    lightLogoUrl: "/seed/brand-logo-card.png",
    darkLogoUrl: "",
    logoMaxHeightPx: 40,
    freeShippingThresholdCents: 1500000,
    currencySymbol: "Rs.",
    currencyFormatMode: "symbol",
    showDecimals: false
  });

  useEffect(() => {
    fetch("/api/store-meta")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setMeta((prev) => ({ ...prev, ...d }));
      })
      .catch(() => {});
  }, []);

  const remaining = Math.max(0, meta.freeShippingThresholdCents - subtotalCents);

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader
        brandName={meta.brandName}
        lightLogoUrl={meta.lightLogoUrl}
        darkLogoUrl={meta.darkLogoUrl}
        logoMaxHeightPx={meta.logoMaxHeightPx}
        announcementEnabled={false}
        announcementText=""
        showThemeIconToggle={true}
        menuItems={[
          { id: "1", location: "header", label: "Shop All", href: "/shop" },
          { id: "2", location: "header", label: "Track Order", href: "/track" }
        ]}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 pb-24 space-y-6">
        <h1 className="font-heading text-4xl font-semibold text-[var(--ym-ink)]">Your Bag</h1>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--ym-border)] bg-[var(--ym-surface)] p-12 text-center space-y-3">
            <p className="text-sm text-[var(--ym-muted)]">Your shopping bag is currently empty.</p>
            <Link
              href="/shop"
              style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
              className="inline-block rounded-full px-6 py-2.5 text-xs font-semibold"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 space-y-3">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center gap-4 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-3.5"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-20 w-20 rounded-xl border border-[var(--ym-border)] object-cover shrink-0 bg-[var(--ym-bg)]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link href={`/product/${item.slug}`} className="font-semibold text-sm text-[var(--ym-ink)] truncate block hover:underline">
                      {item.title}
                    </Link>
                    <div className="text-xs text-[var(--ym-muted)]">{item.variantTitle} · {item.sku}</div>
                    {item.customNote && (
                      <div className="text-xs text-[var(--ym-taupe)]">Note: {item.customNote}</div>
                    )}
                    <div className="text-sm font-bold tabular-nums">{formatLKR(item.unitPriceCents, meta)}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.variantId, item.qty - 1)}
                      className="h-8 w-8 rounded-lg border border-[var(--ym-border)] text-sm font-bold"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-xs font-semibold tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.variantId, item.qty + 1)}
                      className="h-8 w-8 rounded-lg border border-[var(--ym-border)] text-sm font-bold"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label="Remove item"
                      className="p-2 text-[var(--ym-muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4">
              <div className="text-xs rounded-xl bg-[var(--ym-wash)] px-3 py-2 text-[var(--ym-ink)]">
                {remaining === 0
                  ? "You unlocked FREE islandwide delivery!"
                  : `Add ${formatLKR(remaining, meta)} more for FREE islandwide delivery.`}
              </div>
              <div className="flex justify-between text-sm tabular-nums">
                <span className="text-[var(--ym-muted)]">Subtotal</span>
                <span className="font-bold">{formatLKR(subtotalCents, meta)}</span>
              </div>
              <p className="text-xs text-[var(--ym-muted)]">
                District delivery fee, coupons (`THANKYOU20`), free gifts, gift wrap &amp; card message are applied at checkout.
              </p>
              <Link
                href="/checkout"
                style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                className="block w-full rounded-full py-3 text-center text-sm font-semibold hover:opacity-90"
              >
                Proceed to Checkout
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
