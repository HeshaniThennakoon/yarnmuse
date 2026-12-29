"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Make sure the database is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--ym-bg)] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/seed/brand-logo-card.png"
            alt="Store Logo"
            className="mx-auto h-16 w-16 rounded-2xl object-contain border border-[var(--ym-border)]"
          />
          <h1 className="font-heading text-3xl font-semibold text-[var(--ym-ink)]">
            Owner Admin Panel
          </h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Sign in to manage brand, logo, catalog, size charts, orders, coupons &amp; giveaways.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-rose-800">
              {error}
            </div>
          )}
          <label className="block space-y-1 font-semibold">
            <span>Admin Email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yarnmuseandcrafts@gmail.com"
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="block space-y-1 font-semibold">
            <span>Password</span>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In to Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
