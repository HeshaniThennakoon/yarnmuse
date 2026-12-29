"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Gift, Upload } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatLKR } from "@/lib/currency";
import { StoreHeader } from "@/components/storefront/StoreHeader";

type Meta = {
  brandName: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  logoMaxHeightPx: number;
  currencySymbol: string;
  currencyFormatMode: string;
  showDecimals: boolean;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  freeShippingThresholdCents: number;
  giftWrapEnabled: boolean;
  giftWrapFeeCents: number;
  shippingZones: Array<{ id: string; province: string; district: string; feeCents: number; etaMinDays: number; etaMaxDays: number }>;
  bankAccounts: Array<{ id: string; bankName: string; branch: string; accountName: string; accountNumber: string; instructions: string }>;
  giftRules: Array<{ id: string; title: string; minSpendCents: number; giftTitle: string }>;
};

export default function CheckoutPage() {
  const { items, subtotalCents, clearCart } = useCart();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [city, setCity] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [landmark, setLandmark] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "BANK_TRANSFER">("COD");
  const [bankAccountId, setBankAccountId] = useState("");
  const [referenceNote, setReferenceNote] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [giftWrapSelected, setGiftWrapSelected] = useState(false);
  const [giftCardMessage, setGiftCardMessage] = useState("");
  const [hidePriceOnSlip, setHidePriceOnSlip] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ orderNumber: string; totalCents: number } | null>(null);

  useEffect(() => {
    fetch("/api/store-meta")
      .then((r) => r.json())
      .then((d: Meta) => {
        setMeta(d);
        if (d.bankAccounts?.[0]?.id) setBankAccountId(d.bankAccounts[0].id);
        if (d.shippingZones?.length > 0) setDistrict(d.shippingZones[0].district);
      })
      .catch(() => {});
  }, []);

  const selectedZone = meta?.shippingZones.find((z) => z.district === district);
  const freeThreshold = meta?.freeShippingThresholdCents ?? 1500000;
  const shippingCents =
    subtotalCents >= freeThreshold ? 0 : selectedZone?.feeCents ?? 35000;
  const giftFeeCents =
    giftWrapSelected && meta?.giftWrapEnabled ? meta.giftWrapFeeCents : 0;
  const totalCents = subtotalCents + shippingCents + giftFeeCents;
  const matchedGiftRule = meta?.giftRules.find((g) => subtotalCents >= g.minSpendCents);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          district,
          city,
          addressLine,
          landmark,
          paymentMethod,
          bankAccountId,
          referenceNote,
          couponCode,
          giftWrapSelected,
          giftCardMessage,
          hidePriceOnSlip,
          items: items.map((i) => ({
            variantId: i.variantId,
            qty: i.qty,
            customNote: i.customNote
          }))
        })
      );
      if (slipFile) fd.append("slip", slipFile);

      const res = await fetch("/api/checkout", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        return;
      }
      clearCart();
      setSuccess({ orderNumber: data.orderNumber, totalCents: data.totalCents });
    } catch {
      setError("Network error while placing your order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader
        brandName={meta?.brandName ?? "YARNMUSE & CRAFTS"}
        lightLogoUrl={meta?.lightLogoUrl ?? "/seed/brand-logo-card.png"}
        darkLogoUrl={meta?.darkLogoUrl ?? ""}
        logoMaxHeightPx={meta?.logoMaxHeightPx ?? 40}
        announcementEnabled={false}
        announcementText=""
        showThemeIconToggle={true}
        menuItems={[{ id: "1", location: "header", label: "Track Order", href: "/track" }]}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 pb-24">
        {success ? (
          <div className="rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-8 text-center space-y-4 max-w-xl mx-auto">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
            <h1 className="font-heading text-3xl font-semibold text-[var(--ym-ink)]">
              Order Placed Successfully!
            </h1>
            <p className="text-sm text-[var(--ym-muted)]">
              Order <strong className="text-[var(--ym-ink)]">#{success.orderNumber}</strong> · Total{" "}
              <strong className="text-[var(--ym-ink)] tabular-nums">{formatLKR(success.totalCents, meta ?? undefined)}</strong>
            </p>
            <p className="text-xs text-[var(--ym-muted)]">
              Our team has been notified immediately. Track your parcel step-by-step anytime!
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={`/track?order=${encodeURIComponent(success.orderNumber)}`}
                style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                className="rounded-full px-6 py-2.5 text-xs font-semibold"
              >
                Track My Order
              </Link>
              <Link
                href="/shop"
                className="rounded-full border border-[var(--ym-border)] px-6 py-2.5 text-xs font-semibold"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--ym-border)] bg-[var(--ym-surface)] p-12 text-center space-y-3">
            <p className="text-sm text-[var(--ym-muted)]">Your bag is empty.</p>
            <Link href="/shop" className="underline text-xs font-semibold">Return to shop</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 space-y-5">
              <h1 className="font-heading text-4xl font-semibold">Checkout (Sri Lanka)</h1>

              {error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                  {error}
                </div>
              )}

              {/* Delivery Details */}
              <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-[var(--ym-ink)]">1. Delivery Details</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full Name *" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
                  <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Sri Lanka Phone (+94 7X...)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
                </div>
                <input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="Email (Optional — for updates)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select value={district} onChange={(e) => setDistrict(e.target.value)} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5">
                    {(meta?.shippingZones ?? []).map((z) => (
                      <option key={z.id} value={z.district}>
                        {z.district} ({z.province}) — {formatLKR(z.feeCents, meta ?? undefined)}
                      </option>
                    ))}
                  </select>
                  <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City / Area (e.g. Nugegoda) *" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
                </div>
                <input required value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Street Address / House No *" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
                <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Nearby Landmark (helpful for courier)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
              </section>

              {/* Gift Wrap & Card Message */}
              {meta?.giftWrapEnabled && (
                <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    <Gift className="h-4 w-4 text-[var(--ym-taupe)]" /> 2. Gift Options (Optional)
                  </h2>
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-3 cursor-pointer">
                    <span>Add signature Gift Wrap &amp; ribbon (+{formatLKR(meta.giftWrapFeeCents, meta)})</span>
                    <input type="checkbox" checked={giftWrapSelected} onChange={(e) => setGiftWrapSelected(e.target.checked)} />
                  </label>
                  <textarea
                    value={giftCardMessage}
                    onChange={(e) => setGiftCardMessage(e.target.value)}
                    placeholder="Personal gift card message (printed on our blush Thank-You card style)..."
                    rows={2}
                    className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
                  />
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--ym-muted)]">
                    <input type="checkbox" checked={hidePriceOnSlip} onChange={(e) => setHidePriceOnSlip(e.target.checked)} />
                    <span>Hide prices on the packing slip (sending directly as a gift)</span>
                  </label>
                </section>
              )}

              {/* Payment Method: Cash on Delivery OR Bank Transfer ONLY */}
              <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold">3. Payment Method</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      paymentMethod === "COD"
                        ? "border-[var(--ym-ink)] bg-[var(--ym-blush)]/60"
                        : "border-[var(--ym-border)] bg-[var(--ym-bg)]"
                    }`}
                  >
                    <div className="font-bold text-[var(--ym-ink)]">Cash on Delivery (COD)</div>
                    <div className="text-[var(--ym-muted)] mt-0.5">Pay when your parcel arrives</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("BANK_TRANSFER")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "border-[var(--ym-ink)] bg-[var(--ym-blush)]/60"
                        : "border-[var(--ym-border)] bg-[var(--ym-bg)]"
                    }`}
                  >
                    <div className="font-bold text-[var(--ym-ink)]">Bank Transfer</div>
                    <div className="text-[var(--ym-muted)] mt-0.5">Transfer &amp; upload receipt slip</div>
                  </button>
                </div>

                {paymentMethod === "BANK_TRANSFER" && (
                  <div className="space-y-3 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)]/50 p-4">
                    <div className="font-semibold text-[var(--ym-ink)]">Select Bank Account:</div>
                    {(meta?.bankAccounts ?? []).map((b) => (
                      <label key={b.id} className="block rounded-lg border border-[var(--ym-border)] bg-[var(--ym-surface)] p-3 cursor-pointer">
                        <div className="flex items-start gap-2">
                          <input type="radio" checked={bankAccountId === b.id} onChange={() => setBankAccountId(b.id)} className="mt-0.5" />
                          <div>
                            <div className="font-bold">{b.bankName} — {b.branch}</div>
                            <div>Account: {b.accountName} · <strong className="font-mono">{b.accountNumber}</strong></div>
                            {b.instructions && <div className="text-[var(--ym-muted)] mt-0.5">{b.instructions}</div>}
                          </div>
                        </div>
                      </label>
                    ))}
                    <label className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--ym-taupe)] bg-[var(--ym-surface)] px-3 py-3 cursor-pointer">
                      <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
                      <span>{slipFile ? `Selected: ${slipFile.name}` : "Upload Bank Transfer Slip (PNG / JPG / WebP)"}</span>
                      <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)} />
                    </label>
                    <input value={referenceNote} onChange={(e) => setReferenceNote(e.target.value)} placeholder="Transfer Reference / Sender Name (optional)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2" />
                  </div>
                )}
              </section>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-5 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-[var(--ym-ink)]">Order Summary</h2>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {items.map((i) => (
                  <div key={i.variantId} className="flex justify-between gap-2 pb-2 border-b border-[var(--ym-border)]">
                    <div>
                      <div className="font-semibold">{i.title} × {i.qty}</div>
                      <div className="text-[var(--ym-muted)]">{i.variantTitle}</div>
                    </div>
                    <span className="font-semibold tabular-nums">{formatLKR(i.unitPriceCents * i.qty, meta ?? undefined)}</span>
                  </div>
                ))}
              </div>

              {matchedGiftRule && (
                <div className="rounded-xl bg-[var(--ym-blush)]/60 border border-[var(--ym-border)] px-3 py-2 font-medium text-[var(--ym-ink)]">
                  🎁 Free Gift Included: {matchedGiftRule.giftTitle} — Rs. 0
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold block">Coupon Code</label>
                <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="e.g. THANKYOU20 or FREESHIP" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 font-mono uppercase" />
                <span className="text-[11px] text-[var(--ym-muted)]">Discount verified securely on server when placing order.</span>
              </div>

              <div className="space-y-1.5 border-t border-[var(--ym-border)] pt-3 tabular-nums">
                <div className="flex justify-between"><span className="text-[var(--ym-muted)]">Subtotal</span><span>{formatLKR(subtotalCents, meta ?? undefined)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--ym-muted)]">Delivery ({district})</span><span>{shippingCents === 0 ? "FREE" : formatLKR(shippingCents, meta ?? undefined)}</span></div>
                {giftFeeCents > 0 && <div className="flex justify-between"><span className="text-[var(--ym-muted)]">Gift Wrap</span><span>{formatLKR(giftFeeCents, meta ?? undefined)}</span></div>}
                <div className="flex justify-between text-base font-bold pt-2 border-t border-[var(--ym-border)]"><span>Estimated Total</span><span>{formatLKR(totalCents, meta ?? undefined)}</span></div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                className="w-full rounded-full py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "Placing Order..." : paymentMethod === "COD" ? "Confirm Cash on Delivery Order" : "Submit Bank Transfer Order"}
              </button>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
