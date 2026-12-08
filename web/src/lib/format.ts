import { format } from "d3-format";

const f1 = format(".1f");
const f2 = format(".2f");
const fComma = format(",");
const fSi = format(".3~s");

export const NA = "—";

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function fmtPct(v: number | null | undefined, digits = 1): string {
  if (!isNum(v)) return NA;
  return `${(v * 100).toFixed(digits)}%`;
}

/** A survival probability as a whole percent that never claims certainty: >99% and <1% at the ends. */
export function fmtOdds(v: number | null | undefined): string {
  if (!isNum(v)) return NA;
  if (v >= 0.995) return ">99%";
  if (v < 0.005) return "<1%";
  return `${Math.round(v * 100)}%`;
}

export function fmtYears(v: number | null | undefined, digits = 1): string {
  if (!isNum(v)) return NA;
  return `${v.toFixed(digits)} yrs`;
}

export function fmtNum(v: number | null | undefined, digits?: number): string {
  if (!isNum(v)) return NA;
  if (digits === undefined) return Number.isInteger(v) ? fComma(v) : f2(v);
  return v.toFixed(digits);
}

export function fmtInt(v: number | null | undefined): string {
  if (!isNum(v)) return NA;
  return fComma(Math.round(v));
}

export function fmtUsd(v: number | null | undefined): string {
  if (!isNum(v)) return NA;
  if (Math.abs(v) >= 1000) return `$${fSi(v).replace("G", "B")}`;
  if (Math.abs(v) >= 1) return `$${f2(v)}`;
  if (v === 0) return "$0";
  return `$${v.toPrecision(3)}`;
}

export function fmtP(p: number | null | undefined): string {
  if (!isNum(p)) return NA;
  if (p < 0.001) return "p < 0.001";
  return `p = ${p.toFixed(3)}`;
}

export function fmtDate(v: string | null | undefined): string {
  if (!v) return NA;
  return v.slice(0, 10);
}

export function fmtMonth(v: string | null | undefined): string {
  if (!v) return NA;
  return v.slice(0, 7);
}

export function fmtHr(v: number | null | undefined): string {
  if (!isNum(v)) return NA;
  return `×${f2(v)}`;
}

export function fmt1(v: number | null | undefined): string {
  return isNum(v) ? f1(v) : NA;
}

export function fmt2(v: number | null | undefined): string {
  return isNum(v) ? f2(v) : NA;
}

export function shortHash(h: string | null | undefined, n = 10): string {
  if (!h) return NA;
  return h.slice(0, n);
}

export function yearsBetween(a: Date, b: Date): number {
  return (b.getTime() - a.getTime()) / (365.25 * 24 * 3600 * 1000);
}

/** Human duration from years: "4.2 yrs" or "7 mo" */
export function fmtDuration(years: number | null | undefined): string {
  if (!isNum(years)) return NA;
  if (years < 1) return `${Math.max(1, Math.round(years * 12))} mo`;
  return `${years.toFixed(1)} yrs`;
}

/** CMC notice text without markdown links or HTML tags, for plain display. */
export function cleanNotice(s: string | null | undefined): string {
  if (!s) return "";
  // notices in the bundle are cut at a fixed length, so a link or tag can be left open at the end
  return s
    .replace(/\[([^\]]+)\]\([^)]*(\)|$)/g, "$1")
    .replace(/<[^>]*(>|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A share as "1 in N" (0.1447 -> "1 in 7"). */
export function oneIn(p: number | null | undefined): string {
  if (!isNum(p) || p <= 0) return NA;
  return `1 in ${Math.round(1 / p)}`;
}

/** Years as whole months when under three years ("1.407" -> "17 months"). */
export function fmtLife(years: number | null | undefined): string {
  if (!isNum(years)) return NA;
  return years < 3 ? `${Math.round(years * 12)} months` : `${years.toFixed(1)} years`;
}
