"use client";

import { scaleLinear } from "d3-scale";
import { area, line } from "d3-shape";
import { COLORS } from "./Axis";

export function SurvivalSparkline({ path, width = 260, height = 70, color = COLORS.green }: { path: { t: number; p: number; extrapolated?: boolean }[]; width?: number; height?: number; color?: string }) {
  if (!path.length) return null;
  const x = scaleLinear()
    .domain([0, path[path.length - 1].t || 1])
    .range([2, width - 2]);
  const y = scaleLinear().domain([0, 1]).range([height - 14, 4]);
  const firstExtra = path.findIndex((p) => p.extrapolated);
  const solid = firstExtra === -1 ? path : path.slice(0, Math.max(1, firstExtra + 1));
  const extra = firstExtra === -1 ? [] : path.slice(Math.max(0, firstExtra));
  const l = line<{ t: number; p: number }>()
    .x((d) => x(d.t))
    .y((d) => y(d.p));
  const a = area<{ t: number; p: number }>()
    .x((d) => x(d.t))
    .y0(y(0))
    .y1((d) => y(d.p));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="h-auto max-w-full" role="img" aria-label="Conditional survival curve">
      <path d={a(path) ?? ""} fill={color} opacity={0.08} />
      <path d={l(solid) ?? ""} fill="none" stroke={color} strokeWidth={2} />
      {extra.length > 1 && <path d={l(extra) ?? ""} fill="none" stroke={color} strokeWidth={2} strokeDasharray="3 3" />}
      {[1, 3, 5].map((t) => {
        const pt = path.reduce((b, p) => (Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b), path[0]);
        return (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(pt.p)} stroke={COLORS.rule} />
            <circle cx={x(pt.t)} cy={y(pt.p)} r={2.6} fill={color} />
            <text x={x(t)} y={height - 2} textAnchor="middle" className="num" style={{ fontSize: 9, fill: COLORS.ink2 }}>
              +{t}y
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function MiniBar({ value, color = COLORS.red, width = 80 }: { value: number; color?: string; width?: number }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="inline-block h-2 bg-paper-deep align-middle" style={{ width }}>
      <span className="block h-2" style={{ width: `${v * 100}%`, background: color }} />
    </span>
  );
}
