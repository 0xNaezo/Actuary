"use client";

import { useState } from "react";
import type { SurvivorshipBacktest } from "@/lib/types";
import { BacktestChart } from "@/components/charts/BacktestChart";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { COLORS } from "@/components/charts/Axis";
import { fmtPct } from "@/lib/format";

export function BacktestSection({ bt }: { bt: SurvivorshipBacktest | null }) {
  const [start, setStart] = useState<number>(bt?.starts[0] ?? 2014);
  const [w, setW] = useState<"equal" | "cap">(bt?.weightings[0] ?? "equal");
  const s = bt?.series[`${start}|${w}`] ?? null;
  return (
    <Section
      id="survivorship"
      number="5"
      kicker="Survivorship-bias premium"
      title="The return that never existed"
      dek={
        s ? (
          <>
            Buying today&apos;s Top-20 &ldquo;in {start}&rdquo; looks like a <span className="num">{fmtPct(s.cagr.lookahead)}</span> CAGR. Buying the Top-20 that actually existed on 1 January {start} — dead coins included — returns{" "}
            <span className="num">{fmtPct(s.cagr.honest_liquidation)}</span> (or <span className="num">{fmtPct(s.cagr.honest_zero)}</span> if the dead are written to zero). The illusion is worth{" "}
            <strong className="text-vermilion">{s.premium_pp.toFixed(1)} pp</strong> a year.
          </>
        ) : (
          "Point-in-time Top-20 portfolios versus today's Top-20 projected backwards."
        )
      }
      aside={
        <ProvenancePill
          refs={[
            { endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[0..19].{id,quote.USD.price,quote.USD.market_cap} on each 1 January", mode: "startup", params: { sort: "cmc_rank", limit: 100 } },
            { endpoint: "GET /v3/cryptocurrency/quotes/historical", fields: "data[id].quotes[].quote.USD.price (weekly)", mode: "startup" },
          ]}
          title="Survivorship backtest"
        />
      }
    >
      {!bt || !s ? (
        <Pending title="Survivorship backtest pending" unlockedBy={["GET /v1/cryptocurrency/listings/historical (1 January snapshots)", "GET /v3/cryptocurrency/quotes/historical"]}>
          The honest portfolio needs the Top-20 as it really was on each 1 January since 2014, including coins that later died.
        </Pending>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Panel
            title={
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="kicker">Start</span>
                  <div className="seg" role="group" aria-label="Start year">
                    {bt.starts.map((y) => (
                      <button key={y} aria-pressed={start === y} onClick={() => setStart(y)} disabled={!bt.series[`${y}|${w}`]}>
                        {y}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="seg" role="group" aria-label="Weighting">
                  {bt.weightings.map((x) => (
                    <button key={x} aria-pressed={w === x} onClick={() => setW(x)} disabled={!bt.series[`${start}|${x}`]}>
                      {x === "equal" ? "Equal-weight" : "Cap-weight"}
                    </button>
                  ))}
                </div>
              </>
            }
            footer={
              <div className="flex flex-wrap gap-3">
                <LegendSwatch color={COLORS.ochre} label="look-ahead (today's Top-20)" dashed />
                <LegendSwatch color={COLORS.green} label="honest, exit at last price" />
                <LegendSwatch color={COLORS.red} label="honest, dead = $0" />
                <span>$10,000 invested, rebalanced every 1 January.</span>
              </div>
            }
          >
            <BacktestChart s={s} />
          </Panel>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-px border border-ink bg-ink">
              {[
                ["Look-ahead", s.cagr.lookahead, "text-ochre"],
                ["Honest", s.cagr.honest_liquidation, "text-green"],
                ["Dead = $0", s.cagr.honest_zero, "text-vermilion"],
              ].map(([l, v, c]) => (
                <div key={l as string} className="bg-paper p-3">
                  <div className="kicker">{l as string}</div>
                  <div className={`headline text-2xl ${c as string}`}>{fmtPct(v as number)}</div>
                  <div className="num text-[10.5px] text-ink-3">CAGR</div>
                </div>
              ))}
            </div>
            <div className="card max-h-[300px] overflow-y-auto p-3">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th className="text-right">Honest</th>
                    <th className="text-right">Look-ahead</th>
                    <th>Died in year</th>
                  </tr>
                </thead>
                <tbody>
                  {bt.by_year.map((r) => (
                    <tr key={r.year}>
                      <td className="num">{r.year}</td>
                      <td className={`num text-right ${r.honest_liquidation < 0 ? "text-vermilion" : ""}`}>{fmtPct(r.honest_liquidation, 0)}</td>
                      <td className={`num text-right ${r.lookahead < 0 ? "text-vermilion" : ""}`}>{fmtPct(r.lookahead, 0)}</td>
                      <td className="num text-[11px] text-vermilion">{r.dead_in_year.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
