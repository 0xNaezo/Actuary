"use client";

import { useMemo, useState } from "react";
import { scaleLog, scaleUtc } from "d3-scale";
import { line } from "d3-shape";
import type { SurvivorshipBacktest } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { AxisBottom, AxisLeft, COLORS } from "./Axis";

type S = SurvivorshipBacktest["series"][string];

const fmtK = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v.toFixed(0)}`);

export function BacktestChart({ s, height = 340 }: { s: S; height?: number }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 18, r: 90, b: 38, l: 56 };
  const iw = Math.max(200, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const dates = useMemo(() => s.dates.map((d) => new Date(d)), [s.dates]);
  const all = [...s.honest_liquidation, ...s.honest_zero, ...s.lookahead].filter((v) => v > 0);
  const x = scaleUtc()
    .domain([dates[0], dates[dates.length - 1]])
    .range([0, iw]);
  const y = scaleLog()
    .domain([Math.max(1, Math.min(...all) * 0.8), Math.max(...all) * 1.2])
    .range([ih, 0]);
  const yt = [10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8].filter((v) => v >= y.domain()[0] && v <= y.domain()[1]);
  const mk = (arr: number[]) =>
    line<number>()
      .defined((i) => arr[i] > 0)
      .x((i) => x(dates[i]))
      .y((i) => y(Math.max(y.domain()[0], arr[i])))(arr.map((_, i) => i)) ?? "";
  const series = [
    { key: "lookahead", label: "Look-ahead Top-20", color: COLORS.ochre, arr: s.lookahead, dash: "6 4" },
    { key: "honest_liquidation", label: "Honest · exit at last price", color: COLORS.green, arr: s.honest_liquidation, dash: undefined },
    { key: "honest_zero", label: "Honest · dead = $0", color: COLORS.red, arr: s.honest_zero, dash: undefined },
  ];
  const xt = x.ticks(width < 520 ? 4 : 8);
  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label="Survivorship-bias backtest equity curves">
        <g transform={`translate(${m.l},${m.t})`}>
          <AxisLeft scale={y} x={0} ticks={yt} format={fmtK} gridWidth={iw} label="PORTFOLIO VALUE (LOG)" />
          <AxisBottom scale={(d: number) => x(new Date(d))} y={ih} ticks={xt.map((d) => d.getTime())} format={(t) => String(new Date(t).getUTCFullYear())} />
          {series.map((se) => (
            <g key={se.key}>
              <path d={mk(se.arr)} fill="none" stroke={se.color} strokeWidth={2} strokeDasharray={se.dash} />
              <text x={iw + 6} y={y(Math.max(y.domain()[0], se.arr[se.arr.length - 1]))} dy="0.32em" className="num" style={{ fontSize: 10.5, fill: se.color }}>
                {fmtK(se.arr[se.arr.length - 1])}
              </text>
            </g>
          ))}
          {hover !== null && <line x1={x(dates[hover])} x2={x(dates[hover])} y1={0} y2={ih} stroke={COLORS.ink} strokeWidth={0.7} />}
          <rect
            width={iw}
            height={ih}
            fill="transparent"
            onMouseMove={(e) => {
              const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
              const t = x.invert(e.clientX - r.left).getTime();
              let best = 0;
              for (let i = 0; i < dates.length; i++) if (Math.abs(dates[i].getTime() - t) < Math.abs(dates[best].getTime() - t)) best = i;
              setHover(best);
            }}
            onMouseLeave={() => setHover(null)}
          />
        </g>
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute left-16 top-3 border border-ink bg-card px-2.5 py-1.5 text-[12px] shadow">
          <div className="num text-ink-2">{s.dates[hover]}</div>
          {series.map((se) => (
            <div key={se.key} className="flex justify-between gap-4">
              <span style={{ color: se.color }}>{se.label}</span>
              <span className="num">{fmtK(se.arr[hover])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
