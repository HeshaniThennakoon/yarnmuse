"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

type ChartDTO = {
  id: string;
  name: string;
  diagramImageUrl: string;
  fitNote: string;
  modelNote: string;
  defaultUnit: string;
  columns: string[];
  showGuides: boolean;
  rows: Array<{ sizeLabel: string; valuesCm: number[] }>;
};

export function SizeChartsClient({ charts }: { charts: ChartDTO[] }) {
  const router = useRouter();
  const [name, setName] = useState(charts[0]?.name ?? "Shirts & Tops Size Chart");
  const [editId, setEditId] = useState<string | undefined>(charts[0]?.id);
  const [imgUrl, setImgUrl] = useState(charts[0]?.diagramImageUrl ?? "");
  const [fitNote, setFitNote] = useState(charts[0]?.fitNote ?? "Relaxed Tropical Fit");
  const [modelNote, setModelNote] = useState(charts[0]?.modelNote ?? "Model is 5'10\" wearing M");
  const [colsText, setColsText] = useState((charts[0]?.columns ?? ["A: Chest", "B: Length", "C: Shoulder", "D: Sleeve"]).join(", "));
  const [rowsText, setRowsText] = useState(
    (charts[0]?.rows ?? [
      { sizeLabel: "S", valuesCm: [102, 70, 44, 62] },
      { sizeLabel: "M", valuesCm: [108, 72, 46, 63] },
      { sizeLabel: "L", valuesCm: [114, 74, 48, 65] }
    ])
      .map((r) => `${r.sizeLabel}: ${r.valuesCm.join(", ")}`)
      .join("\n")
  );
  const [msg, setMsg] = useState("");

  async function uploadDiagram(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "size-charts");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setImgUrl(data.url);
      setMsg("Size chart image uploaded — click Save Size Chart below!");
    } else {
      setMsg(data.error || "Upload failed");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const columns = colsText.split(",").map((c) => c.trim()).filter(Boolean);
    const rows = rowsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, vals] = line.split(":");
        return {
          sizeLabel: (label ?? "").trim(),
          valuesCm: (vals ?? "").split(",").map((v) => Number(v.trim()) || 0)
        };
      });

    const res = await fetch("/api/admin/size-charts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editId,
        name,
        diagramImageUrl: imgUrl,
        fitNote,
        modelNote,
        defaultUnit: "cm",
        columns,
        showGuides: true,
        rows
      })
    });
    const data = await res.json();
    setMsg(res.ok ? "Size chart saved & live on clothing pages!" : data.error || "Save failed");
    router.refresh();
  }

  function loadChart(c: ChartDTO) {
    setEditId(c.id);
    setName(c.name);
    setImgUrl(c.diagramImageUrl);
    setFitNote(c.fitNote);
    setModelNote(c.modelNote);
    setColsText(c.columns.join(", "));
    setRowsText(c.rows.map((r) => `${r.sizeLabel}: ${r.valuesCm.join(", ")}`).join("\n"));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl font-semibold">Size Charts &amp; Diagram Images</h1>
          <p className="text-xs text-[var(--ym-muted)]">
            Upload any size chart image to show directly beside clothing photos (auto-hidden on earrings &amp; pendants).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditId(undefined);
            setName("New Size Chart");
            setImgUrl("");
          }}
          className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-4 py-2 text-xs font-semibold"
        >
          + New Template
        </button>
      </div>

      {msg && <div className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-wash)] px-4 py-2 text-xs">{msg}</div>}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2">
          {charts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => loadChart(c)}
              className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${
                editId === c.id ? "border-[var(--ym-ink)] bg-[var(--ym-blush)]/50" : "border-[var(--ym-border)] bg-[var(--ym-surface)]"
              }`}
            >
              <div className="font-bold">{c.name}</div>
              <div className="text-[var(--ym-muted)]">{c.rows.length} sizes · {c.diagramImageUrl ? "Custom image attached" : "Built-in diagram"}</div>
            </button>
          ))}
        </div>

        <form onSubmit={save} className="lg:col-span-8 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-5 space-y-4 text-xs">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Size Chart Name" className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 text-sm font-semibold" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={fitNote} onChange={(e) => setFitNote(e.target.value)} placeholder="Fit Note (e.g. Relaxed Fit)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
            <input value={modelNote} onChange={(e) => setModelNote(e.target.value)} placeholder="Model Stats (e.g. Model is 5'10 wearing M)" className="rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </div>

          <div className="rounded-xl border border-dashed border-[var(--ym-taupe)] bg-[var(--ym-bg)] p-4 space-y-2">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <Upload className="h-4 w-4 text-[var(--ym-taupe)]" />
              <span>Upload Size Chart Image / Garment Diagram (PNG, JPG, WebP, SVG)</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadDiagram(e.target.files[0])} />
            </label>
            {imgUrl && (
              <div className="pt-2 flex items-start gap-3">
                <img src={imgUrl} alt="Size chart preview" className="max-h-40 rounded-lg border border-[var(--ym-border)] object-contain" />
                <button type="button" onClick={() => setImgUrl("")} className="underline text-[var(--ym-muted)]">Remove image</button>
              </div>
            )}
          </div>

          <label className="block space-y-1">
            <span className="font-semibold">Column Headers (comma separated)</span>
            <input value={colsText} onChange={(e) => setColsText(e.target.value)} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Measurements in cm (one size per line — auto-converts to inches!)</span>
            <textarea rows={5} value={rowsText} onChange={(e) => setRowsText(e.target.value)} className="w-full rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] px-3 py-2 font-mono" />
          </label>
          <button type="submit" style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }} className="rounded-full px-6 py-2.5 font-semibold">
            Save Size Chart
          </button>
        </form>
      </div>
    </div>
  );
}
