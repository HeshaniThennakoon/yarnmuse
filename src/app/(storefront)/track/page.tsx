"use client";

import { useEffect, useState } from "react";
import { Check, Gift, MapPin, PackageSearch, ShieldAlert } from "lucide-react";
import { TRACKING_MILESTONES } from "@/lib/constants";
import { formatLKR } from "@/lib/currency";
import { StoreHeader } from "@/components/storefront/StoreHeader";

type TrackResult = {
  order: {
    orderNumber: string;
    status: string;
    orderType: string;
    paymentMethod: string;
    paymentStatus: string;
    customerName: string;
    district: string;
    city: string;
    province: string;
    giftWrapSelected: boolean;
    hasFragileItems: boolean;
    totalCents: number;
    discountCents: number;
    shippingFeeCents: number;
    createdAt?: string;
  };
  items: Array<{
    id: string;
    productTitleSnapshot: string;
    variantTitleSnapshot: string;
    qty: number;
    unitPriceCentsSnapshot: number;
    isFreeGift: boolean;
    isFragile: boolean;
  }>;
  shipment: {
    carrierName: string;
    trackingNumber: string;
    milestoneIndex: number;
    etaText: string;
  } | null;
  events: Array<{
    id: string;
    statusLabel: string;
    location: string;
    description: string;
    eventTime: string;
  }>;
};

