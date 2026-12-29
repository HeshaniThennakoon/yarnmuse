"use client";

import { useState } from "react";
import { cmToInches } from "@/lib/utils";

type SizeChartProps = {
  chart: {
    name: string;
    diagramImageUrl: string;
    diagramType: string;
    fitNote: string;
    modelNote: string;
    defaultUnit: string;
    columns: string[];
    showGuides: boolean;
    rows: Array<{ sizeLabel: string; valuesCm: number[] }>;
  };
  selectedSize?: string;
  onSelectSize?: (size: string) => void;
};

export function SizeChartView({ chart, selectedSize, onSelectSize }: SizeChartProps) {
  const [unit, setUnit] = useState<"cm" | "in">(chart.defaultUnit === "in" ? "in" : "cm");

  function fmt(v: number) {
    return unit === "in" ? `${cmToInches(v)} in` : `${v} cm`;
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-semibold text-[var(--ym-ink)]">
            {chart.name}
          </h3>
          {(chart.fitNote || chart.modelNote) && (
            <p className="text-xs text-[var(--ym-muted)] mt-0.5">
              {[chart.fitNote, chart.modelNote].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="inline-flex overflow-hidden rounded-lg border border-[var(--ym-border)] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setUnit("cm")}
            className="px-3 py-1 transition"
            style={
              unit === "cm"
                ? { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }
                : { backgroundColor: "var(--ym-surface)", color: "var(--ym-muted)" }
            }
          >
            cm
          </button>
          <button
            type="button"
            onClick={() => setUnit("in")}
            className="px-3 py-1 transition"
            style={
              unit === "in"
                ? { backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }
                : { backgroundColor: "var(--ym-surface)", color: "var(--ym-muted)" }
            }
          >
            in
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12 items-start">
        {/* Uploaded Size Chart Image OR Built-in Clean Garment Measurement Diagram */}
        <div className="md:col-span-5 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-3 flex items-center justify-center">
          {chart.diagramImageUrl ? (
            <img
              src={chart.diagramImageUrl}
              alt={`${chart.name} measurement diagram`}
              className="max-h-64 w-full object-contain rounded-lg"
            />
          ) : (
            <svg viewBox="0 0 300 250" className="w-full max-w-[230px]">
              <path
                d="M88 38 L122 28 L150 52 L178 28 L212 38 L262 94 L224 126 L204 102 L204 232 L96 232 L96 102 L76 126 L38 94 Z"
                fill="var(--ym-blush)"
                stroke="var(--ym-taupe)"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {chart.showGuides && (
                <>
                  <line x1="94" y1="126" x2="206" y2="126" stroke="var(--ym-ink)" strokeWidth="2" strokeDasharray="4 3" />
                  <circle cx="150" cy="126" r="10" fill="var(--ym-ink)" />
                  <text x="150" y="130" fontSize="11" fontWeight="700" fill="var(--ym-bg)" textAnchor="middle">A</text>
                  <line x1="222" y1="36" x2="222" y2="232" stroke="var(--ym-ink)" strokeWidth="2" strokeDasharray="4 3" />
                  <circle cx="222" cy="144" r="10" fill="var(--ym-ink)" />
                  <text x="222" y="148" fontSize="11" fontWeight="700" fill="var(--ym-bg)" textAnchor="middle">B</text>
                  <line x1="88" y1="18" x2="212" y2="18" stroke="var(--ym-ink)" strokeWidth="2" strokeDasharray="4 3" />
                  <circle cx="150" cy="18" r="10" fill="var(--ym-ink)" />
                  <text x="150" y="22" fontSize="11" fontWeight="700" fill="var(--ym-bg)" textAnchor="middle">C</text>
                  <line x1="48" y1="44" x2="26" y2="96" stroke="var(--ym-ink)" strokeWidth="2" strokeDasharray="4 3" />
                  <circle cx="34" cy="70" r="10" fill="var(--ym-ink)" />
                  <text x="34" y="74" fontSize="11" fontWeight="700" fill="var(--ym-bg)" textAnchor="middle">D</text>
                </>
              )}
            </svg>
          )}
        </div>

        {/* Measurement Table */}
        <div className="md:col-span-7 overflow-x-auto rounded-xl border border-[var(--ym-border)]">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-[var(--ym-wash)] text-[var(--ym-ink)] border-b border-[var(--ym-border)]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Size</th>
                {chart.columns.map((c) => (
                  <th key={c} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ym-border)]">
              {chart.rows.map((r) => {
                const active = selectedSize === r.sizeLabel;
                return (
                  <tr
                    key={r.sizeLabel}
                    onClick={() => onSelectSize?.(r.sizeLabel)}
                    className={`cursor-pointer transition ${active ? "bg-[var(--ym-blush)]/70" : "hover:bg-[var(--ym-bg)]"}`}
                  >
                    <td className="px-3 py-2.5 font-bold text-[var(--ym-ink)]">{r.sizeLabel}</td>
                    {r.valuesCm.map((val, idx) => (
                      <td key={idx} className="px-3 py-2.5 text-[var(--ym-muted)]">
                        {fmt(val)}
                      </td>
                    ))}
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
