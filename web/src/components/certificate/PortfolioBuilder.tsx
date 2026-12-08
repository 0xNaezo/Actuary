"use client";

import { useEffect, useMemo, useState } from "react";
import type { CoxModel, LiveCoin, LiveCoins } from "@/lib/types";
import { portfolioQuote, scoreCoin, type Position } from "@/lib/scoring";
import { CoinSearch, useDirectory, type CoinHit } from "./CoinSearch";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { fmtOdds, fmtPct } from "@/lib/format";
import { COLORS } from "@/components/charts/Axis";

const PRESETS: { label: string; ids: [number, number][] }[] = [
  { label: "Large caps", ids: [[1027, 30], [5426, 20], [52, 20], [74, 15], [1975, 15]] },
  { label: "2021 altcoin bag", ids: [[5426, 20], [5805, 20], [6636, 15], [6783, 15], [6210, 15], [1966, 15]] },
  { label: "2024–25 new narratives", ids: [[24478, 20], [23095, 15], [28752, 15], [22861, 15], [29210, 15], [30171, 20]] },
];

type PosRow = Position & {
  active: boolean;
  source: LiveCoin["source"];
  /** older than the archive: no odds are quoted, so the position is left out of the quote */
  beyond: boolean;
  /** per horizon (1y, 3y, 5y): the figure extends the baseline past the observed ages */
  approx: [boolean, boolean, boolean];
};

interface Row {
  id: number;
  weight: number;
  hit?: CoinHit;
}

