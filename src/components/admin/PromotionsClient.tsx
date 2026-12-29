"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatLKR, rupeesToCents, type CurrencyConfig } from "@/lib/currency";

type CouponRow = {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minSpendCents: number;
  timesUsed: number;
  active: boolean;
};

type GiveawayRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  entryCount: number;
  winnerSummary: string | null;
};

export function PromotionsClient({
  coupons,
  giveaways,
  currency
}: {
  coupons: CouponRow[];
  giveaways: GiveawayRow[];
  currency: CurrencyConfig;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");
  const [desc, setDesc] = useState("");
  const [dType, setDType] = useState<"PERCENT" | "FIXED_LKR" | "FREE_SHIPPING">("PERCENT");
  const [dVal, setDVal] = useState("15");
  const [minRs, setMinRs] = useState("3000");

  const [gTitle, setGTitle] = useState("");
  const [gDesc, setGDesc] = useState("");

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CREATE_COUPON",
        code,
        description: desc,
        discountType: dType,
        discountValue: dType === "FIXED_LKR" ? rupeesToCents(dVal) : Number(dVal) || 0,
        minSpendCents: rupeesToCents(minRs)
      })
    });
    const data = await res.json();
    setMsg(res.ok ? `Coupon ${code.toUpperCase()} created!` : data.error || "Failed.");
    if (res.ok) {
      setCode("");
      setDesc("");
    }
    router.refresh();
  }

  async function toggleCoupon(id: string, active: boolean) {
    await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_COUPON", id, active })
    });
    router.refresh();
  }

  async function createGiveaway(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_GIVEAWAY", title: gTitle, description: gDesc })
    });
    setMsg(res.ok ? "Giveaway campaign published!" : "Failed.");
    if (res.ok) {
      setGTitle("");
      setGDesc("");
    }
    router.refresh();
  }

  async function pickWinner(campaignId: string) {
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "PICK_WINNER", campaignId })
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(
        `Winner drawn: ${data.winner.name} (${data.winner.phone}) — Created Rs. 0 prize order #${data.winner.prizeOrderNumber}!`
      );
    } else {
      setMsg(data.error || "Could not pick winner.");
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Coupons &amp; Giveaways</h1>
        <p className="text-xs text-[var(--ym-muted)]">
          Create discount codes (`THANKYOU20`), pause/share anytime, launch giveaways &amp; draw fair random winners with Rs. 0 prize orders.
        </p>
      </div>

      {msg && <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2.5 text-xs font-medium">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Coupons */}
        <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold">Client Coupons</h2>
          <form onSubmit={createCoupon} className="grid gap-2.5 sm:grid-cols-2">
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code (e.g. AVURUDU15)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 font-mono uppercase" />
            <select value={dType} onChange={(e) => setDType(e.target.value as "PERCENT" | "FIXED_LKR" | "FREE_SHIPPING")} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
              <option value="PERCENT">Percent Off (%)</option>
              <option value="FIXED_LKR">Fixed LKR Off (Rs.)</option>
              <option value="FREE_SHIPPING">Free Delivery</option>
            </select>
            <input type="number" value={dVal} onChange={(e) => setDVal(e.target.value)} placeholder="Value (% or Rs.)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input type="number" value={minRs} onChange={(e) => setMinRs(e.target.value)} placeholder="Min Spend (Rs.)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description / note" className="sm:col-span-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <button type="submit" style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="sm:col-span-2 rounded-full py-2.5 font-semibold">
              + Create Coupon
            </button>
          </form>

          <div className="divide-y divide-[var(--ym-border)] pt-2">
            {coupons.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-mono font-bold">{c.code} <span className="font-sans font-normal text-[var(--ym-muted)]">· used {c.timesUsed}×</span></div>
                  <div className="text-[var(--ym-muted)]">
                    {c.discountType === "PERCENT" ? `${c.discountValue}% off` : c.discountType === "FIXED_LKR" ? `${formatLKR(c.discountValue, currency)} off` : "Free delivery"} · min {formatLKR(c.minSpendCents, currency)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCoupon(c.id, !c.active)}
                  className={`rounded-full border px-3 py-1 font-semibold ${c.active ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "border-[var(--ym-border)] text-[var(--ym-muted)]"}`}
                >
                  {c.active ? "Active" : "Paused"}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Giveaways */}
        <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold">Lucky Draw Giveaways</h2>
          <form onSubmit={createGiveaway} className="space-y-2.5">
            <input required value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Giveaway Title (e.g. Win a Linen Gift Box!)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <textarea rows={2} value={gDesc} onChange={(e) => setGDesc(e.target.value)} placeholder="Description & prize details..." className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <button type="submit" style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="w-full rounded-full py-2.5 font-semibold">
              + Launch Giveaway Page
            </button>
          </form>

          <div className="space-y-3 pt-2">
            {giveaways.map((g) => (
              <div key={g.id} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">{g.title}</div>
                    <div className="text-[var(--ym-muted)]">{g.entryCount} entries · {g.status}</div>
                  </div>
                  <Link href={`/giveaway/${g.slug}`} className="underline text-[var(--ym-cta)] whitespace-nowrap">
                    Open Page →
                  </Link>
                </div>
                {g.winnerSummary && (
                  <div className="rounded-lg bg-[var(--ym-blush)]/60 px-2.5 py-1.5 font-medium">
                    Latest Winner: {g.winnerSummary}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => pickWinner(g.id)}
                  className="rounded-full border border-[var(--ym-ink)] px-4 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
                >
                  Pick Random Winner (Creates Rs. 0 Order)
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
