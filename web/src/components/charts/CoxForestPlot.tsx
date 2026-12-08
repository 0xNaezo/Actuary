"use client";

import { scaleLog } from "d3-scale";
import type { CoxCovariate } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { COLORS } from "./Axis";

export function CoxForestPlot({ covariates }: { covariates: CoxCovariate[] }) {
  const { ref, width } = useWidth();
  const rowH = 30;
  const statW = width < 620 ? 0 : 150;
  const labelW = Math.min(250, Math.max(140, (width - statW) * 0.46));
  const maxChars = Math.max(12, Math.floor((labelW - 16) / 6.4)); // ~6.4 px per character at 12px
  const m = { t: 24, b: 30 };
  const plotW = Math.max(140, width - labelW - statW - 12);
  const lo = Math.min(0.5, ...covariates.map((c) => c.hr_lo));
  const hi = Math.max(2, ...covariates.map((c) => c.hr_hi));
  const x = scaleLog()
    .domain([Math.max(0.05, lo * 0.9), Math.min(20, hi * 1.1)])
    .range([0, plotW]);
  const ticks = [0.25, 0.5, 1, 2, 4, 8].filter((t) => t >= x.domain()[0] && t <= x.domain()[1]);
  const height = m.t + m.b + rowH * covariates.length;
  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} role="img" aria-label="Cox proportional hazards forest plot">
        <g transform={`translate(${labelW},${m.t})`}>
          {ticks.map((t) => (
            <g key={t} transform={`translate(${x(t)},0)`}>
              <line y1={-6} y2={rowH * covariates.length} stroke={t === 1 ? COLORS.ink : COLORS.grid} strokeWidth={t === 1 ? 1.2 : 1} />
              <text y={rowH * covariates.length + 16} textAnchor="middle" className="num" style={{ fontSize: 10.5, fill: COLORS.ink2 }}>
                ×{t}
              </text>
            </g>
          ))}
          <text x={x(1) - 6} y={-10} textAnchor="end" className="num" style={{ fontSize: 10, fill: COLORS.green }}>
            ← LOWER RISK
          </text>
          <text x={x(1) + 6} y={-10} className="num" style={{ fontSize: 10, fill: COLORS.red }}>
            HIGHER RISK →
          </text>
          {covariates.map((c, i) => {
            const sig = c.p < 0.05;
            const color = !sig ? COLORS.ink3 : c.hr > 1 ? COLORS.red : COLORS.green;
            const cy = i * rowH + rowH / 2;
            return (
              <g key={c.name}>
                {i % 2 === 0 && <rect x={-labelW} y={i * rowH} width={width} height={rowH} fill={COLORS.paper} />}
                <text x={-10} y={cy} dy="0.32em" textAnchor="end" style={{ fontSize: 12, fill: COLORS.ink }}>
                  <title>{c.label}</title>
                  {c.label.length > maxChars ? c.label.slice(0, maxChars - 1) + "…" : c.label}
                </text>
                <line x1={x(Math.max(x.domain()[0], c.hr_lo))} x2={x(Math.min(x.domain()[1], c.hr_hi))} y1={cy} y2={cy} stroke={color} strokeWidth={2} />
                <rect x={x(c.hr) - 4.5} y={cy - 4.5} width={9} height={9} fill={sig ? color : COLORS.sheet} stroke={color} strokeWidth={1.5} />
                {statW > 0 && (
                  <text x={plotW + 12} y={cy} dy="0.32em" className="num" style={{ fontSize: 11, fill: COLORS.ink2 }}>
                    ×{c.hr.toFixed(2)} [{c.hr_lo.toFixed(2)}–{c.hr_hi.toFixed(2)}]{c.p < 0.001 ? " ***" : c.p < 0.01 ? " **" : c.p < 0.05 ? " *" : ""}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
