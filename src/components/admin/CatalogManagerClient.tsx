"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { formatLKR, rupeesToCents, type CurrencyConfig } from "@/lib/currency";
import { deriveStockStatus } from "@/lib/stock";

type VariantRow = {
  id: string;
  sku: string;
  productTitle: string;
  productTypeName: string;
  title: string;
  priceCents: number;
  salePriceCents: number | null;
  onHandQty: number;
  reservedQty: number;
  allowPreorder: boolean;
  active: boolean;
};

type MetaProps = {
  productTypes: Array<{ id: string; slug: string; name: string; showSizeChart: boolean; isFragileDefault: boolean }>;
  categories: Array<{ id: string; name: string }>;
  sizeCharts: Array<{ id: string; name: string }>;
  variants: VariantRow[];
  currency: CurrencyConfig;
  lowStockThreshold: number;
};

export function CatalogManagerClient({
  productTypes,
  categories,
  sizeCharts,
  variants,
  currency,
  lowStockThreshold
}: MetaProps) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  // New Product form
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [typeId, setTypeId] = useState(productTypes[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [sizeChartId, setSizeChartId] = useState(sizeCharts[0]?.id ?? "");
  const [priceRs, setPriceRs] = useState("4500");
  const [saleRs, setSaleRs] = useState("");
  const [sizesInput, setSizesInput] = useState("S, M, L, XL");
  const [colorLabel, setColorLabel] = useState("Blush Beige");
  const [colorHex, setColorHex] = useState("#E9D2C2");
  const [colorImg, setColorImg] = useState("");
  const [initialStock, setInitialStock] = useState("10");

  const selectedType = productTypes.find((t) => t.id === typeId);

  async function updateVariant(variantId: string, patch: Record<string, unknown>) {
    setMsg("");
    const res = await fetch("/api/admin/variants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, ...patch })
    });
    setMsg(res.ok ? "Variant saved & storefront synced!" : "Update failed.");
    router.refresh();
  }

  async function uploadSwatchImg(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "products");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) setColorImg(data.url);
    else setMsg(data.error || "Upload failed");
  }

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        subtitle,
        productTypeId: typeId,
        categoryId: categoryId || null,
        sizeChartId: selectedType?.showSizeChart ? sizeChartId || null : null,
        isFragile: selectedType?.isFragileDefault ?? false,
        optionName: selectedType?.slug === "jewelry" ? "Finish" : "Color",
        swatches: [{ label: colorLabel, hexColor: colorHex, imageUrl: colorImg, stock: Number(initialStock) || 0 }],
        sizes: selectedType?.showSizeChart ? sizesInput.split(",").map((s) => s.trim()).filter(Boolean) : [],
        priceCents: rupeesToCents(priceRs),
        salePriceCents: saleRs ? rupeesToCents(saleRs) : null
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Could not create product.");
      return;
    }
    setMsg(`Created "${title}"! Live on storefront now.`);
    setTitle("");
    setShowCreate(false);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Catalog, Stock &amp; LKR Pricing</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Manage Clothing, Crochet, Earrings/Pendants &amp; Gift Items — edits reflect live on the site.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
          className="rounded-full px-5 py-2 text-xs font-semibold"
        >
          {showCreate ? "Close Form" : "+ New Product"}
        </button>
      </div>

      {msg && <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs font-medium">{msg}</div>}

      {showCreate && (
        <form onSubmit={createProduct} className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold">Add Product (Auto-adapts to Clothing / Crochet / Jewelry / Gifts)</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Product Title *" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <select value={typeId} onChange={(e) => setTypeId(e.target.value)} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
              {productTypes.map((pt) => <option key={pt.id} value={pt.id}>{pt.name}</option>)}
            </select>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Short subtitle / highlight" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          <div className="grid gap-3 sm:grid-cols-4">
            <input required type="number" value={priceRs} onChange={(e) => setPriceRs(e.target.value)} placeholder="Price (Rs.)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input type="number" value={saleRs} onChange={(e) => setSaleRs(e.target.value)} placeholder="Sale Price (Rs., optional)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={colorLabel} onChange={(e) => setColorLabel(e.target.value)} placeholder="Color / Finish Name" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <div className="flex items-center gap-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2">
              <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-6 w-6 rounded cursor-pointer" />
              <input type="number" value={initialStock} onChange={(e) => setInitialStock(e.target.value)} placeholder="Stock" className="w-full bg-transparent py-2" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[var(--ym-taupe)] px-3 py-2 cursor-pointer">
              <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
              <span>{colorImg ? "Photo Uploaded ✓" : "Upload Swatch Photo"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadSwatchImg(e.target.files[0])} />
            </label>
            {selectedType?.showSizeChart && (
              <>
                <select value={sizeChartId} onChange={(e) => setSizeChartId(e.target.value)} className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2">
                  {sizeCharts.map((sc) => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
                </select>
                <input value={sizesInput} onChange={(e) => setSizesInput(e.target.value)} placeholder="Sizes (e.g. S, M, L, XL)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
              </>
            )}
          </div>
          <button type="submit" style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="rounded-full px-6 py-2.5 font-semibold">
            Save &amp; Publish Product
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-3">Product / SKU</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Base (Rs.)</th>
                <th className="px-3 py-3">Sale (Rs.)</th>
                <th className="px-3 py-3">Stock Qty</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {variants.map((v) => {
                const st = deriveStockStatus(v.onHandQty, v.reservedQty, lowStockThreshold, v.allowPreorder);
                return (
                  <tr key={v.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{v.productTitle} — {v.title}</div>
                      <div className="font-mono text-[10px] text-[var(--ym-muted)]">{v.sku}</div>
                    </td>
                    <td className="px-3 py-3 text-[var(--ym-muted)]">{v.productTypeName}</td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        defaultValue={Math.round(v.priceCents / 100)}
                        onBlur={(e) => updateVariant(v.id, { priceCents: rupeesToCents(e.target.value) })}
                        className="w-24 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1"
                      />
                      <span className="sr-only">{formatLKR(v.priceCents, currency)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        defaultValue={v.salePriceCents ? Math.round(v.salePriceCents / 100) : ""}
                        placeholder="—"
                        onBlur={(e) =>
                          updateVariant(v.id, {
                            salePriceCents: e.target.value ? rupeesToCents(e.target.value) : null
                          })
                        }
                        className="w-24 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        defaultValue={v.onHandQty}
                        onBlur={(e) => updateVariant(v.id, { onHandQty: Math.max(0, Number(e.target.value)) })}
                        className="w-16 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-2.5 py-0.5 font-semibold">
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
