import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { loadBundle } from "@/lib/data";
import { getLiveCoin } from "@/lib/live";
import { serverDeps } from "@/lib/liveServer";
import { findDeadTwins, queryVector, scoreCoin, type CoinScore, type Twin } from "@/lib/scoring";
import type { LiveCoin } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Ledger palette, mirrors the @theme tokens in globals.css.
// ponytail: next/og default face. To match the site, bundle Barlow Condensed and Courier Prime .ttf files and pass them in `fonts`.
const PAPER = "#E6EEDF";
const INK = "#16243A";
const INK2 = "#4A5A52";
const RULE = "#8FB09A";
const RED = "#B3271E";
const GREEN = "#1E5E3F";
const OCHRE = "#835307";
const BLUE = "#2A4B9B";

function pct(p: number): string {
  if (p >= 0.995) return "> 99%";
  if (p > 0 && p < 0.01) return "< 1%";
  return `${Math.round(p * 100)}%`;
}

function sparkPath(path: CoinScore["path"], w: number, h: number): string {
  if (!path.length) return "";
  const maxT = path[path.length - 1].t || 5;
  return path.map((p, i) => `${i ? "L" : "M"}${((p.t / maxT) * w).toFixed(1)},${((1 - p.p) * h).toFixed(1)}`).join(" ");
}

