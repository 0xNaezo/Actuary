"use client";

import { useState } from "react";
import { interpolateRgbBasis } from "d3-interpolate";
import type { MigrationMatrix } from "@/lib/types";
import { fmtInt } from "@/lib/format";

export type MatrixMode = "p1" | "p3_emp" | "p3_markov" | "memory_gap";

const seq = interpolateRgbBasis(["#F2F6EC", "#D3DCEE", "#8098CC", "#2A4B9B", "#16243A"]);
const div = interpolateRgbBasis(["#B3271E", "#ECD3CA", "#F2F6EC", "#C9E0CB", "#1E5E3F"]);

export function TransitionMatrix({ mm, mode }: { mm: MigrationMatrix; mode: MatrixMode }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const mat = mm[mode];
  const isGap = mode === "memory_gap";
  const maxAbs = isGap ? Math.max(0.02, ...mat.flat().map((v) => Math.abs(v))) : 1;
  const color = (v: number) => (isGap ? div(0.5 + (0.5 * v) / maxAbs) : seq(Math.sqrt(Math.max(0, Math.min(1, v)))));
  const dark = (v: number) => (isGap ? Math.abs(v) / maxAbs > 0.6 : v > 0.45);
  const hv = hover ? mat[hover[0]][hover[1]] : null;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[12px]">
          <thead>
            <tr>
              <th className="kicker p-1 text-left">From ↓ / To →</th>
              {mm.states.map((s) => (
                <th key={s} className={`kicker p-1 text-center ${s === "Dead" ? "text-vermilion" : ""}`}>
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mm.states.map((from, i) => (
              <tr key={from}>
                <td className={`num whitespace-nowrap p-1 pr-2 text-[12.5px] ${from === "Dead" ? "text-vermilion" : ""}`}>{from}</td>
                {mat[i].map((v, j) => (
                  <td key={j} className="p-[1.5px]" onMouseEnter={() => setHover([i, j])} onMouseLeave={() => setHover(null)}>
                    <div
                      className={`num flex h-10 items-center justify-center text-[12px] ${i === j ? "outline outline-1 outline-ink/40" : ""}`}
                      style={{ background: color(v), color: dark(v) ? "#fff" : "#16243A" }}
                    >
                      {isGap ? `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}` : `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}`}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="num mt-2 min-h-[2.4em] text-[12.5px] text-ink-2">
        {hover && hv !== null ? (
          <>
            {mm.states[hover[0]]} → {mm.states[hover[1]]}: {isGap ? `${hv > 0 ? "+" : ""}${(hv * 100).toFixed(2)} pp (empirical − Markov)` : `${(hv * 100).toFixed(2)}%`}
            {mode === "p1" && (
              <>
                {" "}
                · Wilson 95% CI [{(mm.p1_lo[hover[0]][hover[1]] * 100).toFixed(2)}–{(mm.p1_hi[hover[0]][hover[1]] * 100).toFixed(2)}] · n = {fmtInt(mm.n1[hover[0]][hover[1]])}
              </>
            )}
          </>
        ) : (
          <>Cells are percentages of row; rows sum to 100. Hover a cell for counts and Wilson intervals.</>
        )}
      </div>
    </div>
  );
}
