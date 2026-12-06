"use client";

import { scaleBand, scaleLinear } from "d3-scale";
import { useState } from "react";
import { useWidth } from "@/lib/useWidth";
import { AxisLeft, COLORS } from "@/components/charts/Axis";
import { fmtInt } from "@/lib/format";

/** Births vs deaths per calendar year (graveyard_index.by_year). Click a year to filter. */
export function YearBars({ data, selected, onSelect, height = 220 }: { data: { year: number; deaths: number; births: number }[]; selected?: number | null; onSelect?: (y: number | null) => void; height?: number }) {
  const { ref, width } = useWidth(720);
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 18, r: 8, b: 26, l: 52 };
  const iw = Math.max(100, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const x = scaleBand<number>()
    .domain(data.map((d) => d.year))
    .range([0, iw])
    .padding(0.18);
  const max = Math.max(1, ...data.map((d) => Math.max(d.births, d.deaths)));
  const y = scaleLinear().domain([0, max]).nice().range([ih, 0]);
  const bw = x.bandwidth() / 2;
  const h = hover !== null ? data.find((d) => d.year === hover) : null;
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="img" aria-label="Listings born and died per year">
        <g transform={`translate(${m.l},${m.t})`}>
          <AxisLeft scale={y} x={0} format={(v) => fmtInt(v)} gridWidth={iw} />
          {data.map((d) => {
            const x0 = x(d.year) ?? 0;
            const dim = selected != null && selected !== d.year;
            return (
              <g
                key={d.year}
                opacity={dim ? 0.35 : 1}
                style={{ cursor: onSelect ? "pointer" : undefined }}
                onMouseEnter={() => setHover(d.year)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect?.(selected === d.year ? null : d.year)}
              >
                <rect x={x0} y={0} width={x.bandwidth()} height={ih} fill="transparent" />
                <rect x={x0} y={y(d.births)} width={bw} height={ih - y(d.births)} fill={COLORS.green} opacity={0.75} />
                <rect x={x0 + bw} y={y(d.deaths)} width={bw} height={ih - y(d.deaths)} fill={COLORS.red} />
                {(data.length <= 16 || d.year % 2 === 0) && (
                  <text x={x0 + x.bandwidth() / 2} y={ih + 15} textAnchor="middle" className="num" style={{ fontSize: 10, fill: COLORS.ink2 }}>
                    {d.year}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 right-2 border border-ink bg-card px-2 py-1 text-[12px] shadow">
          <span className="num font-semibold">{h.year}</span> · <span className="text-green">{fmtInt(h.births)} born</span> · <span className="text-vermilion">{fmtInt(h.deaths)} died</span>
        </div>
      )}
    </div>
  );
}
