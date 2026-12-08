"use client";

import { useState } from "react";
import { scaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import type { LindyWeibull } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { AxisBottom, AxisLeft, COLORS } from "./Axis";
import { fmtInt } from "@/lib/format";

type V = LindyWeibull["variants"][string];

/** Annual probability of death by age: life-table bars, smoothed hazard band, Weibull fit and the k = 1 reference. */
export function HazardPlot({ v, height = 340 }: { v: V; height?: number }) {
  const { ref, width } = useWidth();
  const [hoverAge, setHoverAge] = useState<number | null>(null);
  const m = { t: 18, r: 18, b: 38, l: 44 };
  const iw = Math.max(200, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const toP = (h: number) => 1 - Math.exp(-Math.max(0, h));
  const lt = v.life_table.filter((r) => r.age <= 10);
  const maxAge = Math.max(10, ...lt.map((r) => r.age + 1));
  const constH =
    v.memoryless_h ??
    (() => {
      const d = lt.reduce((a, r) => a + r.deaths, 0);
      const n = lt.reduce((a, r) => a + r.at_risk, 0);
      return n > 0 ? -Math.log(1 - d / n) : 0;
    })();
  const ymax = Math.min(1, Math.max(0.05, ...lt.map((r) => r.q_hi), ...v.hazard.hi.map(toP), toP(constH) * 1.3) * 1.08);
  const x = scaleLinear().domain([0, maxAge]).range([0, iw]);
  const y = scaleLinear().domain([0, ymax]).range([ih, 0]).nice();
  const bw = Math.max(4, x(1) - x(0) - 6);

  const band = area<number>()
    .x((i) => x(v.hazard.age[i]))
    .y0((i) => y(toP(v.hazard.lo[i])))
    .y1((i) => y(toP(v.hazard.hi[i])))
    .curve(curveMonotoneX);
  const idx = v.hazard.age.map((_, i) => i).filter((i) => v.hazard.age[i] <= maxAge);
  const hl = line<number>()
    .x((i) => x(v.hazard.age[i]))
    .y((i) => y(toP(v.hazard.h[i])))
    .curve(curveMonotoneX);
  const widx = v.weibull_hazard.age.map((_, i) => i).filter((i) => v.weibull_hazard.age[i] <= maxAge && v.weibull_hazard.age[i] > 0);
  const wl = line<number>()
    .x((i) => x(v.weibull_hazard.age[i]))
    .y((i) => y(Math.min(ymax, toP(v.weibull_hazard.h[i]))));
  const hovered = hoverAge !== null ? lt.find((r) => r.age === hoverAge) : null;

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label="Annual probability of death by age">
        <g transform={`translate(${m.l},${m.t})`}>
          <AxisLeft scale={y} x={0} format={(t) => `${Math.round(t * 100)}%`} gridWidth={iw} label="CHANCE OF DYING WITHIN THE YEAR" />
          <AxisBottom scale={x} y={ih} ticks={Array.from({ length: maxAge + 1 }, (_, i) => i).filter((i) => i % (iw < 420 ? 2 : 1) === 0)} format={(t) => `${t}`} label="AGE OF THE COIN (YEARS)" width={iw} />
          {lt.map((r) => (
            <g key={r.age} onMouseEnter={() => setHoverAge(r.age)} onMouseLeave={() => setHoverAge(null)}>
              <rect x={x(r.age) + 3} width={bw} y={y(r.q)} height={Math.max(0, ih - y(r.q))} fill={hoverAge === r.age ? COLORS.rule : COLORS.grid} />
              <line x1={x(r.age) + 3 + bw / 2} x2={x(r.age) + 3 + bw / 2} y1={y(r.q_lo)} y2={y(r.q_hi)} stroke={COLORS.ink2} strokeWidth={1} />
            </g>
          ))}
          <path d={band(idx) ?? ""} fill={COLORS.red} opacity={0.13} />
          <path d={hl(idx) ?? ""} fill="none" stroke={COLORS.red} strokeWidth={2.2} />
          <path d={wl(widx) ?? ""} fill="none" stroke={COLORS.ink} strokeWidth={1.4} strokeDasharray="5 4" />
          <line x1={0} x2={iw} y1={y(toP(constH))} y2={y(toP(constH))} stroke={COLORS.slate} strokeWidth={1.4} strokeDasharray="2 3" />
          <text x={iw - 4} y={y(toP(constH)) - 6} textAnchor="end" className="num" style={{ fontSize: 10.5, fill: COLORS.slate }}>
            if age did not matter: {(toP(constH) * 100).toFixed(0)}% a year
          </text>
        </g>
      </svg>
      {hovered && (
        <div className="pointer-events-none absolute right-3 top-3 border border-ink bg-card px-2.5 py-1.5 text-[12px]">
          <div className="num text-ink-2">
            Age {hovered.age}–{hovered.age + 1}
          </div>
          <div>
            q = <span className="num">{(hovered.q * 100).toFixed(1)}%</span> <span className="num text-ink-3">[{(hovered.q_lo * 100).toFixed(1)}–{(hovered.q_hi * 100).toFixed(1)}]</span>
          </div>
          <div className="num text-ink-2">
            {fmtInt(hovered.deaths)} deaths / {fmtInt(hovered.at_risk)} at risk
          </div>
        </div>
      )}
    </div>
  );
}
