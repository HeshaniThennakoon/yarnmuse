"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type SectionRow = { id: string; title: string; type: string; enabled: boolean; sortOrder: number; config: Record<string, unknown> };
type PageRow = { id: string; slug: string; title: string; contentMarkdown: string; published: boolean };

export function CmsManagerClient({ sections, pages }: { sections: SectionRow[]; pages: PageRow[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [pageDrafts, setPageDrafts] = useState(pages);

  async function toggleSection(s: SectionRow) {
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "SECTION_UPDATE", id: s.id, enabled: !s.enabled, sortOrder: s.sortOrder, config: s.config })
    });
    setMsg(res.ok ? `Updated "${s.title}"!` : "Failed");
    router.refresh();
  }

  async function savePage(p: PageRow) {
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "PAGE_UPDATE", id: p.id, title: p.title, contentMarkdown: p.contentMarkdown, published: p.published })
    });
    setMsg(res.ok ? `Published /${p.slug}!` : "Failed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-semibold">CMS Sections &amp; Policy Pages</h1>
        <p className="text-xs text-[var(--ym-muted)]">Control homepage blocks, About, Delivery, Returns &amp; Privacy text without editing code.</p>
      </div>
      {msg && <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs">{msg}</div>}

      <section className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold">Homepage Sections</h2>
        {sections.map((s) => (
          <div key={s.id} className="flex items-center justify-between rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-4 py-2.5">
            <div>
              <div className="font-semibold">{s.title}</div>
              <div className="text-[var(--ym-muted)] font-mono text-[10px]">{s.type}</div>
            </div>
            <button type="button" onClick={() => toggleSection(s)} className={`rounded-full border px-3 py-1 font-semibold ${s.enabled ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "border-[var(--ym-border)] text-[var(--ym-muted)]"}`}>
              {s.enabled ? "Visible" : "Hidden"}
            </button>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-bold">Editable Pages</h2>
        {pageDrafts.map((p, idx) => (
          <div key={p.id} className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[var(--ym-muted)]">/{p.slug}</span>
              <button type="button" onClick={() => savePage(p)} style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="rounded-full px-4 py-1.5 font-semibold">
                Save Page
              </button>
            </div>
            <input
              value={p.title}
              onChange={(e) => {
                const copy = [...pageDrafts];
                copy[idx] = { ...p, title: e.target.value };
                setPageDrafts(copy);
              }}
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 font-semibold"
            />
            <textarea
              rows={4}
              value={p.contentMarkdown}
              onChange={(e) => {
                const copy = [...pageDrafts];
                copy[idx] = { ...p, contentMarkdown: e.target.value };
                setPageDrafts(copy);
              }}
              className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2"
            />
          </div>
        ))}
      </section>
    </div>
  );
}
