"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";

export type AdminProductTypeRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  showSizeChart: boolean;
  isFragileDefault: boolean;
  allowGiftOptions: boolean;
  allowCustomNote: boolean;
  defaultLeadTimeDays: number;
  sortOrder: number;
  productCount: number;
};

export type AdminCategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  productTypeId: string | null;
  productTypeName: string;
  featured: boolean;
  sortOrder: number;
  productCount: number;
};

type TypeFormState = {
  id?: string;
  name: string;
  description: string;
  showSizeChart: boolean;
  isFragileDefault: boolean;
  allowGiftOptions: boolean;
  allowCustomNote: boolean;
  defaultLeadTimeDays: number;
  sortOrder: number;
};

type CategoryFormState = {
  id?: string;
  name: string;
  description: string;
  imageUrl: string;
  productTypeId: string;
  featured: boolean;
  sortOrder: number;
};

export function ProductTypesPanel({
  productTypes,
  onStatus
}: {
  productTypes: AdminProductTypeRow[];
  onStatus: (msg: string) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<TypeFormState | null>(null);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setForm({
      name: "",
      description: "",
      showSizeChart: false,
      isFragileDefault: false,
      allowGiftOptions: true,
      allowCustomNote: false,
      defaultLeadTimeDays: 0,
      sortOrder: productTypes.length + 1
    });
  }

  function openEdit(pt: AdminProductTypeRow) {
    setForm({
      id: pt.id,
      name: pt.name,
      description: pt.description,
      showSizeChart: pt.showSizeChart,
      isFragileDefault: pt.isFragileDefault,
      allowGiftOptions: pt.allowGiftOptions,
      allowCustomNote: pt.allowCustomNote,
      defaultLeadTimeDays: pt.defaultLeadTimeDays,
      sortOrder: pt.sortOrder
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    onStatus("");
    try {
      const res = await fetch("/api/admin/product-types", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        onStatus(data.error || "Could not save product type.");
        return;
      }
      onStatus(form.id ? `Updated "${form.name}".` : `Created "${form.name}".`);
      setForm(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function remove(pt: AdminProductTypeRow) {
    if (!window.confirm(`Delete product type "${pt.name}"?`)) return;
    onStatus("");
    const res = await fetch(`/api/admin/product-types?id=${encodeURIComponent(pt.id)}`, {
      method: "DELETE"
    });
    const data = await res.json();
    if (!res.ok) {
      onStatus(data.error || "Could not delete product type.");
      return;
    }
    if (form?.id === pt.id) setForm(null);
    onStatus(`Deleted "${pt.name}".`);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--ym-muted)]">
          Product Types control Size Charts, Fragile badges, and appear automatically in the Storefront taskbar dropdown.
        </p>
        <button
          type="button"
          onClick={() => (form && !form.id ? setForm(null) : openCreate())}
          style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
          className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          {form && !form.id ? "Close" : "New Product Type"}
        </button>
      </div>

      {form && (
        <form onSubmit={save} className="rounded-2xl border border-[var(--ym-taupe)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">{form.id ? `Edit Type: ${form.name}` : "Add Product Type"}</h3>
            <button type="button" onClick={() => setForm(null)} className="text-[var(--ym-muted)] hover:underline">
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Clothing & Apparel"
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Default Lead Time (Days)</span>
              <input
                type="number"
                min={0}
                value={form.defaultLeadTimeDays}
                onChange={(e) => setForm({ ...form, defaultLeadTimeDays: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Sort Order</span>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Description</span>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description"
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
            />
          </label>
          <div className="flex flex-wrap gap-5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showSizeChart}
                onChange={(e) => setForm({ ...form, showSizeChart: e.target.checked })}
              />
              <span>Show Size Chart &amp; Sizes</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFragileDefault}
                onChange={(e) => setForm({ ...form, isFragileDefault: e.target.checked })}
              />
              <span>Fragile by Default</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowGiftOptions}
                onChange={(e) => setForm({ ...form, allowGiftOptions: e.target.checked })}
              />
              <span>Allow Gift Options</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowCustomNote}
                onChange={(e) => setForm({ ...form, allowCustomNote: e.target.checked })}
              />
              <span>Allow Custom Note</span>
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="rounded-full px-6 py-2.5 font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : form.id ? "Save Changes" : "Create Product Type"}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-3 py-3">Slug</th>
                <th className="px-3 py-3">Options</th>
                <th className="px-3 py-3">Products</th>
                <th className="px-3 py-3">Order</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {productTypes.map((pt) => (
                <tr key={pt.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{pt.name}</div>
                    <div className="text-[11px] text-[var(--ym-muted)]">{pt.description}</div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-[var(--ym-muted)]">{pt.slug}</td>
                  <td className="px-3 py-3 text-[11px] text-[var(--ym-muted)]">
                    {[
                      pt.showSizeChart && "Size Chart",
                      pt.isFragileDefault && "Fragile",
                      pt.allowCustomNote && "Custom Note"
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Standard"}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{pt.productCount}</td>
                  <td className="px-3 py-3 tabular-nums">{pt.sortOrder}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(pt)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(pt)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CategoriesPanel({
  categories,
  productTypes,
  onStatus
}: {
  categories: AdminCategoryRow[];
  productTypes: AdminProductTypeRow[];
  onStatus: (msg: string) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<CategoryFormState | null>(null);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setForm({
      name: "",
      description: "",
      imageUrl: "",
      productTypeId: productTypes[0]?.id ?? "",
      featured: true,
      sortOrder: categories.length + 1
    });
  }

  function openEdit(c: AdminCategoryRow) {
    setForm({
      id: c.id,
      name: c.name,
      description: c.description,
      imageUrl: c.imageUrl,
      productTypeId: c.productTypeId ?? "",
      featured: c.featured,
      sortOrder: c.sortOrder
    });
  }

  async function uploadImg(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "general");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && form) setForm({ ...form, imageUrl: data.url });
    else onStatus(data.error || "Upload failed");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    onStatus("");
    try {
      const res = await fetch("/api/admin/categories", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          productTypeId: form.productTypeId || null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        onStatus(data.error || "Could not save category.");
        return;
      }
      onStatus(form.id ? `Updated "${form.name}".` : `Created "${form.name}".`);
      setForm(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function remove(c: AdminCategoryRow) {
    if (!window.confirm(`Delete category "${c.name}"? Products in it will become uncategorized.`)) return;
    onStatus("");
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(c.id)}`, {
      method: "DELETE"
    });
    const data = await res.json();
    if (!res.ok) {
      onStatus(data.error || "Could not delete category.");
      return;
    }
    if (form?.id === c.id) setForm(null);
    onStatus(`Deleted "${c.name}".`);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--ym-muted)]">
          Categories group products and appear automatically under their Product Type in the Storefront taskbar dropdown.
        </p>
        <button
          type="button"
          onClick={() => (form && !form.id ? setForm(null) : openCreate())}
          style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
          className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          {form && !form.id ? "Close" : "New Category"}
        </button>
      </div>

      {form && (
        <form onSubmit={save} className="rounded-2xl border border-[var(--ym-taupe)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">{form.id ? `Edit Category: ${form.name}` : "Add Category"}</h3>
            <button type="button" onClick={() => setForm(null)} className="text-[var(--ym-muted)] hover:underline">
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Category Name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Linen Shirts"
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Linked Product Type</span>
              <select
                value={form.productTypeId}
                onChange={(e) => setForm({ ...form, productTypeId: e.target.value })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              >
                <option value="">None / General</option>
                {productTypes.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Sort Order</span>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--ym-muted)]">Description</span>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description"
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[var(--ym-taupe)] px-3 py-2 cursor-pointer">
              <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
              <span>{form.imageUrl ? "Image Uploaded ✓" : "Upload Category Image"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImg(e.target.files[0])} />
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              <span>Featured on Home</span>
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
            className="rounded-full px-6 py-2.5 font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : form.id ? "Save Changes" : "Create Category"}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ym-wash)]/50 text-[var(--ym-muted)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-3 py-3">Product Type</th>
                <th className="px-3 py-3">Products</th>
                <th className="px-3 py-3">Featured</th>
                <th className="px-3 py-3">Order</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-[11px] text-[var(--ym-muted)]">{c.description || c.slug}</div>
                  </td>
                  <td className="px-3 py-3 text-[var(--ym-muted)]">{c.productTypeName}</td>
                  <td className="px-3 py-3 tabular-nums">{c.productCount}</td>
                  <td className="px-3 py-3">{c.featured ? "Yes" : "No"}</td>
                  <td className="px-3 py-3 tabular-nums">{c.sortOrder}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-1.5 font-semibold hover:bg-[var(--ym-wash)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(c)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