export function PortfolioBuilder({ cox }: { cox: CoxModel | null }) {
  const { byId } = useDirectory();
  const [rows, setRows] = useState<Row[]>(PRESETS[0].ids.map(([id, weight]) => ({ id, weight })));
  const [live, setLive] = useState<LiveCoins | null>(null);
  const [loading, setLoading] = useState(false);
  const idsKey = rows.map((r) => r.id).join(",");

  useEffect(() => {
    if (!idsKey) {
      setLive(null);
      return;
    }
    let alive = true;
    setLoading(true);
    fetch(`/api/cmc/coins?ids=${idsKey}`)
      .then((r) => r.json())
      .then((d: LiveCoins) => alive && setLive(d))
      .catch(() => alive && setLive(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [idsKey]);

  const positions = useMemo<PosRow[]>(() => {
    if (!cox || !live) return [];
    return rows
      .map((r): PosRow | null => {
        const c = live.coins.find((x) => x.id === r.id);
        if (!c) return null;
        const s = scoreCoin(cox, c);
        const beyond = c.is_active && s.beyondArchive;
        const [p1, p3, p5] = c.is_active ? s.quotes.map((q) => q.p) : [0, 0, 0];
        const approx = (c.is_active ? s.quotes.map((q) => q.extrapolated) : [false, false, false]) as [boolean, boolean, boolean];
        return { id: c.id, name: c.name, symbol: c.symbol, weight: r.weight, p1, p3, p5, active: c.is_active, source: c.source, beyond, approx };
      })
      .filter((x): x is PosRow => x !== null);
  }, [rows, live, cox]);
  const quoted = useMemo(() => positions.filter((p) => !p.beyond), [positions]);
  const excluded = positions.filter((p) => p.beyond);
  const quote = useMemo(() => portfolioQuote(quoted), [quoted]);

  if (!cox) return <Pending title="Cox model not in this dataset" unlockedBy={["GET /v2/cryptocurrency/info", "GET /v1/cryptocurrency/map"]} />;

  const add = (h: CoinHit) => {
    if (rows.length >= 10 || rows.some((r) => r.id === h.id)) return;
    setRows([...rows, { id: h.id, weight: 10, hit: h }]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="card p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="kicker">Presets</span>
          {PRESETS.map((p) => (
            <button key={p.label} className="btn" onClick={() => setRows(p.ids.map(([id, weight]) => ({ id, weight })))}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <CoinSearch onPick={add} placeholder={rows.length >= 10 ? "Maximum 10 positions" : "Add a coin to the portfolio…"} />
        </div>
        <table className="tbl mt-4">
          <thead>
            <tr>
              <th>Position</th>
              <th className="text-right">Weight</th>
              <th className="text-right">1y</th>
              <th className="text-right">3y</th>
              <th className="text-right">5y</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const p = positions.find((x) => x.id === r.id);
              const h = r.hit ?? byId.get(r.id);
              const name = p?.name ?? h?.name ?? `CMC #${r.id}`;
              const sym = p?.symbol ?? h?.symbol ?? "";
              return (
                <tr key={r.id}>
                  <td>
                    <span className="font-medium">{name}</span> <span className="num text-ink-2">{sym}</span>
                    {p && !p.active && <span className="ml-1 text-[12px] text-vermilion">† inactive</span>}
                    {p?.source === "cached_snapshot" && <span className="ml-1 text-[11px] text-ochre">snapshot</span>}
                    {p?.beyond && <span className="ml-1 text-[11px] text-ochre">beyond the archive</span>}
                  </td>
                  <td className="text-right">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={r.weight}
                      onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, weight: Math.max(0, Number(e.target.value) || 0) } : x)))}
                      className="num w-16 border border-rule bg-paper px-1 py-0.5 text-right"
                      aria-label={`Weight of ${name}`}
                    />
                  </td>
                  {([0, 1, 2] as const).map((k) => {
                    const v = p ? [p.p1, p.p3, p.p5][k] : null;
                    const cls = k === 2 && p && !p.beyond && p.p5 < 0.5 ? "text-vermilion" : "";
                    return (
                      <td key={k} className={`num text-right ${cls}`} title={p?.beyond ? "Older than the archive: no odds quoted" : p?.approx[k] ? `Estimate past ${Math.round(cox.baseline.t[cox.baseline.t.length - 1] ?? 0)} years of data` : undefined}>
                        {p ? (p.beyond ? "—" : `${p.approx[k] ? "≈" : ""}${fmtOdds(v)}`) : loading ? "…" : "—"}
                      </td>
                    );
                  })}
                  <td className="text-right">
                    <button className="text-[12px] text-ink-3 hover:text-vermilion" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Remove ${name}`}>
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {live?.missing && live.missing.length > 0 && <p className="mt-2 text-[12px] text-ochre">Not found (live or in the dataset): {live.missing.join(", ")}</p>}
      </div>
      <div className="space-y-4">
        <div className="border-2 border-ink bg-card p-5">
          <div className="kicker">Portfolio mortality quote</div>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <div className="text-[12px] text-ink-2">Expected surviving capital, 3y / 5y</div>
              <div className="figure text-[28px] leading-tight">
                <span className="text-green">{fmtPct(quote.expectedSurvivingWeight[3], 0)}</span> / <span>{fmtPct(quote.expectedSurvivingWeight[5], 0)}</span>
              </div>
            </div>
            <div>
              <div className="text-[12px] text-ink-2">Expected survivors, 3y / 5y</div>
              <div className="figure text-[28px] leading-tight">
                {quote.expectedSurvivors[3].toFixed(1)} / {quote.expectedSurvivors[5].toFixed(1)} <span className="text-base text-ink-2">of {quoted.length}</span>
              </div>
            </div>
            <div>
              <div className="text-[12px] text-ink-2">P(lose ≥ 1 position), 5y</div>
              <div className="figure text-[28px] leading-tight text-vermilion">{fmtPct(quote.pLoseAtLeastOne[5], 0)}</div>
            </div>
            <div>
              <div className="text-[12px] text-ink-2">Actuarial net mortality rate</div>
              <div className="figure text-[28px] leading-tight">{fmtPct(quote.netMortalityRate, 1)}</div>
              <div className="text-[12px] text-ink-3">weighted 1-year death probability</div>
            </div>
          </div>
          {quote.weakest && (
            <p className="mt-4 border-t border-rule pt-3 text-[13px]">
              Weakest holding: <strong>{quote.weakest.name}</strong>, with a {quoted.find((p) => p.id === quote.weakest?.id)?.approx[2] ? "≈" : ""}
              {fmtOdds(quote.weakest.p5)} chance to survive five years.
            </p>
          )}
          {excluded.length > 0 && (
            <p className="mt-2 text-[12.5px] leading-snug text-ochre">
              Left out of the quote: {excluded.map((p) => p.name).join(", ")}. {excluded.length > 1 ? "They are" : "It is"} older than any coin the archive has
              followed, so no odds are quoted.
            </p>
          )}
          {quoted.some((p) => p.approx[1] || p.approx[2]) && (
            <p className="mt-2 text-[12px] leading-snug text-ink-3">
              ≈ marks odds that reach past the {Math.round(cox.baseline.t[cox.baseline.t.length - 1] ?? 0)} years the archive covers. They continue the model&apos;s own late-life death rate.
            </p>
          )}
          <p className="mt-2 text-[12px] leading-snug text-ink-3">
            P(lose ≥ 1) assumes independent deaths. In a crypto winter deaths are correlated, so the true tail risk is higher than shown.
          </p>
        </div>
        <div className="card p-4">
          <div className="kicker mb-2">Risk by position (5-year survival)</div>
          <ul className="space-y-1.5">
            {quoted.map((p) => (
              <li key={p.id} className="grid grid-cols-[90px_1fr_44px] items-center gap-2 text-[12.5px]">
                <span className="num truncate">{p.symbol || p.name}</span>
                <span className="h-2.5 bg-vermilion-soft">
                  <span className="block h-2.5" style={{ width: `${p.p5 * 100}%`, background: p.p5 >= 0.5 ? COLORS.green : COLORS.ochre }} />
                </span>
                <span className="num text-right">
                  {p.approx[2] ? "≈" : ""}
                  {fmtOdds(p.p5)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <ProvenancePill
              refs={[
                { endpoint: "GET /v3/cryptocurrency/quotes/latest", fields: "data[].{cmc_rank,num_market_pairs,quote[USD]}", mode: "live-keyless", params: { id: idsKey } },
                { endpoint: "GET /v2/cryptocurrency/info", fields: "data[id].{category,platform,tags,date_launched}", mode: "live-keyless", params: { id: idsKey } },
              ]}
              title="Portfolio inputs"
              raw={live ?? undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
