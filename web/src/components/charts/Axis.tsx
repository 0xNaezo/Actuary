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
          {gridWidth ? <line x2={gridWidth} stroke={COLORS.grid} style={{ stroke: COLORS.grid }} /> : <line x2={-4} />}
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

/** Ledger palette for SVG marks; mirrors the @theme tokens in globals.css. */
export const COLORS = {
  ink: "#16243A",
  ink2: "#4A5A52",
  ink3: "#5E6E65",
  rule: "#8FB09A",
  grid: "#BFD3C2",
  red: "#B3271E",
  green: "#1E5E3F",
  ochre: "#835307",
  slate: "#2A4B9B",
  paper: "#E6EEDF",
  sheet: "#F2F6EC",
};

/** Categorical palette for grouped curves, editorial and colour-blind aware. */
export const SERIES = ["#1E5E3F", "#B3271E", "#2A4B9B", "#835307", "#6A3D8F", "#16243A", "#2F7F86", "#8A5A44"];