export default function TrackOrderPage() {
  const [orderInput, setOrderInput] = useState("YM-2026-1042");
  const [contactInput, setContactInput] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const urlOrder = new URLSearchParams(window.location.search).get("order");
    if (urlOrder) {
      setOrderInput(urlOrder);
      lookup(urlOrder, "");
    }
  }, []);

  async function lookup(orderNo: string, contact: string) {
    setError("");
    setLoading(true);
    try {
      const qs = new URLSearchParams({ order: orderNo });
      if (contact.trim()) qs.set("contact", contact.trim());
      const res = await fetch(`/api/track?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(data.error || "Order not found.");
        return;
      }
      setResult(data);
    } catch {
      setError("Could not reach tracking server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader
        brandName="YARNMUSE & CRAFTS"
        lightLogoUrl="/seed/brand-logo-card.png"
        darkLogoUrl=""
        logoMaxHeightPx={40}
        announcementEnabled={false}
        announcementText=""
        showThemeIconToggle={true}
        menuItems={[
          { id: "1", location: "header", label: "Shop All", href: "/shop" },
          { id: "2", location: "header", label: "Track Order", href: "/track" }
        ]}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 pb-24 space-y-6">
        <div className="space-y-1">
          <h1 className="font-heading text-4xl font-semibold text-[var(--ym-ink)]">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ym-muted)]">
            Enter your Order ID to view live step-by-step Sri Lankan delivery milestones (sample: <code className="font-mono font-semibold">YM-2026-1042</code>).
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(orderInput, contactInput);
          }}
          className="grid gap-3 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 sm:grid-cols-12"
        >
          <input
            required
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value.toUpperCase())}
            placeholder="Order ID (e.g. YM-2026-1042)"
            className="sm:col-span-5 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3.5 py-2.5 text-xs font-mono uppercase"
          />
          <input
            value={contactInput}
            onChange={(e) => setContactInput(e.target.value)}
            placeholder="Phone or Email (optional verification)"
            className="sm:col-span-5 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3.5 py-2.5 text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <PackageSearch className="h-4 w-4" />
            {loading ? "..." : "Track"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        {result && (
          <div className="overflow-hidden rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-surface)] shadow-sm">
            <div className="border-b border-[var(--ym-border)] bg-[var(--ym-wash)]/60 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--ym-ink)] text-[var(--ym-bg)] px-2.5 py-0.5 text-[11px] font-semibold">
                    {TRACKING_MILESTONES[result.shipment?.milestoneIndex ?? 0]?.label ?? result.order.status}
                  </span>
                  <span className="font-mono text-xs text-[var(--ym-muted)]">#{result.order.orderNumber}</span>
                  {result.order.orderType === "GIVEAWAY" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ym-blush)] px-2.5 py-0.5 text-[11px] font-semibold">
                      <Gift className="h-3 w-3" /> Giveaway Prize (No COD)
                    </span>
                  )}
                </div>
                <h2 className="font-heading text-2xl font-semibold">
                  {result.shipment?.etaText ?? "2–4 Working Days"}
                </h2>
                <p className="text-xs text-[var(--ym-muted)]">
                  {result.shipment?.carrierName} · Tracking:{" "}
                  <span className="font-mono font-semibold text-[var(--ym-ink)]">
                    {result.shipment?.trackingNumber}
                  </span>
                </p>
                {result.events[0] && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ym-ink)]">
                    <MapPin className="h-3.5 w-3.5 text-[var(--ym-cta)]" />
                    <span>Current Location:</span>
                    <span className="font-semibold">{result.events[0].location}</span>
                  </p>
                )}
              </div>
              <div className="text-xs text-[var(--ym-muted)] sm:text-right">
                <div className="font-semibold text-[var(--ym-ink)]">
                  {result.order.city}, {result.order.district}
                </div>
                <div>{result.order.paymentMethod === "COD" ? "Cash on Delivery" : result.order.paymentMethod === "BANK_TRANSFER" ? "Bank Transfer" : "Free Prize"}</div>
                {result.order.createdAt && (
                  <div className="text-[11px]">Placed {new Date(result.order.createdAt).toLocaleDateString()}</div>
                )}
              </div>
            </div>

            {/* 6-Step Temu/SHEIN Milestone Stepper */}
            <div className="border-b border-[var(--ym-border)] p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                {TRACKING_MILESTONES.map((ms, idx) => {
                  const cur = result.shipment?.milestoneIndex ?? 0;
                  const done = idx < cur;
                  const active = idx === cur;
                  return (
                    <div key={ms.key} className="flex sm:flex-col items-center gap-2 sm:text-center">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold"
                        style={
                          done || active
                            ? { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)", borderColor: "var(--ym-ink)" }
                            : { backgroundColor: "var(--ym-bg)", color: "var(--ym-muted)", borderColor: "var(--ym-border)" }
                        }
                      >
                        {done ? <Check className="h-4 w-4" /> : idx + 1}
                      </div>
                      <span className={`text-xs ${active ? "font-bold text-[var(--ym-ink)]" : "text-[var(--ym-muted)]"}`}>
                        {ms.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 p-5 md:grid-cols-12">
              <div className="md:col-span-7 space-y-3">
                <h3 className="text-sm font-bold">Live Delivery Checkpoints</h3>
                <div className="space-y-4 border-l-2 border-[var(--ym-border)] pl-4">
                  {result.events.map((ev, i) => (
                    <div key={ev.id} className="relative">
                      <span
                        className="absolute -left-[23px] top-1 h-3 w-3 rounded-full"
                        style={{ backgroundColor: i === 0 ? "var(--ym-ink)" : "var(--ym-taupe)" }}
                      />
                      <div className="text-xs font-bold text-[var(--ym-ink)]">{ev.statusLabel}</div>
                      <div className="text-xs text-[var(--ym-muted)]">{ev.description}</div>
                      <div className="text-[11px] text-[var(--ym-taupe)] mt-0.5">
                        {ev.location} · {new Date(ev.eventTime).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-5 space-y-3 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-4 text-xs">
                <h3 className="text-sm font-bold">Items in Parcel</h3>
                {result.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2 pb-2 border-b border-[var(--ym-border)]">
                    <div>
                      <div className="font-semibold">
                        {it.productTitleSnapshot} × {it.qty}
                      </div>
                      <div className="text-[var(--ym-muted)] flex items-center gap-1.5">
                        <span>{it.variantTitleSnapshot}</span>
                        {it.isFragile && (
                          <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-300">
                            <ShieldAlert className="h-3 w-3" /> Fragile
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums">
                      {it.isFreeGift ? "FREE" : formatLKR(it.unitPriceCentsSnapshot * it.qty)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-sm pt-1 tabular-nums">
                  <span>Total</span>
                  <span>{formatLKR(result.order.totalCents)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
