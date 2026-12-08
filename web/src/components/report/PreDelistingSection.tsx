"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PreDelisting } from "@/lib/types";
import { PreDelistingChart } from "@/components/charts/PreDelistingChart";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { COLORS } from "@/components/charts/Axis";
import { fmtInt, fmtUsd, fmtYears, oneIn } from "@/lib/format";

type SortKey = "rank" | "pairs" | "volume_24h" | "market_cap" | "age_years";

/** Finding 5: coins CMC still lists as active that barely trade. */
export function ZombieSection({ pre }: { pre: PreDelisting | null }) {
  const [sort, setSort] = useState<SortKey>("rank");
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(() => {
    if (!pre) return [];
    const desc = sort === "market_cap" || sort === "age_years";
    return [...pre.watchlist].sort((a, b) => {
      const av = a[sort] ?? Infinity;
      const bv = b[sort] ?? Infinity;
      return desc ? (bv as number) - (av as number) : (av as number) - (bv as number);
    });
  }, [pre, sort]);
  if (!pre || !pre.watchlist.length) return null;
  const c = pre.watchlist_counts;
  const es = pre.event_study;
  const th = (k: SortKey, label: string) => (
    <th className="cursor-pointer select-none text-right" onClick={() => setSort(k)} aria-sort={sort === k ? (k === "market_cap" || k === "age_years" ? "descending" : "ascending") : "none"}>
      {label}
      {sort === k ? " ▾" : ""}
    </th>
  );
  return (
    <Section
      id="zombies"
      number="5"
      title={`${oneIn(c.zombie_profile / c.active_total)} coins listed as active hardly trades at all`}
      dek={
        <>
          Of the <span className="num">{fmtInt(c.active_total)}</span> coins CoinMarketCap lists as active, <span className="num">{fmtInt(c.pairs_le1)}</span> trade on a single market pair or none, and{" "}
          <span className="num">{fmtInt(c.zombie_profile)}</span> of those also do less than $1,000 of volume a day. The table shows the highest ranked of them in today&apos;s keyless listings.
        </>
      }
      aside={
        <ProvenancePill
          refs={[{ endpoint: "GET /v3/cryptocurrency/listings/latest", fields: "data[].{num_market_pairs,cmc_rank,quote[USD].{volume_24h,market_cap}}", mode: "keyless", params: { limit: 5000 } }]}
          title="Zombie watchlist"
        />
      }
    >
      {es && (
        <Panel
          className="mb-5"
          title={<div className="kicker">Market pairs in the year before death</div>}
          footer={
            <div className="flex flex-wrap gap-3">
              <LegendSwatch color={COLORS.red} label={`dying coins, median (n=${es.n_dead.toLocaleString()})`} />
              <LegendSwatch color={COLORS.green} label={`survivors of the same rank (n=${es.n_control.toLocaleString()})`} dashed />
            </div>
          }
        >
          <PreDelistingChart es={es} />
        </Panel>
      )}
      <div className="overflow-x-auto">
        <table className="tbl min-w-[640px]">
          <thead>
            <tr>
              <th>Coin</th>
              {th("rank", "CMC rank")}
              {th("market_cap", "Market cap")}
              {th("pairs", "Pairs")}
              {th("volume_24h", "Volume 24h")}
              {th("age_years", "Age")}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, showAll ? 100 : 8).map((w) => (
              <tr key={w.id}>
                <td>
                  <span className="font-medium">{w.name}</span> <span className="num text-ink-2">{w.symbol}</span>
                </td>
                <td className="num text-right">{w.rank ? `#${w.rank}` : "—"}</td>
                <td className="num text-right">{fmtUsd(w.market_cap)}</td>
                <td className="num text-right">{fmtInt(w.pairs)}</td>
                <td className="num text-right text-vermilion">{fmtUsd(w.volume_24h)}</td>
                <td className="num text-right">{fmtYears(w.age_years)}</td>
                <td className="text-right">
                  <Link className="text-[13px] text-slate underline" href={`/certificate/${w.id}`}>
                    odds
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 8 && (
        <button className="btn mt-3" onClick={() => setShowAll((s) => !s)}>
          {showAll ? "Show fewer" : `Show ${Math.min(100, rows.length)} coins`}
        </button>
      )}
    </Section>
  );
}
