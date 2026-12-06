"use client";

import { useMemo, useState } from "react";
import { scaleLinear, scaleUtc } from "d3-scale";
import { curveMonotoneX, line } from "d3-shape";
import type { BumpChart as BC } from "@/lib/types";
import { useWidth } from "@/lib/useWidth";
import { COLORS } from "./Axis";

const REGIME_FILL: Record<string, string> = { Euphoria: "rgba(196,59,43,0.07)", Winter: "rgba(39,86,122,0.08)", Transition: "transparent" };

/** "River of tombstones": every coin that ever reached the Top-20, 2013–2026. */
export function BumpChart({ data, onTombstone, height = 460 }: { data: BC; onTombstone?: (coin: BC["coins"][number]) => void; height?: number }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 22, r: 70, b: 30, l: 34 };
  const iw = Math.max(300, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const dates = useMemo(() => data.dates.map((d) => new Date(d)), [data.dates]);
  const x = scaleUtc()
    .domain([dates[0], dates[dates.length - 1]])
    .range([0, iw]);
  const y = scaleLinear().domain([1, 20]).range([0, ih]);
  const years = x.ticks(width < 600 ? 5 : 12);

  const paths = useMemo(
    () =>
      data.coins.map((c) => {
        const l = line<number>()
          .defined((i) => c.ranks[i] !== null)
          .x((i) => x(dates[i]))
          .y((i) => y(c.ranks[i] as number))
          .curve(curveMonotoneX);
        const idxs = c.ranks.map((_, i) => i);
        let last = -1;
        for (let i = c.ranks.length - 1; i >= 0; i--)
          if (c.ranks[i] !== null) {
            last = i;
            break;
          }
        return { d: l(idxs) ?? "", last };
      }),
    [data.coins, dates, x, y],
  );

  const colorOf = (c: BC["coins"][number]) => (c.status === "dead" ? COLORS.red : c.status === "alive" ? COLORS.green : COLORS.ink3);

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label="Bump chart of the Top-20 since 2013">
        <g transform={`translate(${m.l},${m.t})`}>
          {data.regimes.map((r, i) => (
            <rect key={i} x={x(new Date(r.start))} width={Math.max(0, x(new Date(r.end)) - x(new Date(r.start)))} y={0} height={ih} fill={REGIME_FILL[r.regime]} />
          ))}
          {data.regimes
            .filter((r) => r.regime !== "Transition")
            .map((r, i) => (
              <text key={`l${i}`} x={x(new Date(r.start)) + 3} y={-8} className="num" style={{ fontSize: 9, fill: r.regime === "Euphoria" ? COLORS.red : COLORS.slate, letterSpacing: "0.08em" }}>
                {r.regime.toUpperCase()}
              </text>
            ))}
          {[1, 5, 10, 15, 20].map((r) => (
            <g key={r} className="chart-axis">
              <line x1={0} x2={iw} y1={y(r)} y2={y(r)} stroke="#ece7dc" style={{ stroke: "#ece7dc" }} />
              <text x={-8} y={y(r)} dy="0.32em" textAnchor="end">
                #{r}
              </text>
            </g>
          ))}
          {years.map((d) => (
            <g key={d.getTime()} className="chart-axis" transform={`translate(${x(d)},${ih})`}>
              <line y2={4} />
              <text y={16} textAnchor="middle">
                {d.getUTCFullYear()}
              </text>
            </g>
          ))}
          {data.coins.map((c, i) => (
            <path
              key={c.id}
              d={paths[i].d}
              fill="none"
              stroke={colorOf(c)}
              strokeWidth={hover === i ? 3 : 1.3}
              opacity={hover === null ? (c.status === "exited" ? 0.35 : 0.75) : hover === i ? 1 : 0.1}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: "pointer" }}
            />
          ))}
          {data.coins.map((c, i) => {
            const li = paths[i].last;
            if (li < 0 || c.status !== "dead") return null;
            const cx = x(dates[li]);
            const cy = y(c.ranks[li] as number);
            return (
              <g
                key={`t${c.id}`}
                transform={`translate(${cx},${cy})`}
                style={{ cursor: "pointer" }}
                onClick={() => onTombstone?.(c)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                opacity={hover === null || hover === i ? 1 : 0.25}
              >
                <text textAnchor="middle" dy="0.35em" style={{ fontSize: 13, fill: COLORS.red, fontWeight: 700 }}>
                  †
                </text>
              </g>
            );
          })}
          {data.coins.map((c, i) => {
            const li = paths[i].last;
            if (c.status !== "alive" || li < 0) return null;
            return (
              <text key={`a${c.id}`} x={iw + 5} y={y(c.ranks[li] as number)} dy="0.32em" className="num" style={{ fontSize: 10, fill: hover === i ? COLORS.ink : COLORS.green }}>
                {c.symbol}
              </text>
            );
          })}
        </g>
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute left-12 top-8 border border-ink bg-card px-2.5 py-1.5 text-[12px] shadow">
          <div className="font-medium">
            {data.coins[hover].name} <span className="num text-ink-2">{data.coins[hover].symbol}</span>
          </div>
          <div className="num text-ink-2">
            best rank #{Math.min(...(data.coins[hover].ranks.filter((r) => r !== null) as number[]))} ·{" "}
            {data.coins[hover].status === "dead" ? `† ${data.coins[hover].death_date?.slice(0, 7) ?? ""}` : data.coins[hover].status === "alive" ? "alive" : "left the Top-20"}
          </div>
          {data.coins[hover].status === "dead" && <div className="text-[11px] text-ink-3">click the † for the autopsy</div>}
        </div>
      )}
    </div>
  );
}
