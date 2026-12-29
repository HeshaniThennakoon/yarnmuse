"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { rupeesToCents } from "@/lib/currency";

type Bank = { id: string; bankName: string; branch: string; accountName: string; accountNumber: string; instructions: string; active: boolean };
type Zone = { id: string; province: string; district: string; feeCents: number };

export function SettingsClient({
  commerce,
  banks,
  zones
}: {
  commerce: {
    currencyFormatMode: string;
    showDecimals: boolean;
    codEnabled: boolean;
    bankTransferEnabled: boolean;
    lowStockThreshold: number;
    freeShippingThresholdCents: number;
    giftWrapEnabled: boolean;
    giftWrapFeeCents: number;
  };
  banks: Bank[];
  zones: Zone[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState(commerce.currencyFormatMode);
  const [dec, setDec] = useState(commerce.showDecimals);
  const [cod, setCod] = useState(commerce.codEnabled);
  const [bankOn, setBankOn] = useState(commerce.bankTransferEnabled);
  const [low, setLow] = useState(commerce.lowStockThreshold);
  const [freeRs, setFreeRs] = useState(Math.round(commerce.freeShippingThresholdCents / 100));
  const [giftOn, setGiftOn] = useState(commerce.giftWrapEnabled);
  const [giftRs, setGiftRs] = useState(Math.round(commerce.giftWrapFeeCents / 100));
  const [msg, setMsg] = useState("");
  const [bankDrafts, setBankDrafts] = useState(banks);

  async function saveCommerce() {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "COMMERCE",
        currencyFormatMode: mode,
        showDecimals: dec,
        codEnabled: cod,
        bankTransferEnabled: bankOn,
        lowStockThreshold: Number(low) || 5,
        freeShippingThresholdCents: rupeesToCents(freeRs),
        giftWrapEnabled: giftOn,
        giftWrapFeeCents: rupeesToCents(giftRs)
      })
    });
    setMsg(res.ok ? "Commerce & LKR settings saved live!" : "Save failed.");
    router.refresh();
  }

  async function saveBank(b: Bank) {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "BANK_SAVE", ...b })
    });
    setMsg(res.ok ? `Saved ${b.bankName}!` : "Bank save failed.");
    router.refresh();
  }

  async function saveZone(id: string, rsVal: string) {
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ZONE_FEE", id, feeCents: rupeesToCents(rsVal) })
    });
    setMsg("District delivery fee updated!");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Settings, Bank Accounts &amp; Delivery Fees</h1>
        <p className="text-xs text-[var(--ym-muted)]">Update LKR formatting, Cash on Delivery, Bank Transfer details, gift wrap pricing &amp; Sri Lanka district fees.</p>
      </div>
      {msg && <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs font-medium">{msg}</div>}

      <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold">LKR Currency, Payments &amp; Gift Wrap</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="space-y-1">
            <span>Display Style</span>
            <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
              <option value="symbol">Rs. 4,950</option>
              <option value="code">LKR 4,950.00</option>
            </select>
          </label>
          <label className="space-y-1">
            <span>Free Delivery Threshold (Rs.)</span>
            <input type="number" value={freeRs} onChange={(e) => setFreeRs(Number(e.target.value))} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span>Gift Wrap Fee (Rs.)</span>
            <input type="number" value={giftRs} onChange={(e) => setGiftRs(Number(e.target.value))} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span>Low-Stock Alert Threshold</span>
            <input type="number" value={low} onChange={(e) => setLow(Number(e.target.value))} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </label>
        </div>
        <div className="flex flex-wrap gap-5">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={dec} onChange={(e) => setDec(e.target.checked)} /> Show decimals (.00)</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={cod} onChange={(e) => setCod(e.target.checked)} /> Enable Cash on Delivery</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={bankOn} onChange={(e) => setBankOn(e.target.checked)} /> Enable Bank Transfer</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={giftOn} onChange={(e) => setGiftOn(e.target.checked)} /> Enable Gift Wrap</label>
        </div>
        <button type="button" onClick={saveCommerce} style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="rounded-full px-5 py-2 font-semibold">
          Save Settings
        </button>
      </section>

      <section className="space-y-3 text-xs">
        <h2 className="text-sm font-bold">Bank Transfer Accounts (Replace Placeholder Numbers!)</h2>
        {bankDrafts.map((b, idx) => (
          <div key={b.id} className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 grid gap-3 sm:grid-cols-2">
            <input value={b.bankName} onChange={(e) => { const c = [...bankDrafts]; c[idx] = { ...b, bankName: e.target.value }; setBankDrafts(c); }} placeholder="Bank Name" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={b.branch} onChange={(e) => { const c = [...bankDrafts]; c[idx] = { ...b, branch: e.target.value }; setBankDrafts(c); }} placeholder="Branch" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={b.accountName} onChange={(e) => { const c = [...bankDrafts]; c[idx] = { ...b, accountName: e.target.value }; setBankDrafts(c); }} placeholder="Account Holder Name" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={b.accountNumber} onChange={(e) => { const c = [...bankDrafts]; c[idx] = { ...b, accountNumber: e.target.value }; setBankDrafts(c); }} placeholder="Account Number" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 font-mono" />
            <button type="button" onClick={() => saveBank(b)} style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="sm:col-span-2 rounded-full py-2 font-semibold">
              Save {b.bankName}
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold">Sri Lanka District Delivery Fees (Rs.)</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {zones.map((z) => (
            <div key={z.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
              <span><strong>{z.district}</strong> <span className="text-[var(--ym-muted)]">({z.province})</span></span>
              <input
                type="number"
                defaultValue={Math.round(z.feeCents / 100)}
                onBlur={(e) => saveZone(z.id, e.target.value)}
                className="w-20 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-surface)] px-2 py-1 text-right tabular-nums"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
