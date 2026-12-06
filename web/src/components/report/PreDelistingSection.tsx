"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PreDelisting } from "@/lib/types";
import { PreDelistingChart } from "@/components/charts/PreDelistingChart";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { COLORS } from "@/components/charts/Axis";
import { fmtInt, fmtPct, fmtUsd, fmtYears } from "@/lib/format";

type SortKey = "score" | "rank" | "pairs" | "volume_24h" | "age_years";

export function PreDelistingSection({ pre }: { pre: PreDelisting | null }) {
  const [sort, setSort] = useState<SortKey>("score");
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(() => {
    if (!pre) return [];
    const r = [...pre.watchlist];
    r.sort((a, b) => {
      const av = a[sort] ?? (sort === "score" ? -Infinity : Infinity);
      const bv = b[sort] ?? (sort === "score" ? -Infinity : Infinity);
      return sort === "score" ? (bv as number) - (av as number) : (av as number) - (bv as number);
    });
    return r;
  }, [pre, sort]);
  if (!pre) {
    return (
      <Section id="zombies" number="4" kicker="Leading indicators of death" title="The signal before the delisting">
        <Pending title="Pre-delisting module pending" unlockedBy={["GET /v3/cryptocurrency/quotes/latest", "GET /v3/cryptocurrency/listings/latest"]} />
      </Section>
    );
  }
  const dp = pre.death_profile;
  const es = pre.event_study;
  const th = (k: SortKey, label: string, right = true) => (
    <th className={`cursor-pointer select-none ${right ? "text-right" : ""}`} onClick={() => setSort(k)} aria-sort={sort === k ? "descending" : "none"}>
      {label}
      {sort === k ? " ▾" : ""}
    </th>
  );
  return (
    <Section
      id="zombies"
      number="4"
      kicker="Leading indicators of death"
      title="The signal before the delisting"
      dek={
        <>
          On its last recorded quote the median dead coin traded on <strong className="num">{fmtInt(dp.pairs_median)}</strong> market pair{dp.pairs_median === 1 ? "" : "s"} with <strong className="num">{fmtUsd(dp.volume_median)}</strong> of 24h volume.{" "}
          <strong className="text-vermilion">{fmtInt(pre.watchlist_counts.zombie_profile)}</strong> of {fmtInt(pre.watchlist_counts.active_total)} coins still listed as active already look like that.
        </>
      }
      aside={
        <ProvenancePill
          refs={[
            { endpoint: "GET /v3/cryptocurrency/quotes/latest", fields: "data[].{num_market_pairs,quote[USD].volume_24h,last_updated} for inactive ids", mode: "keyless" },
            { endpoint: "GET /v3/cryptocurrency/listings/latest", fields: "data[].{num_market_pairs,cmc_rank,quote[USD].{volume_24h,market_cap}}", mode: "keyless", params: { limit: 5000 } },
            ...(es ? [{ endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].num_market_pairs aligned at T = last_historical_data", mode: "startup" as const }] : []),
          ]}
          title="Pre-delisting signal"
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel
          title={<div className="kicker">Event study · market pairs in the year before death</div>}
          footer={
            es ? (
              <div className="flex flex-wrap gap-3">
                <LegendSwatch color={COLORS.red} label={`dying coins, median (n=${es.n_dead.toLocaleString()})`} />
                <LegendSwatch color={COLORS.red} label="IQR" band />
                <LegendSwatch color={COLORS.green} label={`survivors of the same rank (n=${es.n_control.toLocaleString()})`} dashed />
              </div>
            ) : undefined
          }
        >
          {es ? (
            <PreDelistingChart es={es} />
          ) : (
            <Pending compact title="Event-study curve pending" unlockedBy={["GET /v1/cryptocurrency/listings/historical (weekly num_market_pairs)"]}>
              Aligning 52 weeks of history before each death needs the weekly snapshots. The death profile on the right is already computed from keyless last quotes.
            </Pending>
          )}
        </Panel>
        <div className="card p-4">
          <div className="kicker">Death profile — the last recorded quote of {fmtInt(dp.n)} dead coins</div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            <div>
              <dt className="text-[12px] text-ink-2">Median market pairs</dt>
              <dd className="headline text-3xl">{fmtInt(dp.pairs_median)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-2">Share with ≤ 1 pair</dt>
              <dd className="headline text-3xl text-vermilion">{fmtPct(dp.pairs_share_le1, 0)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-2">Median 24h volume</dt>
              <dd className="headline text-3xl">{fmtUsd(dp.volume_median)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-2">Share with volume &lt; $1K</dt>
              <dd className="headline text-3xl text-vermilion">{fmtPct(dp.volume_share_lt_1k, 0)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-2">Median market cap</dt>
              <dd className="headline text-2xl">{fmtUsd(dp.mcap_median)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-2">Median last rank</dt>
              <dd className="headline text-2xl">{dp.last_rank_median ? `#${fmtInt(dp.last_rank_median)}` : "—"}</dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-rule pt-3 text-[12.5px] text-ink-2">
            Active coins today: <span className="num">{fmtInt(pre.watchlist_counts.active_total)}</span> · with ≤ 1 pair: <span className="num">{fmtInt(pre.watchlist_counts.pairs_le1)}</span> · with volume &lt; $1K:{" "}
            <span className="num">{fmtInt(pre.watchlist_counts.volume_lt_1k)}</span>
          </div>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="kicker">Living watchlist · high pre-delisting similarity</div>
            <div className="text-[13px] text-ink-2">Active today, already shaped like the dead. Not a prediction of fraud — a liquidity profile.</div>
          </div>
          <span className="num text-[11px] text-ink-3">click a column to sort</span>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Coin</th>
                {th("score", "Similarity")}
                {th("rank", "Rank")}
                {th("pairs", "Pairs")}
                {th("volume_24h", "Vol 24h")}
                <th className="text-right">Mcap</th>
                {th("age_years", "Age")}
                <th className="text-right">From ATH</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, showAll ? 100 : 12).map((w) => (
                <tr key={w.id}>
                  <td>
                    <span className="font-medium">{w.name}</span> <span className="num text-ink-2">{w.symbol}</span>
                  </td>
                  <td className="num text-right">
                    <span className="mr-1.5 inline-block h-1.5 w-12 bg-paper-deep align-middle">
                      <span className="block h-1.5 bg-vermilion" style={{ width: `${Math.max(0, Math.min(1, w.score)) * 100}%` }} />
                    </span>
                    {w.score.toFixed(2)}
                  </td>
                  <td className="num text-right">{w.rank ? `#${w.rank}` : "—"}</td>
                  <td className="num text-right">{fmtInt(w.pairs)}</td>
                  <td className="num text-right">{fmtUsd(w.volume_24h)}</td>
                  <td className="num text-right">{fmtUsd(w.market_cap)}</td>
                  <td className="num text-right">{fmtYears(w.age_years)}</td>
                  <td className="num text-right">{w.drawdown !== null && w.drawdown !== undefined ? fmtPct(w.drawdown, 0) : "—"}</td>
                  <td className="text-right">
                    <Link className="text-[12px] text-slate underline" href={`/certificate/${w.id}`}>
                      certificate
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > 12 && (
          <button className="btn mt-2" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Show fewer" : `Show ${Math.min(100, rows.length)} coins`}
          </button>
        )}
      </div>
    </Section>
  );
}
