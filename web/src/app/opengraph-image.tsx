import { ImageResponse } from "next/og";
import { loadBundle } from "@/lib/data";
import { fmtInt } from "@/lib/format";

export const runtime = "nodejs";
export const alt = "Actuary: life tables for every coin CoinMarketCap has listed, dead ones included";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Ledger palette, mirrors the @theme tokens in globals.css.
const PAPER = "#E6EEDF";
const INK = "#16243A";
const INK2 = "#4A5A52";
const RED = "#B3271E";

function months(years: number): string {
  const m = Math.round(years * 12);
  return m < 24 ? `${m} months` : `${years.toFixed(1)} years`;
}

/** Site-wide share card: the headline finding, read from the committed summary bundle. */
export default function OpengraphImage() {
  const summary = loadBundle("summary");
  const v = summary ? summary.variants[summary.headline_key] : null;
  const headline = v?.median_years != null ? `Half of all cryptocurrencies are dead within ${months(v.median_years)}` : "How long does a cryptocurrency live?";
  const pct = (x: number | null | undefined) => (x == null ? "n/a" : `${Math.round(x * 100)}%`);
  const stats: [string, string][] = [
    ["alive after 1 year", pct(v?.s1)],
    ["after 3 years", pct(v?.s3)],
    ["after 5 years", pct(v?.s5)],
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: INK, padding: 14 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: PAPER, padding: "48px 56px", color: INK }}>
          <div style={{ display: "flex", fontSize: 20, letterSpacing: 4, color: INK2, borderBottom: `2px solid ${INK}`, paddingBottom: 12 }}>
            ACTUARY · LIFE TABLES FOR CRYPTO · COINMARKETCAP DATA
          </div>
          <div style={{ display: "flex", fontSize: 66, fontWeight: 700, lineHeight: 1.05, marginTop: 34 }}>{headline}</div>
          <div style={{ display: "flex", marginTop: 40, gap: 48 }}>
            {stats.map(([label, value]) => (
              <div key={label} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 64, fontWeight: 700, color: RED }}>{value}</div>
                <div style={{ display: "flex", fontSize: 24, color: INK2 }}>{label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 20, color: INK2 }}>
            <div style={{ display: "flex" }}>{v ? `${fmtInt(v.n)} coins, ${fmtInt(v.deaths)} of them dead` : "Every coin CoinMarketCap has listed"}</div>
            <div style={{ display: "flex" }}>#BuildwithCMC</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
