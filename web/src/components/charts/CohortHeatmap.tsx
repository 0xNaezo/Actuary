"use client";

import { useState } from "react";
import { interpolateRgbBasis } from "d3-interpolate";
import type { CohortHeatmap as CH } from "@/lib/types";
import { fmtInt } from "@/lib/format";

type V = CH["variants"][string];

const ramp = interpolateRgbBasis(["#B3271E", "#DC9A8B", "#EFE9C9", "#8FBF9D", "#1E5E3F"]);
const REGIME_STYLE: Record<string, string> = {
  Euphoria: "bg-vermilion-soft text-vermilion",
  Transition: "bg-paper-deep text-ink-2",
  Winter: "bg-slate-soft text-slate",
};

export function CohortHeatmap({ v, onSelect, selected }: { v: V; onSelect?: (year: number | null) => void; selected?: number | null }) {
  const [hover, setHover] = useState<{ year: number; age: number; val: number | null } | null>(null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-[12px]">
        <thead>
          <tr>
            <th className="kicker px-2 py-1.5 text-left">Entry year</th>
            <th className="kicker px-1 py-1.5 text-right">n</th>
            {v.ages.map((a) => (
              <th key={a} className="kicker px-0.5 py-1.5 text-center">
                +{a}y
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {v.rows.map((r) => (
            <tr
              key={r.year}
              className={`cursor-pointer ${selected === r.year ? "outline outline-2 outline-ink" : ""}`}
              onClick={() => onSelect?.(selected === r.year ? null : r.year)}
            >
              <td className="whitespace-nowrap px-2 py-[3px]">
                <span className="num mr-2 font-medium">{r.year}</span>
                {r.regime && <span className={`num px-1 py-[1px] text-[11px] uppercase tracking-wider ${REGIME_STYLE[r.regime] ?? "bg-paper-deep"}`}>{r.regime}</span>}
              </td>
              <td className="num px-1 text-right text-ink-2">{fmtInt(r.n)}</td>
              {r.retention.map((val, i) => (
                <td
                  key={i}
                  className="p-[1.5px]"
                  onMouseEnter={() => setHover({ year: r.year, age: v.ages[i], val })}
                  onMouseLeave={() => setHover(null)}
                >
                  <div
                    className="num flex h-7 items-center justify-center text-[11.5px]"
                    style={{
                      background: val === null ? "repeating-linear-gradient(135deg,#DCE7D5 0 4px,#F2F6EC 4px 8px)" : ramp(Math.max(0, Math.min(1, val))),
                      color: val !== null && (val < 0.25 || val > 0.8) ? "#fff" : "#16243A",
                    }}
                  >
                    {val === null ? "" : `${Math.round(val * 100)}`}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-2">
        <div className="flex items-center gap-2">
          <span>Share alive (%)</span>
          <span className="inline-block h-2.5 w-40" style={{ background: "linear-gradient(90deg,#B3271E,#DC9A8B,#EFE9C9,#8FBF9D,#1E5E3F)" }} />
          <span className="num">0 → 100</span>
          <span className="ml-2 inline-block h-2.5 w-5" style={{ background: "repeating-linear-gradient(135deg,#DCE7D5 0 4px,#F2F6EC 4px 8px)" }} /> not yet observable
        </div>
        <div className="num min-h-[1.2em]">
          {hover && (hover.val === null ? `${hover.year} cohort at +${hover.age}y: not yet observable` : `${hover.year} cohort: ${(hover.val * 100).toFixed(1)}% alive after ${hover.age} yrs`)}
        </div>
      </div>
    </div>
  );
}
