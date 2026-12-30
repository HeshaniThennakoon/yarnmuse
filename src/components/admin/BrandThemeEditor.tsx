"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import type { ThemePalette } from "@/db";

type Props = {
  initialStore: {
    brandName: string;
    tagline: string;
    phone: string;
    email: string;
    lightLogoUrl: string;
    darkLogoUrl: string;
    logoMaxHeightPx: number;
    announcementEnabled: boolean;
    announcementText: string;
    footerCopyright: string;
  };
  initialShowToggle: boolean;
  initialLight: ThemePalette;
  initialDark: ThemePalette;
};

export function BrandThemeEditor({
  initialStore,
  initialShowToggle,
  initialLight,
  initialDark
}: Props) {
  const router = useRouter();
  const [store, setStore] = useState(initialStore);
  const [showToggle, setShowToggle] = useState(initialShowToggle);
  const [light, setLight] = useState<ThemePalette>(initialLight);
  const [dark, setDark] = useState<ThemePalette>(initialDark);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function uploadLogo(file: File, target: "lightLogoUrl" | "darkLogoUrl") {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "logos");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Logo upload failed.");
      return;
    }
    setStore((prev) => ({ ...prev, [target]: data.url }));
    setMsg("Logo uploaded — click Publish Changes Live to apply across the site.");
  }

  async function save() {
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/brand-theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...store,
          showThemeIconToggle: showToggle,
          lightTokens: light,
          darkTokens: dark
        })
      });
      const data = await res.json();
      if (res.ok) {
        router.refresh();
        setMsg("Published live! Refresh the storefront to verify.");
      } else {
        setMsg(data.error || "Save failed.");
      }
    } finally {
      setSaving(false);
    }
  }

  const colorFields: Array<{ key: keyof ThemePalette; label: string }> = [
    { key: "bg", label: "Canvas Background" },
    { key: "surface", label: "Card Surface" },
    { key: "blush", label: "Blush Hero / Accent" },
    { key: "wash", label: "Rose Wash Surface" },
    { key: "taupe", label: "Brand Taupe" },
    { key: "cta", label: "Link / Secondary CTA" },
    { key: "ink", label: "Primary Text / Button" },
    { key: "border", label: "Borders" }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Brand, Logo Auto-Fit &amp; Theme</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Rename your business, upload any logo image (auto-resized), and edit Light + Dark palettes with zero code.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
          className="rounded-full px-6 py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Publishing..." : "Publish Changes Live"}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2.5 text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 text-xs">
          <h2 className="text-sm font-bold">Store Identity</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 font-medium">
              <span>Business / Brand Name</span>
              <input value={store.brandName} onChange={(e) => setStore({ ...store, brandName: e.target.value })} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 text-sm font-semibold" />
            </label>
            <label className="space-y-1 font-medium">
              <span>Tagline</span>
              <input value={store.tagline} onChange={(e) => setStore({ ...store, tagline: e.target.value })} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 text-sm" />
            </label>
            <label className="space-y-1 font-medium">
              <span>Phone / WhatsApp (+94)</span>
              <input value={store.phone} onChange={(e) => setStore({ ...store, phone: e.target.value })} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            </label>
            <label className="space-y-1 font-medium">
              <span>Contact Email</span>
              <input value={store.email} onChange={(e) => setStore({ ...store, email: e.target.value })} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            </label>
          </div>

          <label className="block space-y-1 font-medium">
            <span>Top Announcement Bar Text</span>
            <input value={store.announcementText} onChange={(e) => setStore({ ...store, announcementText: e.target.value })} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </label>
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={store.announcementEnabled} onChange={(e) => setStore({ ...store, announcementEnabled: e.target.checked })} />
              <span>Show Announcement Bar</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showToggle} onChange={(e) => setShowToggle(e.target.checked)} />
              <span>Show Icon-Only Dark/Light Toggle in Header</span>
            </label>
          </div>

          {/* Logo Uploads + Auto-Fit Slider */}
          <div className="border-t border-[var(--ym-border)] pt-4 space-y-3">
            <h2 className="text-sm font-bold">Auto-Adjusting Logo Images</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--ym-taupe)] p-3 cursor-pointer">
                <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
                <span>Upload Light Mode Logo</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0], "lightLogoUrl")} />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--ym-taupe)] p-3 cursor-pointer">
                <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
                <span>Upload Dark Mode Logo</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0], "darkLogoUrl")} />
              </label>
            </div>
            <label className="flex items-center gap-3">
              <span className="whitespace-nowrap">Auto-Fit Max Logo Height: <strong className="tabular-nums">{store.logoMaxHeightPx}px</strong></span>
              <input type="range" min={24} max={56} value={store.logoMaxHeightPx} onChange={(e) => setStore({ ...store, logoMaxHeightPx: Number(e.target.value) })} className="flex-1" />
            </label>
          </div>

          {/* Dual Light & Dark Color Pickers */}
          <div className="border-t border-[var(--ym-border)] pt-4 space-y-3">
            <h2 className="text-sm font-bold">Light Theme Colors</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {colorFields.map((f) => (
                <label key={`l-${f.key}`} className="space-y-1">
                  <span className="text-[11px] text-[var(--ym-muted)] block">{f.label}</span>
                  <div className="flex items-center gap-1.5 rounded-lg border border-[var(--ym-border)] p-1">
                    <input type="color" value={light[f.key]} onChange={(e) => setLight({ ...light, [f.key]: e.target.value })} className="h-6 w-6 rounded border-0 cursor-pointer" />
                    <span className="font-mono text-[10px]">{light[f.key]}</span>
                  </div>
                </label>
              ))}
            </div>
            <h2 className="text-sm font-bold pt-2">Dark Theme Colors</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {colorFields.map((f) => (
                <label key={`d-${f.key}`} className="space-y-1">
                  <span className="text-[11px] text-[var(--ym-muted)] block">{f.label}</span>
                  <div className="flex items-center gap-1.5 rounded-lg border border-[var(--ym-border)] p-1">
                    <input type="color" value={dark[f.key]} onChange={(e) => setDark({ ...dark, [f.key]: e.target.value })} className="h-6 w-6 rounded border-0 cursor-pointer" />
                    <span className="font-mono text-[10px]">{dark[f.key]}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Live Auto-Fit Header Previews */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold">Live Auto-Fit Header Previews</h2>
            <div className="space-y-1.5">
              <div className="text-[var(--ym-muted)]">Desktop Light Header</div>
              <div className="rounded-xl border p-3 flex items-center justify-between gap-2" style={{ backgroundColor: light.surface, borderColor: light.border, color: light.ink }}>
                <div className="flex items-center gap-2 min-w-0">
                  {store.lightLogoUrl && <img src={store.lightLogoUrl} alt="" style={{ maxHeight: `${store.logoMaxHeightPx}px` }} className="w-auto h-auto max-w-[140px] object-contain rounded" />}
                  <span className="font-heading text-base font-semibold truncate">{store.brandName}</span>
                </div>
                <span className="rounded-full border px-2.5 py-0.5 text-[10px]" style={{ borderColor: light.border }}>Bag</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[var(--ym-muted)]">Desktop Dark Header</div>
              <div className="rounded-xl border p-3 flex items-center justify-between gap-2" style={{ backgroundColor: dark.surface, borderColor: dark.border, color: dark.ink }}>
                <div className="flex items-center gap-2 min-w-0">
                  {(store.darkLogoUrl || store.lightLogoUrl) && <img src={store.darkLogoUrl || store.lightLogoUrl} alt="" style={{ maxHeight: `${store.logoMaxHeightPx}px` }} className="w-auto h-auto max-w-[140px] object-contain rounded" />}
                  <span className="font-heading text-base font-semibold truncate">{store.brandName}</span>
                </div>
                <span className="rounded-full border px-2.5 py-0.5 text-[10px]" style={{ borderColor: dark.border }}>Bag</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[var(--ym-muted)]">Mobile Header (390px)</div>
              <div className="rounded-xl border p-2.5 flex items-center justify-between max-w-[270px]" style={{ backgroundColor: light.surface, borderColor: light.border, color: light.ink }}>
                <div className="flex items-center gap-1.5 min-w-0">
                  {store.lightLogoUrl && <img src={store.lightLogoUrl} alt="" style={{ maxHeight: `${Math.min(store.logoMaxHeightPx, 30)}px` }} className="w-auto h-auto max-w-[100px] object-contain rounded" />}
                  <span className="font-heading text-sm font-semibold truncate">{store.brandName}</span>
                </div>
                <span>☰</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
