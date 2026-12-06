"use client";

import { useState } from "react";
import { scaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import type { PreDelisting } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { AxisBottom, AxisLeft, COLORS } from "./Axis";

type ES = NonNullable<PreDelisting["event_study"]>;

export function PreDelistingChart({ es, height = 320 }: { es: ES; height?: number }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 18, r: 20, b: 38, l: 44 };
  const iw = Math.max(200, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const ymax = Math.max(120, ...es.pairs_p75, ...es.control_pairs_median) * 1.05;
  const x = scaleLinear().domain([Math.min(...es.tau_weeks), 0]).range([0, iw]);
  const y = scaleLinear().domain([0, ymax]).range([ih, 0]).nice();
  const idx = es.tau_weeks.map((_, i) => i);
  const band = area<number>()
    .x((i) => x(es.tau_weeks[i]))
    .y0((i) => y(es.pairs_p25[i]))
    .y1((i) => y(es.pairs_p75[i]))
    .curve(curveMonotoneX);
  const ln = (arr: number[]) =>
    line<number>()
      .x((i) => x(es.tau_weeks[i]))
      .y((i) => y(arr[i]))
      .curve(curveMonotoneX)(idx) ?? "";
  const lead = es.lead_time_weeks_median;
  const hi = hover !== null ? es.tau_weeks.reduce((best, t, i) => (Math.abs(t - hover) < Math.abs(es.tau_weeks[best] - hover) ? i : best), 0) : null;
  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label="Event study: market pairs before delisting">
        <g transform={`translate(${m.l},${m.t})`}>
          <AxisLeft scale={y} x={0} gridWidth={iw} label="MARKET PAIRS (INDEX, T−52W = 100)" />
          <AxisBottom scale={x} y={ih} ticks={[-52, -39, -26, -13, 0]} format={(t) => (t === 0 ? "T = death" : `${t}w`)} label="WEEKS RELATIVE TO DELISTING" width={iw} />
          <line x1={0} x2={iw} y1={y(50)} y2={y(50)} stroke={COLORS.ochre} strokeDasharray="2 3" />
          <text x={4} y={y(50) - 5} className="num" style={{ fontSize: 10, fill: COLORS.ochre }}>
            50% of year-ago pairs
          </text>
          <path d={band(idx) ?? ""} fill={COLORS.red} opacity={0.13} />
          <path d={ln(es.control_pairs_median)} fill="none" stroke={COLORS.green} strokeWidth={1.8} strokeDasharray="5 3" />
          <path d={ln(es.pairs_median)} fill="none" stroke={COLORS.red} strokeWidth={2.4} />
          {lead !== null && lead !== undefined && (
            <g transform={`translate(${x(-lead)},0)`}>
              <line y1={0} y2={ih} stroke={COLORS.ink} strokeDasharray="1 3" />
              <text x={5} y={12} className="num" style={{ fontSize: 10.5, fill: COLORS.ink }}>
                median lead time: {lead} weeks
              </text>
            </g>
          )}
          {hi !== null && (
            <g>
              <line x1={x(es.tau_weeks[hi])} x2={x(es.tau_weeks[hi])} y1={0} y2={ih} stroke={COLORS.ink} strokeWidth={0.7} />
              <circle cx={x(es.tau_weeks[hi])} cy={y(es.pairs_median[hi])} r={3.5} fill={COLORS.red} />
              <circle cx={x(es.tau_weeks[hi])} cy={y(es.control_pairs_median[hi])} r={3.5} fill={COLORS.green} />
            </g>
          )}
          <rect
            width={iw}
            height={ih}
            fill="transparent"
            onMouseMove={(e) => {
              const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
              setHover(x.invert(e.clientX - r.left));
            }}
            onMouseLeave={() => setHover(null)}
          />
        </g>
      </svg>
      {hi !== null && (
        <div className="pointer-events-none absolute right-3 top-3 border border-ink bg-card px-2.5 py-1.5 text-[12px] shadow">
          <div className="num text-ink-2">τ = {es.tau_weeks[hi]} weeks</div>
          <div>
            Dying coins: <span className="num">{es.pairs_median[hi].toFixed(0)}</span> <span className="num text-ink-3">(IQR {es.pairs_p25[hi].toFixed(0)}–{es.pairs_p75[hi].toFixed(0)})</span>
          </div>
          <div>
            Survivors: <span className="num">{es.control_pairs_median[hi].toFixed(0)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
