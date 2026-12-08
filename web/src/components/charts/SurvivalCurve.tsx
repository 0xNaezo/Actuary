"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { area, curveStepAfter, line } from "d3-shape";
import type { Curve } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { AxisBottom, AxisLeft, COLORS } from "./Axis";

export interface CurveSeries {
  label: string;
  color: string;
  curve: Curve;
  band?: boolean;
  n?: number;
}

function stepValue(t: number[], s: number[], x: number): number {
  let v = 1;
  for (let i = 0; i < t.length; i++) {
    if (t[i] <= x) v = s[i];
    else break;
  }
  return v;
}

export function SurvivalCurve({
  series,
  weibull,
  xMax,
  height = 340,
  showMedian = true,
  marks,
}: {
  series: CurveSeries[];
  /** labelled points drawn on the chart, e.g. the median and the 5-year mark */
  marks?: { t: number; s: number; label: string }[];
  weibull?: { t: number[]; s: number[] } | null;
  xMax?: number;
  height?: number;
  showMedian?: boolean;
}) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 18, r: 18, b: 38, l: 44 };
  const iw = Math.max(200, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const maxT = xMax ?? Math.max(1, ...series.map((s) => s.curve.t[s.curve.t.length - 1] ?? 1));
  const x = useMemo(() => scaleLinear().domain([0, maxT]).range([0, iw]), [maxT, iw]);
  const y = useMemo(() => scaleLinear().domain([0, 1]).range([ih, 0]), [ih]);

  const extend = (c: Curve) => {
    // keep the curve inside the x-axis: drop points past maxT and hold the last step up to the edge
    const keep = c.t.map((_, i) => i).filter((i) => c.t[i] <= maxT);
    const t = keep.map((i) => c.t[i]);
    const s = keep.map((i) => c.s[i]);
    const lo = keep.map((i) => c.lo[i]);
    const hi = keep.map((i) => c.hi[i]);
    if (t.length && c.t[c.t.length - 1] > maxT && t[t.length - 1] < maxT) {
      t.push(maxT);
      s.push(s[s.length - 1]);
      lo.push(lo[lo.length - 1]);
      hi.push(hi[hi.length - 1]);
    }
    return { t, s, lo, hi };
  };

  const linePath = line<[number, number]>()
    .x((d) => x(d[0]))
    .y((d) => y(d[1]))
    .curve(curveStepAfter);
  const bandPath = area<[number, number, number]>()
    .x((d) => x(d[0]))
    .y0((d) => y(d[1]))
    .y1((d) => y(d[2]))
    .curve(curveStepAfter);

  const hoverT = hover !== null ? x.invert(hover) : null;

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label="Kaplan–Meier survival curves">
        <g transform={`translate(${m.l},${m.t})`}>
          <AxisLeft scale={y} x={0} ticks={[0, 0.25, 0.5, 0.75, 1]} format={(v) => `${Math.round(v * 100)}%`} gridWidth={iw} label="SHARE STILL ALIVE" />
          <AxisBottom scale={x} y={ih} format={(v) => `${v}y`} label="YEARS SINCE LISTING ON CMC" width={iw} />
          {showMedian && <line x1={0} x2={iw} y1={y(0.5)} y2={y(0.5)} stroke={COLORS.ink} strokeDasharray="2 3" strokeWidth={0.8} opacity={0.5} />}
          {series.map((s, si) => {
            const c = extend(s.curve);
            const pts = c.t.map((t, i) => [t, c.s[i]] as [number, number]);
            const bpts = c.t.map((t, i) => [t, c.lo[i], c.hi[i]] as [number, number, number]);
            return (
              <g key={si}>
                {s.band && <path d={bandPath(bpts) ?? ""} fill={s.color} opacity={0.14} />}
                <path d={linePath(pts) ?? ""} fill="none" stroke={s.color} strokeWidth={si === 0 ? 2.2 : 1.7} />
              </g>
            );
          })}
          {weibull && weibull.t.length > 0 && (
            <path
              d={
                line<[number, number]>()
                  .x((d) => x(d[0]))
                  .y((d) => y(d[1]))(weibull.t.map((t, i) => [t, weibull.s[i]] as [number, number]).filter((d) => d[0] <= maxT)) ?? ""
              }
              fill="none"
              stroke={COLORS.ink}
              strokeWidth={1.4}
              strokeDasharray="5 4"
            />
          )}
          {marks
            ?.filter((mk) => mk.t <= maxT)
            .map((mk) => (
              <g key={mk.label} transform={`translate(${x(mk.t)},${y(mk.s)})`} pointerEvents="none">
                <circle r={4.5} fill={COLORS.sheet} stroke={COLORS.ink} strokeWidth={1.8} />
                <text x={9} y={-9} className="num" style={{ fontSize: 13, fontWeight: 700, fill: COLORS.ink, paintOrder: "stroke", stroke: COLORS.sheet, strokeWidth: 4 }}>
                  {mk.label}
                </text>
              </g>
            ))}
          {hoverT !== null && hoverT >= 0 && hoverT <= maxT && (
            <g>
              <line x1={x(hoverT)} x2={x(hoverT)} y1={0} y2={ih} stroke={COLORS.ink} strokeWidth={0.7} />
              {series.map((s, si) => (
                <circle key={si} cx={x(hoverT)} cy={y(stepValue(s.curve.t, s.curve.s, hoverT))} r={3.5} fill={s.color} stroke={COLORS.sheet} />
              ))}
            </g>
          )}
          <rect
            width={iw}
            height={ih}
            fill="transparent"
            onMouseMove={(e) => {
              const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
              setHover(e.clientX - r.left);
            }}
            onMouseLeave={() => setHover(null)}
          />
        </g>
      </svg>
      {hoverT !== null && hoverT >= 0 && hoverT <= maxT && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-[160px] border border-ink bg-card px-2.5 py-1.5 text-[12px]"
          style={{ left: Math.min(width - 190, Math.max(0, m.l + (hover ?? 0) + 12)) }}
        >
          <div className="num text-ink-2">t = {hoverT.toFixed(2)} yrs</div>
          {series.map((s, si) => (
            <div key={si} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2" style={{ background: s.color }} />
                <span className="max-w-[140px] truncate">{s.label}</span>
              </span>
              <span className="num">{(stepValue(s.curve.t, s.curve.s, hoverT) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
