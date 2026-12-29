"use client";

import { useState } from "react";
import { CheckCircle2, Gift } from "lucide-react";

export function GiveawayFormClient({ slug }: { slug: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [ig, setIg] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/giveaway/entry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, phone, email, instagramHandle: ig })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit entry.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200">
        <CheckCircle2 className="h-8 w-8 mx-auto" />
        <h3 className="font-semibold text-base">You&apos;re Entered! Good Luck!</h3>
        <p className="text-xs">
          We&apos;ll notify the randomly selected winner via WhatsApp / Email to pick their preferred color or size.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 text-xs">
      <div className="flex items-center gap-2 text-sm font-bold">
        <Gift className="h-4 w-4 text-[var(--ym-taupe)]" /> Enter Free Giveaway
      </div>
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">{error}</div>}
      <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name *" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
      <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Sri Lanka WhatsApp / Phone (+94 7X...) *" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
      <input value={ig} onChange={(e) => setIg(e.target.value)} placeholder="Instagram Handle (optional, e.g. @yourname)" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2.5" />
      <button
        type="submit"
        disabled={loading}
        style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
        className="w-full rounded-full py-3 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Submitting..." : "Submit Free Entry"}
      </button>
    </form>
  );
}
