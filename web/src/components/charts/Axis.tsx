"use client";

interface TickScale {
  (v: number): number;
  ticks?: (n?: number) => number[];
}

export function AxisBottom({ scale, y, ticks, format, label, width }: { scale: TickScale; y: number; ticks?: number[]; format?: (v: number) => string; label?: string; width?: number }) {
  const ts = ticks ?? scale.ticks?.(6) ?? [];
  return (
    <g className="chart-axis" transform={`translate(0,${y})`}>
      {ts.map((t) => (
        <g key={t} transform={`translate(${scale(t)},0)`}>
          <line y2={4} />
          <text y={15} textAnchor="middle">
            {format ? format(t) : t}
          </text>
        </g>
      ))}
      {label && width !== undefined && (
        <text x={width} y={30} textAnchor="end" style={{ fontSize: 10, letterSpacing: "0.08em" }}>
          {label}
        </text>
      )}
    </g>
  );
}

export function AxisLeft({ scale, x, ticks, format, label, gridWidth }: { scale: TickScale; x: number; ticks?: number[]; format?: (v: number) => string; label?: string; gridWidth?: number }) {
  const ts = ticks ?? scale.ticks?.(5) ?? [];
  return (
    <g className="chart-axis" transform={`translate(${x},0)`}>
      {ts.map((t) => (
        <g key={t} transform={`translate(0,${scale(t)})`}>
          {gridWidth ? <line x2={gridWidth} stroke="#ece7dc" style={{ stroke: "#ece7dc" }} /> : <line x2={-4} />}
          <text x={-7} dy="0.32em" textAnchor="end">
            {format ? format(t) : t}
          </text>
        </g>
      ))}
      {label && (
        <text x={-7} y={-10} textAnchor="start" style={{ fontSize: 10, letterSpacing: "0.08em" }}>
          {label}
        </text>
      )}
    </g>
  );
}

export const COLORS = {
  ink: "#161615",
  ink2: "#5C5952",
  ink3: "#8A857B",
  rule: "#E2DDD2",
  red: "#C43B2B",
  green: "#1B6B50",
  ochre: "#B87314",
  slate: "#27567A",
  paper: "#F7F4ED",
};

/** Categorical palette for grouped curves, editorial and colour-blind aware. */
export const SERIES = ["#1B6B50", "#C43B2B", "#27567A", "#B87314", "#6B4E9B", "#161615", "#4F8F7A", "#9C6B54"];