function shortHash(h: string | null | undefined): string {
  return h ? h.replace(/^sha256:/, "").slice(0, 12) : "pending";
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  const summary = loadBundle("summary");
  const cox = loadBundle("cox_model");
  const lindy = loadBundle("lindy_weibull");
  const knn = loadBundle("knn_dead_twins");

  let coin: LiveCoin | null = null;
  if (Number.isInteger(id) && id > 0) {
    try {
      coin = await getLiveCoin(id, serverDeps);
    } catch {
      coin = null;
    }
  }

  let score: CoinScore | null = null;
  let twins: Twin[] = [];
  try {
    if (coin && cox && coin.is_active) {
      score = scoreCoin(cox, coin, lindy);
      if (knn) twins = findDeadTwins(knn, queryVector(knn, coin, cox).z, score.age ?? 0, 3);
    }
  } catch {
    score = null;
  }

  const title = coin ? coin.name : Number.isInteger(id) && id > 0 ? `CMC asset #${id}` : "Unknown asset";
  const symbol = coin?.symbol ?? "";
  const ageTxt = score?.age !== null && score?.age !== undefined ? `${score.age.toFixed(1)} years old` : null;
  const rankTxt = coin?.cmc_rank ? `Rank #${coin.cmc_rank}` : null;
  const stamp = coin?.source === "live" ? "LIVE KEYLESS VERIFIED" : coin ? "FROZEN SNAPSHOT" : "NOT FOUND";
  const stampColor = coin?.source === "live" ? BLUE : OCHRE;
  const year = (summary?.freeze_date ?? new Date().toISOString()).slice(0, 4);
  const firstYear = summary?.universe.first_listing?.slice(0, 4) ?? "2013";
  const W = 380;
  const H = 150;
  const d = score ? sparkPath(score.path, W, H) : "";

  let body: ReactElement;
  if (!coin) {
    body = <div style={{ display: "flex", fontSize: 34, color: INK2, marginTop: 40 }}>This CoinMarketCap ID could not be found live or in the frozen dataset.</div>;
  } else if (!coin.is_active) {
    body = (
      <div style={{ display: "flex", flexDirection: "column", marginTop: 30 }}>
        <div style={{ display: "flex", fontSize: 64, color: RED, fontWeight: 700 }}>† Already inactive</div>
        <div style={{ display: "flex", fontSize: 28, color: INK2, marginTop: 12 }}>CoinMarketCap lists this asset as inactive. It is in the graveyard.</div>
      </div>
    );
  } else if (!score) {
    body = <div style={{ display: "flex", fontSize: 30, color: INK2, marginTop: 40 }}>Survival model pending: the Cox model bundle is not in this dataset yet.</div>;
  } else if (cox && score.age !== null && score.age >= cox.baseline.t[cox.baseline.t.length - 1]) {
    // older than anything the archive has followed: quote the relative risk, not invented odds
    body = (
      <div style={{ display: "flex", flexDirection: "column", marginTop: 30 }}>
        <div style={{ display: "flex", fontSize: 60, color: OCHRE, fontWeight: 700 }}>Beyond the archive</div>
        <div style={{ display: "flex", fontSize: 28, color: INK2, marginTop: 12 }}>{`Older than any coin CoinMarketCap has followed. Its traits carry ${Math.round(Math.abs(score.hr - 1) * 100)}% ${score.hr < 1 ? "less" : "more"} risk than an average listing.`}</div>
      </div>
    );
  } else {
    body = (
      <div style={{ display: "flex", flexDirection: "row", marginTop: 18, alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "row" }}>
          {score.quotes.map((q) => (
            <div key={q.horizon} style={{ display: "flex", flexDirection: "column", width: 200, borderLeft: `3px solid ${INK}`, paddingLeft: 16, marginRight: 14 }}>
              <div style={{ display: "flex", fontSize: 20, letterSpacing: 2, color: INK2, textTransform: "uppercase" }}>{`${q.horizon}-year survival`}</div>
              <div style={{ display: "flex", fontSize: 76, fontWeight: 700, color: q.p >= 0.5 ? GREEN : RED, lineHeight: 1.05 }}>{`${q.extrapolated ? "≈" : ""}${pct(q.p)}`}</div>
              {q.extrapolated ? <div style={{ display: "flex", fontSize: 15, color: OCHRE }}>estimate past the archive</div> : <div style={{ display: "flex", fontSize: 15, color: PAPER }}>.</div>}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 12 }}>
          <svg width={W} height={H + 4} viewBox={`0 -2 ${W} ${H + 4}`}>
            <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke={RULE} strokeWidth="1" />
            <line x1="0" y1={H} x2={W} y2={H} stroke={INK} strokeWidth="1.5" />
            <path d={d} fill="none" stroke={INK} strokeWidth="4" />
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, color: INK2 }}>
            <span>today</span>
            <span>conditional survival curve</span>
            <span>+5y</span>
          </div>
        </div>
      </div>
    );
  }

  const twinTxt = twins.length ? twins.map((t) => `${t.symbol || t.name} († ${t.deathDate.slice(0, 4)})`).join("  ·  ") : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PAPER, color: INK, padding: "40px 56px", fontFamily: "sans-serif", border: `14px solid ${INK}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, letterSpacing: 3, color: INK2, borderBottom: `2px solid ${INK}`, paddingBottom: 10 }}>
          <span>{`ACTUARY · CRYPTO LIFE TABLE CERTIFICATE · POWERED BY COINMARKETCAP DATA (${firstYear}–${year})`}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginTop: 22 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 18, color: INK2, letterSpacing: 2 }}>{`POLICY #CMC-${Number.isInteger(id) ? id : 0}-${year}`}</div>
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 4 }}>
              <span style={{ fontSize: 66, fontWeight: 700 }}>{title.length > 26 ? `${title.slice(0, 25)}…` : title}</span>
              <span style={{ fontSize: 34, color: INK2, marginLeft: 16 }}>{symbol}</span>
            </div>
            <div style={{ display: "flex", fontSize: 24, color: INK2 }}>{[rankTxt, ageTxt, coin?.category === "token" ? "token" : coin?.category === "coin" ? "native coin" : null].filter(Boolean).join("  ·  ")}</div>
          </div>
          <div style={{ display: "flex", border: `4px solid ${stampColor}`, color: stampColor, padding: "10px 16px", fontSize: 20, fontWeight: 700, letterSpacing: 2, transform: "rotate(-4deg)" }}>{stamp}</div>
        </div>
        {body}
        <div style={{ display: "flex", flexGrow: 1 }} />
        {twinTxt ? (
          <div style={{ display: "flex", fontSize: 22, borderTop: `1px solid ${RULE}`, paddingTop: 10 }}>
            <span style={{ color: RED, fontWeight: 700, marginRight: 12 }}>Dead twins at the same age:</span>
            <span>{twinTxt}</span>
          </div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, color: INK2, marginTop: 10 }}>
          <span>{`dataset sha256:${shortHash(summary?.dataset_sha256)}${summary?.synthetic ? " · SYNTHETIC FIXTURE DATA" : ""}`}</span>
          <span>#BuildwithCMC</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": coin?.source === "live" ? "public, s-maxage=600, stale-while-revalidate=3600" : "public, s-maxage=60" },
    },
  );
}
