"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import {
  CategoriesPanel,
  ProductTypesPanel,
  type AdminCategoryRow,
  type AdminProductTypeRow
} from "./TaxonomyManager";
import { formatLKR, rupeesToCents, type CurrencyConfig } from "@/lib/currency";
import { deriveStockStatus } from "@/lib/stock";

type SwatchDraft = {
  id?: string;
  label: string;
  hexColor: string;
  imageUrl: string;
  mediaType: "image" | "video" | "model3d";
  model3dUrl: string;
  priceRs: string;
  saleRs: string;
  stock: string;
};

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  careNotes: string;
  productTypeId: string;
  productTypeName: string;
  categoryId: string | null;
  categoryName: string;
  sizeChartId: string | null;
  isFragile: boolean;
  allowGiftWrap: boolean;
  leadTimeDays: number;
  featured: boolean;
  status: string;
  imageUrl: string;
  variantCount: number;
  sizes: string[];
  swatches: Array<{
    id: string;
    label: string;
    hexColor: string;
    imageUrl: string;
    mediaType: string;
    model3dUrl: string;
    priceCents: number;
    salePriceCents: number | null;
    stock: number;
  }>;
};

type VariantRow = {
  id: string;
  productId: string;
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

type ProductFormState = {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  careNotes: string;
  productTypeId: string;
  categoryId: string;
  sizeChartId: string;
  sizesInput: string;
  isFragile: boolean;
  allowGiftWrap: boolean;
  leadTimeDays: number;
  featured: boolean;
  status: string;
  swatches: SwatchDraft[];
};

type MetaProps = {
  productTypes: AdminProductTypeRow[];
  categories: AdminCategoryRow[];
  sizeCharts: Array<{ id: string; name: string }>;
  products: ProductRow[];
  variants: VariantRow[];
  currency: CurrencyConfig;
  lowStockThreshold: number;
};

export function CatalogManagerClient({
  productTypes,
  categories,
  sizeCharts,
  products,
  variants,
  currency,
  lowStockThreshold
}: MetaProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"products" | "types" | "categories">("products");
  const [msg, setMsg] = useState("");
  const [formState, setFormState] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [variantPage, setVariantPage] = useState(1);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>({});

  const VARIANTS_PAGE_SIZE = 10;
  const productVariantGroups = (() => {
    const map = new Map<string, { productId: string; productTitle: string; productTypeName: string; items: VariantRow[] }>();
    for (const v of variants) {
      let grp = map.get(v.productId);
      if (!grp) {
        grp = {
          productId: v.productId,
          productTitle: v.productTitle,
          productTypeName: v.productTypeName,
          items: []
        };
        map.set(v.productId, grp);
      }
      grp.items.push(v);
    }
    return Array.from(map.values());
  })();
  const totalVariantPages = Math.max(1, Math.ceil(productVariantGroups.length / VARIANTS_PAGE_SIZE));
  const safeVariantPage = Math.min(variantPage, totalVariantPages);
  const pagedVariantGroups = productVariantGroups.slice(
    (safeVariantPage - 1) * VARIANTS_PAGE_SIZE,
    safeVariantPage * VARIANTS_PAGE_SIZE
  );

  function openCreateForm() {
    const firstType = productTypes[0];
    setFormState({
      title: "",
      subtitle: "",
      description: "",
      careNotes: "",
      productTypeId: firstType?.id ?? "",
      categoryId: categories[0]?.id ?? "",
      sizeChartId: sizeCharts[0]?.id ?? "",
      sizesInput: "S, M, L, XL",
      isFragile: firstType?.isFragileDefault ?? false,
      allowGiftWrap: true,
      leadTimeDays: 0,
      featured: true,
      status: "ACTIVE",
      swatches: [
        {
          label: "Blush Beige",
          hexColor: "#E9D2C2",
          imageUrl: "",
          mediaType: "image",
          model3dUrl: "",
          priceRs: "4500",
          saleRs: "",
          stock: "10"
        }
      ]
    });
  }

  function openEditForm(p: ProductRow) {
    setFormState({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      careNotes: p.careNotes,
      productTypeId: p.productTypeId,
      categoryId: p.categoryId ?? "",
      sizeChartId: p.sizeChartId ?? "",
      sizesInput: p.sizes.length > 0 ? p.sizes.join(", ") : "S, M, L, XL",
      isFragile: p.isFragile,
      allowGiftWrap: p.allowGiftWrap,
      leadTimeDays: p.leadTimeDays,
      featured: p.featured,
      status: p.status,
      swatches:
        p.swatches.length > 0
          ? p.swatches.map((sw) => ({
              id: sw.id,
              label: sw.label,
              hexColor: sw.hexColor,
              imageUrl: sw.imageUrl,
              mediaType: (sw.mediaType === "video" || sw.mediaType === "model3d" ? sw.mediaType : "image") as
                | "image"
                | "video"
                | "model3d",
              model3dUrl: sw.model3dUrl ?? "",
              priceRs: String(Math.round(sw.priceCents / 100)),
              saleRs: sw.salePriceCents ? String(Math.round(sw.salePriceCents / 100)) : "",
              stock: String(sw.stock)
            }))
          : [
              {
                label: "Default",
                hexColor: "#E9D2C2",
                imageUrl: p.imageUrl,
                mediaType: "image",
                model3dUrl: "",
                priceRs: "4500",
                saleRs: "",
                stock: "10"
              }
            ]
    });
  }

  const activeType = formState
    ? productTypes.find((t) => t.id === formState.productTypeId)
    : undefined;

  function updateSwatch(idx: number, patch: Partial<SwatchDraft>) {
    setFormState((prev) => {
      if (!prev) return prev;
      const next = [...prev.swatches];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, swatches: next };
    });
  }

  function addSwatch() {
    setFormState((prev) => {
      if (!prev) return prev;
      const last = prev.swatches[prev.swatches.length - 1];
      return {
        ...prev,
        swatches: [
          ...prev.swatches,
          {
            label: "",
            hexColor: "#93857A",
            imageUrl: "",
            mediaType: "image",
            model3dUrl: "",
            priceRs: last?.priceRs ?? "4500",
            saleRs: last?.saleRs ?? "",
            stock: last?.stock ?? "10"
          }
        ]
      };
    });
  }

  function removeSwatch(idx: number) {
    setFormState((prev) => {
      if (!prev || prev.swatches.length <= 1) return prev;
      return {
        ...prev,
        swatches: prev.swatches.filter((_, i) => i !== idx)
      };
    });
  }

  async function uploadSwatchImg(idx: number, file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "products");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) updateSwatch(idx, { imageUrl: data.url });
    else setMsg(data.error || "Upload failed");
  }

  async function uploadSwatch3dOrClip(idx: number, file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "products-3d");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      updateSwatch(idx, {
        model3dUrl: data.url,
        mediaType: data.mediaKind === "video" ? "video" : "model3d"
      });
    } else {
      setMsg(data.error || "3D / clip upload failed");
    }
  }

  async function submitProductForm(e: React.FormEvent) {
    e.preventDefault();
    if (!formState) return;
    setSaving(true);
    setMsg("");

    const isEdit = Boolean(formState.id);
    const sizes = activeType?.showSizeChart
      ? formState.sizesInput.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const payload = {
      id: formState.id,
      title: formState.title,
      subtitle: formState.subtitle,
      description: formState.description,
      careNotes: formState.careNotes,
      productTypeId: formState.productTypeId,
      categoryId: formState.categoryId || null,
      sizeChartId: activeType?.showSizeChart ? formState.sizeChartId || null : null,
      isFragile: formState.isFragile,
      allowGiftWrap: formState.allowGiftWrap,
      leadTimeDays: Number(formState.leadTimeDays) || 0,
      featured: formState.featured,
      status: formState.status,
      optionName: activeType?.slug === "jewelry" ? "Finish" : "Color",
      sizes,
      swatches: formState.swatches.map((sw) => ({
        id: sw.id,
        label: sw.label,
        hexColor: sw.hexColor,
        imageUrl: sw.imageUrl,
        mediaType: sw.mediaType,
        model3dUrl: sw.model3dUrl,
        priceCents: rupeesToCents(sw.priceRs || "0"),
        salePriceCents: sw.saleRs ? rupeesToCents(sw.saleRs) : null,
        stock: Math.max(0, Number(sw.stock) || 0)
      }))
    };

    try {
      const res = await fetch("/api/admin/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Could not save product.");
        return;
      }
      setMsg(
        isEdit
          ? `Updated "${formState.title}"! All colors & prices synced.`
          : `Created "${formState.title}"! Live on storefront now.`
      );
      setFormState(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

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

  async function deleteProduct(product: ProductRow) {
    if (
      !window.confirm(
        `Delete "${product.title}" and all ${product.variantCount} of its variant(s)? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(product.id);
    setMsg("");
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(product.id)}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Could not delete product.");
        return;
      }
      if (formState?.id === product.id) setFormState(null);
      setMsg(`Deleted "${product.title}".`);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Catalog, Stock &amp; LKR Pricing</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Manage Clothing, Crochet, Earrings/Pendants &amp; Gift Items — edits reflect live on the site.
          </p>
        </div>
        {activeTab === "products" && (
          <button
            type="button"
            onClick={() => (formState && !formState.id ? setFormState(null) : openCreateForm())}
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="rounded-full px-5 py-2 text-xs font-semibold"
          >
            {formState && !formState.id ? "Close Form" : "+ New Product"}
          </button>
        )}
      </div>

      {/* Catalog Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--ym-border)] pb-3 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`rounded-full px-4 py-1.5 font-semibold transition ${
            activeTab === "products"
              ? "bg-[var(--ym-ink)] text-[var(--ym-bg)]"
              : "border border-[var(--ym-border)] bg-[var(--ym-surface)] hover:bg-[var(--ym-wash)]"
          }`}
        >
          Products &amp; Variants ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("types")}
          className={`rounded-full px-4 py-1.5 font-semibold transition ${
            activeTab === "types"
              ? "bg-[var(--ym-ink)] text-[var(--ym-bg)]"
              : "border border-[var(--ym-border)] bg-[var(--ym-surface)] hover:bg-[var(--ym-wash)]"
          }`}
        >
          Product Types ({productTypes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`rounded-full px-4 py-1.5 font-semibold transition ${
            activeTab === "categories"
              ? "bg-[var(--ym-ink)] text-[var(--ym-bg)]"
              : "border border-[var(--ym-border)] bg-[var(--ym-surface)] hover:bg-[var(--ym-wash)]"
          }`}
        >
          Categories ({categories.length})
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs font-medium">
          {msg}
        </div>
      )}

      {activeTab === "types" && (
        <ProductTypesPanel productTypes={productTypes} onStatus={setMsg} />
      )}

      {activeTab === "categories" && (
        <CategoriesPanel categories={categories} productTypes={productTypes} onStatus={setMsg} />
      )}

      {activeTab === "products" && (
        <>

      {/* Unified Create / Edit Product Form */}
      {formState && (
        <form
          onSubmit={submitProductForm}
          className="rounded-2xl border border-[var(--ym-taupe)] bg-[var(--ym-surface)] p-5 space-y-5 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">
              {formState.id ? `Edit Product: ${formState.title}` : "Add New Product"}
            </h2>
            <button
              type="button"
              onClick={() => setFormState(null)}
              className="text-[var(--ym-muted)] hover:underline"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Product Title *</span>
              <input
                required
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="e.g. Ceylon Linen Shirt"
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Product Type</span>
              <select
                value={formState.productTypeId}
                onChange={(e) => {
                  const pt = productTypes.find((t) => t.id === e.target.value);
                  setFormState({
                    ...formState,
                    productTypeId: e.target.value,
                    isFragile: pt?.isFragileDefault ?? formState.isFragile
                  });
                }}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              >
                {productTypes.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Category</span>
              <select
                value={formState.categoryId}
                onChange={(e) => setFormState({ ...formState, categoryId: e.target.value })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Subtitle / Highlight</span>
            <input
              value={formState.subtitle}
              onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
              placeholder="Short subtitle / highlight"
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Description</span>
              <textarea
                rows={2}
                value={formState.description}
                onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                placeholder="Product story & details"
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Care Notes</span>
              <textarea
                rows={2}
                value={formState.careNotes}
                onChange={(e) => setFormState({ ...formState, careNotes: e.target.value })}
                placeholder="Wash / care instructions"
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
          </div>

          {/* Colors / Finishes with Per-Color Price */}
          <div className="space-y-3 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold">
                  {activeType?.slug === "jewelry" ? "Finishes" : "Colors / Swatches"} &amp; Per-Color Pricing
                </h3>
                <p className="text-[11px] text-[var(--ym-muted)]">
                  Add multiple colors for the same design—each color can have its own photo and price (Rs.).
                </p>
              </div>
              <button
                type="button"
                onClick={addSwatch}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add {activeType?.slug === "jewelry" ? "Finish" : "Color"}
              </button>
            </div>

            <div className="space-y-2.5">
              {formState.swatches.map((sw, idx) => (
                <div
                  key={sw.id ?? `new-${idx}`}
                  className="grid gap-2 sm:grid-cols-12 items-center rounded-xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-2.5"
                >
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <input
                      type="color"
                      value={sw.hexColor}
                      onChange={(e) => updateSwatch(idx, { hexColor: e.target.value })}
                      className="h-7 w-7 shrink-0 rounded cursor-pointer"
                    />
                    <input
                      required
                      value={sw.label}
                      onChange={(e) => updateSwatch(idx, { label: e.target.value })}
                      placeholder="Color Name *"
                      className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      required
                      type="number"
                      min={0}
                      value={sw.priceRs}
                      onChange={(e) => updateSwatch(idx, { priceRs: e.target.value })}
                      placeholder="Price (Rs.) *"
                      className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      value={sw.saleRs}
                      onChange={(e) => updateSwatch(idx, { saleRs: e.target.value })}
                      placeholder="Sale (Rs.)"
                      className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      value={sw.stock}
                      onChange={(e) => updateSwatch(idx, { stock: e.target.value })}
                      placeholder="Stock"
                      title="Initial stock for new color/sizes"
                      className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5">
                    {sw.imageUrl && (
                      <img
                        src={sw.imageUrl}
                        alt={sw.label || "Swatch"}
                        className="h-7 w-7 rounded border border-[var(--ym-border)] object-cover shrink-0"
                      />
                    )}
                    <label className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--ym-taupe)] px-2 py-1 cursor-pointer truncate">
                      <Upload className="h-3 w-3 shrink-0 text-[var(--ym-taupe)]" />
                      <span className="truncate">{sw.imageUrl ? "Photo ✓" : "Photo"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadSwatchImg(idx, e.target.files[0])}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--ym-cta)] px-2 py-1 cursor-pointer truncate" title="Upload .glb 3D model or .webm/.mp4 clip">
                      <Upload className="h-3 w-3 shrink-0 text-[var(--ym-cta)]" />
                      <span className="truncate">
                        {sw.model3dUrl ? (sw.mediaType === "video" ? "Clip ✓" : "3D ✓") : "3D / Clip"}
                      </span>
                      <input
                        type="file"
                        accept=".glb,.gltf,.webm,.mp4,model/gltf-binary,model/gltf+json,video/webm,video/mp4"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadSwatch3dOrClip(idx, e.target.files[0])}
                      />
                    </label>
                    {sw.model3dUrl && (
                      <button
                        type="button"
                        onClick={() => updateSwatch(idx, { model3dUrl: "", mediaType: "image" })}
                        title="Remove 3D / Clip"
                        className="text-[10px] text-rose-600 hover:underline"
                      >
                        Clear 3D
                      </button>
                    )}
                  </div>
                  <div className="sm:col-span-1 text-right">
                    {formState.swatches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSwatch(idx)}
                        title="Remove color"
                        className="inline-flex items-center justify-center rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sizes & Product Settings */}
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Status</span>
              <select
                value={formState.status}
                onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Lead Time (Days)</span>
              <input
                type="number"
                min={0}
                value={formState.leadTimeDays}
                onChange={(e) =>
                  setFormState({ ...formState, leadTimeDays: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            {activeType?.showSizeChart && (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Size Chart</span>
                  <select
                    value={formState.sizeChartId}
                    onChange={(e) => setFormState({ ...formState, sizeChartId: e.target.value })}
                    className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
                  >
                    <option value="">None</option>
                    {sizeCharts.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Sizes</span>
                  <input
                    value={formState.sizesInput}
                    onChange={(e) => setFormState({ ...formState, sizesInput: e.target.value })}
                    placeholder="S, M, L, XL"
                    className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
                  />
                </label>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.featured}
                onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
              />
              <span>Featured on Home</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.isFragile}
                onChange={(e) => setFormState({ ...formState, isFragile: e.target.checked })}
              />
              <span>Fragile Packing Badge</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.allowGiftWrap}
                onChange={(e) => setFormState({ ...formState, allowGiftWrap: e.target.checked })}
              />
              <span>Allow Gift Wrap</span>
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
              className="rounded-full px-6 py-2.5 font-semibold disabled:opacity-60"
            >
              {saving ? "Saving..." : formState.id ? "Save Changes" : "Save & Publish Product"}
            </button>
            <button
              type="button"
              onClick={() => setFormState(null)}
              className="rounded-full border border-[var(--ym-border)] px-5 py-2.5 font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Products Table (Edit / Delete one by one) */}
      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--ym-border)] px-4 py-3">
          <h2 className="text-sm font-bold">Products ({products.length})</h2>
          <span className="text-[11px] text-[var(--ym-muted)]">Edit details, colors &amp; prices or delete products</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-3 py-3">Type / Category</th>
                <th className="px-3 py-3">Colors</th>
                <th className="px-3 py-3">Variants</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-10 w-10 rounded-lg border border-[var(--ym-border)] object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-wash)]" />
                      )}
                      <div>
                        <div className="font-semibold">{p.title}</div>
                        <div className="text-[11px] text-[var(--ym-muted)] line-clamp-1">
                          {p.subtitle || p.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[var(--ym-muted)]">
                    <div>{p.productTypeName}</div>
                    <div className="text-[11px]">{p.categoryName}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      {p.swatches.map((sw) => (
                        <span
                          key={sw.id}
                          title={`${sw.label} (${formatLKR(sw.salePriceCents ?? sw.priceCents, currency)})`}
                          style={{ backgroundColor: sw.hexColor }}
                          className="h-4 w-4 rounded-full border border-[var(--ym-border)]"
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3 tabular-nums">{p.variantCount}</td>
                  <td className="px-3 py-3">
                    <span className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-2.5 py-0.5 font-semibold">
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(p)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => deleteProduct(p)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === p.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ym-muted)]">
                    No products yet. Click &ldquo;+ New Product&rdquo; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Variants & Stock Table (1 row per product, 10 products per page) */}
      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ym-border)] px-4 py-3">
          <h2 className="text-sm font-bold">
            Variants, Stock &amp; Pricing ({productVariantGroups.length} products · {variants.length} variants)
          </h2>
          <span className="text-[11px] text-[var(--ym-muted)]">
            1 row per product · 10 per page · Inline edits save on blur
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-3">Product / Variant / SKU</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Base (Rs.)</th>
                <th className="px-3 py-3">Sale (Rs.)</th>
                <th className="px-3 py-3">Stock Qty</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {pagedVariantGroups.map((grp) => {
                const selectedId = selectedVariantByProduct[grp.productId];
                const v = grp.items.find((item) => item.id === selectedId) ?? grp.items[0];
                const st = deriveStockStatus(v.onHandQty, v.reservedQty, lowStockThreshold, v.allowPreorder);
                const totalStock = grp.items.reduce((sum, item) => sum + item.onHandQty, 0);
                return (
                  <tr key={grp.productId}>
                    <td className="px-4 py-3 space-y-1">
                      <div className="font-semibold">{grp.productTitle}</div>
                      {grp.items.length > 1 ? (
                        <select
                          value={v.id}
                          onChange={(e) =>
                            setSelectedVariantByProduct((prev) => ({ ...prev, [grp.productId]: e.target.value }))
                          }
                          className="rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1 text-[11px]"
                        >
                          {grp.items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title} ({item.onHandQty} in stock)
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-[11px] text-[var(--ym-muted)]">{v.title}</div>
                      )}
                      <div className="font-mono text-[10px] text-[var(--ym-muted)]">{v.sku}</div>
                    </td>
                    <td className="px-3 py-3 text-[var(--ym-muted)]">{grp.productTypeName}</td>
                    <td className="px-3 py-3">
                      <input
                        key={`${v.id}-price-${v.priceCents}`}
                        type="number"
                        defaultValue={Math.round(v.priceCents / 100)}
                        onBlur={(e) => updateVariant(v.id, { priceCents: rupeesToCents(e.target.value) })}
                        className="w-24 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1"
                      />
                      <span className="sr-only">{formatLKR(v.priceCents, currency)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        key={`${v.id}-sale-${v.salePriceCents ?? "none"}`}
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
                      <div className="flex items-center gap-2">
                        <input
                          key={`${v.id}-qty-${v.onHandQty}`}
                          type="number"
                          min={0}
                          defaultValue={v.onHandQty}
                          onBlur={(e) => updateVariant(v.id, { onHandQty: Math.max(0, Number(e.target.value)) })}
                          className="w-16 rounded-lg border border-[var(--ym-border)] bg-[var(--ym-bg)] px-2 py-1"
                        />
                        {grp.items.length > 1 && (
                          <span className="text-[10px] text-[var(--ym-muted)]">Total: {totalStock}</span>
                        )}
                      </div>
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
        {productVariantGroups.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ym-border)] px-4 py-3 text-xs">
            <span className="text-[var(--ym-muted)]">
              Showing {(safeVariantPage - 1) * VARIANTS_PAGE_SIZE + 1}–
              {Math.min(safeVariantPage * VARIANTS_PAGE_SIZE, productVariantGroups.length)} of{" "}
              {productVariantGroups.length} products
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeVariantPage <= 1}
                onClick={() => setVariantPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-[var(--ym-border)] px-3 py-1 font-semibold hover:bg-[var(--ym-wash)] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="font-medium tabular-nums">
                Page {safeVariantPage} of {totalVariantPages}
              </span>
              <button
                type="button"
                disabled={safeVariantPage >= totalVariantPages}
                onClick={() => setVariantPage((p) => Math.min(totalVariantPages, p + 1))}
                className="rounded-full border border-[var(--ym-border)] px-3 py-1 font-semibold hover:bg-[var(--ym-wash)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}
