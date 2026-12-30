"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, ExternalLink, Gift, MapPin, Navigation, Printer, ShieldAlert, Trash2 } from "lucide-react";
import { formatLKR, type CurrencyConfig } from "@/lib/currency";
import { TRACKING_MILESTONES } from "@/lib/constants";

type ShipmentEventRow = {
  id: string;
  statusLabel: string;
  location: string;
  description: string;
  eventTime: string;
};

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
  createdAt: string;
  slipImageUrl: string;
  milestoneIndex: number;
  trackingNumber: string;
  carrierName: string;
  etaText: string;
  events: ShipmentEventRow[];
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [orderLocations, setOrderLocations] = useState<Record<string, string>>({});
  const [orderNotes, setOrderNotes] = useState<Record<string, string>>({});
  const [orderCarriers, setOrderCarriers] = useState<Record<string, string>>({});
  const [orderTrackingNos, setOrderTrackingNos] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  async function mutate(
    orderId: string,
    action: "APPROVE_SLIP" | "REJECT_SLIP" | "ADVANCE_TRACKING" | "ADD_CHECKPOINT",
    extra?: {
      location?: string;
      description?: string;
      milestoneIndex?: number;
      carrierName?: string;
      trackingNumber?: string;
    }
  ) {
    setBusyId(orderId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          action,
          location: extra?.location?.trim() || locationNote,
          description: extra?.description?.trim() || "",
          milestoneIndex: extra?.milestoneIndex,
          carrierName: extra?.carrierName?.trim() || undefined,
          trackingNumber: extra?.trackingNumber?.trim() || undefined
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMsg("Order updated & tracking refreshed!");
        setOrderNotes((prev) => ({ ...prev, [orderId]: "" }));
      } else {
        setMsg(data.error || "Failed.");
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteOrder(orderId: string, orderNumber: string) {
    if (!window.confirm(`Delete order #${orderNumber} and all of its tracking details? This cannot be undone.`)) {
      return;
    }
    setBusyId(orderId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId })
      });
      const data = await res.json();
      setMsg(res.ok ? `Order #${orderNumber} and its tracking details deleted.` : data.error || "Failed to delete order.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCheckpoint(orderId: string, eventId: string) {
    if (!window.confirm("Delete this tracking checkpoint?")) {
      return;
    }
    setBusyId(orderId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId })
      });
      const data = await res.json();
      setMsg(res.ok ? "Tracking checkpoint deleted." : data.error || "Failed to delete checkpoint.");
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
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ym-ink)]">
                    <MapPin className="h-3 w-3 text-[var(--ym-cta)]" />
                    <span>Current Location:</span>
                    <span className="font-semibold">{o.events[0]?.location ?? "Online Store"}</span>
                    {o.events[0]?.eventTime && (
                      <span className="text-[var(--ym-muted)]">
                        · {new Date(o.events[0].eventTime).toLocaleString()}
                      </span>
                    )}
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
                    onClick={() =>
                      mutate(o.id, "ADVANCE_TRACKING", {
                        location: orderLocations[o.id],
                        description: orderNotes[o.id],
                        carrierName: orderCarriers[o.id],
                        trackingNumber: orderTrackingNos[o.id]
                      })
                    }
                    style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
                    className="rounded-full px-4 py-1.5 font-semibold hover:opacity-90"
                  >
                    Advance to: {nextMs.label}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-1.5 font-semibold"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Track Parcel ({o.events.length})
                  {expandedId === o.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                <a
                  href={`/track?order=${encodeURIComponent(o.orderNumber)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] px-4 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Client View
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] px-4 py-1.5 font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Packing Slip
                </button>
                <button
                  type="button"
                  disabled={busyId === o.id}
                  onClick={() => deleteOrder(o.id, o.orderNumber)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 px-4 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Order
                </button>
              </div>

              {expandedId === o.id && (
                <div className="no-print space-y-4 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                    {TRACKING_MILESTONES.map((ms, idx) => {
                      const done = idx < o.milestoneIndex;
                      const active = idx === o.milestoneIndex;
                      return (
                        <button
                          key={ms.key}
                          type="button"
                          disabled={busyId === o.id || o.status === "CANCELLED"}
                          onClick={() =>
                            mutate(o.id, "ADVANCE_TRACKING", {
                              milestoneIndex: idx,
                              location: orderLocations[o.id],
                              description: orderNotes[o.id]
                            })
                          }
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--ym-border)] px-2.5 py-2 text-left transition hover:border-[var(--ym-ink)]"
                          style={
                            done || active
                              ? { backgroundColor: "var(--ym-wash)", borderColor: "var(--ym-ink)" }
                              : undefined
                          }
                        >
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                            style={
                              done || active
                                ? { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }
                                : { backgroundColor: "var(--ym-surface)", color: "var(--ym-muted)" }
                            }
                          >
                            {done ? <Check className="h-3 w-3" /> : idx + 1}
                          </span>
                          <span className={`text-[11px] leading-tight ${active ? "font-bold text-[var(--ym-ink)]" : "text-[var(--ym-muted)]"}`}>
                            {ms.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-12">
                    <input
                      value={orderLocations[o.id] ?? locationNote}
                      onChange={(e) => setOrderLocations((prev) => ({ ...prev, [o.id]: e.target.value }))}
                      placeholder="Parcel location (e.g. Peliyagoda Sorting Center)"
                      className="sm:col-span-4 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2 text-xs"
                    />
                    <input
                      value={orderNotes[o.id] ?? ""}
                      onChange={(e) => setOrderNotes((prev) => ({ ...prev, [o.id]: e.target.value }))}
                      placeholder="Checkpoint note (e.g. Sorted & dispatched to branch)"
                      className="sm:col-span-4 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2 text-xs"
                    />
                    <input
                      value={orderCarriers[o.id] ?? o.carrierName}
                      onChange={(e) => setOrderCarriers((prev) => ({ ...prev, [o.id]: e.target.value }))}
                      placeholder="Courier name"
                      className="sm:col-span-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2 text-xs"
                    />
                    <input
                      value={orderTrackingNos[o.id] ?? o.trackingNumber}
                      onChange={(e) => setOrderTrackingNos((prev) => ({ ...prev, [o.id]: e.target.value }))}
                      placeholder="Tracking #"
                      className="sm:col-span-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-2 text-xs font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {["Colombo Sorting Hub", "Peliyagoda Sorting Center", "Kandy Hub", "Galle Hub", `${o.city} Delivery Branch`].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setOrderLocations((prev) => ({ ...prev, [o.id]: preset }))}
                          className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-2.5 py-1 text-[11px] hover:border-[var(--ym-ink)]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() =>
                        mutate(o.id, "ADD_CHECKPOINT", {
                          location: orderLocations[o.id] ?? locationNote,
                          description: orderNotes[o.id],
                          carrierName: orderCarriers[o.id],
                          trackingNumber: orderTrackingNos[o.id]
                        })
                      }
                      className="rounded-full border border-[var(--ym-ink)] px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--ym-wash)]"
                    >
                      + Log Location Checkpoint
                    </button>
                  </div>

                  <div className="space-y-2 border-t border-[var(--ym-border)] pt-3">
                    <div className="font-bold text-[11px] uppercase tracking-wider text-[var(--ym-muted)]">
                      Parcel Location History (Latest → Order Placed)
                    </div>
                    {o.events.length === 0 ? (
                      <div className="text-[var(--ym-muted)]">No checkpoints recorded yet.</div>
                    ) : (
                      <div className="space-y-2.5 border-l-2 border-[var(--ym-border)] pl-3.5">
                        {o.events.map((ev, idx) => (
                          <div key={ev.id} className="relative flex items-start justify-between gap-2">
                            <div>
                              <span
                                className="absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: idx === 0 ? "var(--ym-ink)" : "var(--ym-taupe)" }}
                              />
                              <div className="font-semibold text-[var(--ym-ink)]">
                                {ev.statusLabel} <span className="font-normal text-[var(--ym-muted)]">· {ev.location}</span>
                              </div>
                              <div className="text-[var(--ym-muted)]">{ev.description}</div>
                              <div className="text-[10px] text-[var(--ym-taupe)]">{new Date(ev.eventTime).toLocaleString()}</div>
                            </div>
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => deleteCheckpoint(o.id, ev.id)}
                              title="Delete tracking checkpoint"
                              className="shrink-0 rounded-lg border border-rose-200 p-1.5 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
