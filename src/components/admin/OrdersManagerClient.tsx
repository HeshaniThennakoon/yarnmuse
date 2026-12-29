"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, Printer, ShieldAlert } from "lucide-react";
import { formatLKR, type CurrencyConfig } from "@/lib/currency";
import { TRACKING_MILESTONES } from "@/lib/constants";

type OrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  district: string;
  addressLine: string;
  orderType: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  giftWrapSelected: boolean;
  giftCardMessage: string;
  hidePriceOnSlip: boolean;
  hasFragileItems: boolean;
  totalCents: number;
  slipImageUrl: string;
  milestoneIndex: number;
  trackingNumber: string;
  carrierName: string;
  items: Array<{ id: string; productTitleSnapshot: string; variantTitleSnapshot: string; qty: number; unitPriceCentsSnapshot: number; isFreeGift: boolean; isFragile: boolean }>;
};

export function OrdersManagerClient({
  orders,
  currency
}: {
  orders: OrderRow[];
  currency: CurrencyConfig;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [locationNote, setLocationNote] = useState("Colombo Sorting Hub");
  const [msg, setMsg] = useState("");

  async function mutate(orderId: string, action: "APPROVE_SLIP" | "REJECT_SLIP" | "ADVANCE_TRACKING") {
    setBusyId(orderId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, action, location: locationNote })
      });
      const data = await res.json();
      setMsg(res.ok ? "Order updated & tracking refreshed!" : data.error || "Failed.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Orders, Bank Slips &amp; Tracking</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Approve bank transfer slips, advance Temu/SHEIN milestones, and print gift/fragile packing slips.
          </p>
        </div>
        <input
          value={locationNote}
          onChange={(e) => setLocationNote(e.target.value)}
          placeholder="Checkpoint location (e.g. Kandy Hub)"
          className="no-print rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2 text-xs"
        />
      </div>

      {msg && (
        <div className="no-print rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="space-y-4">
        {orders.map((o) => {
          const nextMs = TRACKING_MILESTONES[Math.min(5, o.milestoneIndex + 1)];
          return (
            <article key={o.id} className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">#{o.orderNumber}</span>
                    <span className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-2.5 py-0.5 font-semibold">
                      {TRACKING_MILESTONES[o.milestoneIndex]?.label ?? o.status}
                    </span>
                    {o.orderType === "GIVEAWAY" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ym-blush)] px-2.5 py-0.5 font-bold">
                        <Gift className="h-3 w-3" /> GIVEAWAY — DO NOT COLLECT COD
                      </span>
                    )}
                    {o.hasFragileItems && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                        <ShieldAlert className="h-3 w-3" /> FRAGILE — BUBBLE WRAP
                      </span>
                    )}
                  </div>
                  <div className="text-[var(--ym-muted)]">
                    <strong className="text-[var(--ym-ink)]">{o.customerName}</strong> ({o.customerPhone}) · {o.addressLine}, {o.city}, {o.district}
                  </div>
                  <div className="text-[var(--ym-muted)]">
                    {o.paymentMethod === "COD" ? "Cash on Delivery" : o.paymentMethod === "BANK_TRANSFER" ? `Bank Transfer (${o.paymentStatus})` : "Free Prize"} · {o.carrierName} ({o.trackingNumber})
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  {!o.hidePriceOnSlip ? (
                    <div className="text-lg font-bold">{formatLKR(o.totalCents, currency)}</div>
                  ) : (
                    <div className="rounded-lg bg-[var(--ym-blush)] px-2 py-1 font-semibold">Prices Hidden (Gift Slip)</div>
                  )}
                </div>
              </div>

              <div className="grid gap-1.5 border-t border-[var(--ym-border)] pt-3">
                {o.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span>{it.productTitleSnapshot} — {it.variantTitleSnapshot} × {it.qty}</span>
                    {!o.hidePriceOnSlip && (
                      <span className="tabular-nums font-medium">
                        {it.isFreeGift ? "FREE" : formatLKR(it.unitPriceCentsSnapshot * it.qty, currency)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {o.giftWrapSelected && (
                <div className="rounded-xl bg-[var(--ym-wash)] px-3 py-2">
                  <strong>Gift Wrap Requested.</strong> {o.giftCardMessage ? `Card note: "${o.giftCardMessage}"` : ""}
                </div>
              )}

              {o.slipImageUrl && (
                <div className="no-print flex items-center gap-3 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-2.5">
                  <img src={o.slipImageUrl} alt="Bank transfer slip" className="h-16 w-16 rounded-lg object-cover border border-[var(--ym-border)]" />
                  <a href={o.slipImageUrl} target="_blank" rel="noreferrer" className="font-semibold underline text-[var(--ym-cta)]">
                    View Full Bank Transfer Slip →
                  </a>
                </div>
              )}

              <div className="no-print flex flex-wrap gap-2 border-t border-[var(--ym-border)] pt-3">
                {o.paymentStatus === "SLIP_REVIEW" && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => mutate(o.id, "APPROVE_SLIP")}
                      className="rounded-full bg-emerald-700 px-4 py-1.5 font-semibold text-white hover:opacity-90"
                    >
                      Approve Bank Slip
                    </button>
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => mutate(o.id, "REJECT_SLIP")}
                      className="rounded-full border border-rose-300 px-4 py-1.5 font-semibold text-rose-700"
                    >
                      Reject
                    </button>
                  </>
                )}
                {o.milestoneIndex < 5 && o.status !== "CANCELLED" && (
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => mutate(o.id, "ADVANCE_TRACKING")}
                    style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                    className="rounded-full px-4 py-1.5 font-semibold hover:opacity-90"
                  >
                    Advance to: {nextMs.label}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] px-4 py-1.5 font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Packing Slip
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
