"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, Trash2 } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatLKR } from "@/lib/currency";
import { StoreHeader } from "@/components/storefront/StoreHeader";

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

type ValidationEntry = {
  variantId: string;
  availableQty: number;
  allowPreorder: boolean;
  active: boolean;
  unitPriceCents: number;
  status: "OK" | "INSUFFICIENT" | "OUT_OF_STOCK" | "UNAVAILABLE";
};

export default function CartPage() {
  const router = useRouter();
  const { items, updateQty, removeItem, subtotalCents, liveStockMap } = useCart();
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

  const [validationMap, setValidationMap] = useState<Record<string, ValidationEntry>>({});
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [notifyContact, setNotifyContact] = useState<Record<string, string>>({});
  const [notifyStatus, setNotifyStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/store-meta")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setMeta((prev) => ({ ...prev, ...d }));
      })
      .catch(() => {});
  }, []);

  const validateCart = useCallback(async () => {
    if (items.length === 0) {
      setValidationMap({});
      return [];
    }
    try {
      const res = await fetch("/api/cart/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty }))
        })
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { items: ValidationEntry[] };
      const next: Record<string, ValidationEntry> = {};
      for (const entry of data.items) {
        next[entry.variantId] = entry;
      }
      setValidationMap(next);
      return data.items;
    } catch {
      return [];
    }
  }, [items]);

  useEffect(() => {
    validateCart();
  }, [validateCart, liveStockMap]);

  async function handleProceedToCheckout() {
    setCheckingOut(true);
    setCheckoutError("");
    try {
      const latest = await validateCart();
      const blocked = latest.filter((e) => e.status !== "OK");
      if (blocked.length > 0) {
        setCheckoutError("Some items in your bag are sold out or exceed available stock. Please adjust below.");
        return;
      }
      router.push("/checkout");
    } finally {
      setCheckingOut(false);
    }
  }

  async function submitRestockAlert(variantId: string) {
    const contact = (notifyContact[variantId] ?? "").trim();
    if (!contact) return;
    setNotifyStatus((p) => ({ ...p, [variantId]: "Saving..." }));
    const res = await fetch("/api/restock-alert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, contact })
    });
    const data = await res.json();
    setNotifyStatus((p) => ({
      ...p,
      [variantId]: res.ok ? data.message : data.error || "Could not save alert."
    }));
  }

  const remaining = Math.max(0, meta.freeShippingThresholdCents - subtotalCents);
  const hasStockIssues = items.some((item) => {
    const v = validationMap[item.variantId];
    return v && v.status !== "OK";
  });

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
              {items.map((item) => {
                const v = validationMap[item.variantId];
                const liveQty = liveStockMap[item.variantId];
                const availableQty =
                  typeof liveQty === "number" ? liveQty : v?.availableQty ?? item.maxStock;
                const allowPreorder = v?.allowPreorder ?? item.allowPreorder ?? false;
                const isSoldOut =
                  v?.status === "OUT_OF_STOCK" ||
                  v?.status === "UNAVAILABLE" ||
                  (!allowPreorder && typeof availableQty === "number" && availableQty <= 0);
                const isInsufficient =
                  !isSoldOut &&
                  !allowPreorder &&
                  typeof availableQty === "number" &&
                  item.qty > availableQty;
                const atMaxStock =
                  !allowPreorder &&
                  typeof availableQty === "number" &&
                  item.qty >= availableQty;

                return (
                  <div
                    key={item.variantId}
                    className={`rounded-2xl border p-3.5 space-y-3 ${
                      isSoldOut || isInsufficient
                        ? "border-amber-400 bg-amber-50/40 dark:border-amber-700 dark:bg-amber-950/20"
                        : "border-[var(--ym-border)] bg-[var(--ym-surface)]"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-20 w-20 rounded-xl border border-[var(--ym-border)] object-cover shrink-0 bg-[var(--ym-bg)]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <Link
                          href={`/product/${item.slug}`}
                          className="font-semibold text-sm text-[var(--ym-ink)] truncate block hover:underline"
                        >
                          {item.title}
                        </Link>
                        <div className="text-xs text-[var(--ym-muted)]">
                          {item.variantTitle} · {item.sku}
                        </div>
                        {item.customNote && (
                          <div className="text-xs text-[var(--ym-taupe)]">Note: {item.customNote}</div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold tabular-nums">
                            {formatLKR(item.unitPriceCents, meta)}
                          </span>
                          {!isSoldOut && !allowPreorder && typeof availableQty === "number" && availableQty <= 5 && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                              Only {availableQty} left
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(item.variantId, item.qty - 1)}
                          className="h-8 w-8 rounded-lg border border-[var(--ym-border)] text-sm font-bold"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={isSoldOut || atMaxStock}
                          title={atMaxStock ? `Only ${availableQty} in stock` : "Increase quantity"}
                          onClick={() => updateQty(item.variantId, item.qty + 1)}
                          className="h-8 w-8 rounded-lg border border-[var(--ym-border)] text-sm font-bold disabled:opacity-35 disabled:cursor-not-allowed"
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

                    {isSoldOut && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/60 pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Sold Out — remove this item to proceed to checkout
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={notifyContact[item.variantId] ?? ""}
                            onChange={(e) =>
                              setNotifyContact((p) => ({ ...p, [item.variantId]: e.target.value }))
                            }
                            placeholder="WhatsApp or email for restock"
                            className="rounded-lg border border-[var(--ym-border)] bg-[var(--ym-surface)] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => submitRestockAlert(item.variantId)}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-1 font-semibold hover:bg-[var(--ym-wash)]"
                          >
                            <Bell className="h-3 w-3" /> Notify Me
                          </button>
                        </div>
                        {notifyStatus[item.variantId] && (
                          <div className="w-full text-[11px] text-emerald-700 dark:text-emerald-300">
                            {notifyStatus[item.variantId]}
                          </div>
                        )}
                      </div>
                    )}

                    {isInsufficient && typeof availableQty === "number" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/60 pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          You requested {item.qty}, but only {availableQty} unit(s) are left.
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.variantId, availableQty)}
                          style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                          className="rounded-full px-3.5 py-1 font-semibold"
                        >
                          Adjust to {availableQty}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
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

              {(hasStockIssues || checkoutError) && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  {checkoutError || "Please remove sold-out items or adjust quantities before checkout."}
                </div>
              )}

              <button
                type="button"
                disabled={hasStockIssues || checkingOut}
                onClick={handleProceedToCheckout}
                style={
                  hasStockIssues
                    ? undefined
                    : { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }
                }
                className="block w-full rounded-full py-3 text-center text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:border disabled:border-[var(--ym-border)] disabled:bg-[var(--ym-wash)] disabled:text-[var(--ym-muted)]"
              >
                {checkingOut ? "Checking Stock..." : "Proceed to Checkout"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
