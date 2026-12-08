"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BumpChart as BC, ProvenanceRef, Summary, VariantSummary } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { BumpChart } from "@/components/charts/BumpChart";
import { CoinSearch } from "@/components/certificate/CoinSearch";
import { LegendSwatch } from "@/components/ui/Section";
import { pickVariant } from "@/lib/variants";
import { fmtInt, fmtLife, fmtPct } from "@/lib/format";
import { COLORS } from "@/components/charts/Axis";
import { AutopsyModal, type GraveRow } from "@/components/graveyard/AutopsyModal";
import { fetchBundle } from "@/lib/useBundle";

const TRY: [number, string][] = [
  [24478, "PEPE"],
  [5426, "SOL"],
  [74, "DOGE"],
  [1975, "LINK"],
];

const MAP_REF: ProvenanceRef[] = [{ endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active,status}", mode: "keyless" }];

function deadCount(s: Summary): number {
  return s.universe.dead_with_death_date ?? s.universe.inactive + s.universe.untracked;
}

/** l(x), d(x) and q(x) per 1,000 listings, chained from the yearly death rates. */
function lifeTable(q: Record<string, number | null>, ages: number[]) {
  const rows: { age: number; l: number; d: number; q: number }[] = [];
  let l = 1000;
  for (let a = 0; a <= Math.max(...ages); a++) {
    const qa = q[String(a)];
    if (qa == null) break;
    if (ages.includes(a)) rows.push({ age: a, l, d: l * qa, q: qa });
    l *= 1 - qa;
  }
  return rows;
}

/** Per-1,000 life table from the yearly death rates q(a), in the layout insurers print. */
export function LifeTable({ v, from, to, refs }: { v: VariantSummary; from: string; to: string; refs: ProvenanceRef[] }) {
  const rows = lifeTable(v.q_a, [0, 1, 2, 3, 4, 5, 10]);
  if (!rows.length) return null;
  return (
    <figure className="border-2 border-ink bg-card">
      <figcaption className="border-b-2 border-ink px-4 py-3">
        <div className="headline text-[20px] tracking-[0.03em]">Life table, cryptocurrencies</div>
        <div className="text-[13px] text-ink-2">
          Listed on CoinMarketCap {from}–{to}, per 1,000 new listings
        </div>
      </figcaption>
      <table className="tbl w-full">
        <thead>
          <tr>
            <th>Age</th>
            <th className="text-right">Still listed</th>
            <th className="text-right">Die that year</th>
            <th className="text-right">Death rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.age} className={i > 0 && r.age - rows[i - 1].age > 1 ? "border-t-2 border-dashed border-rule" : ""}>
              <td className="num">{r.age}</td>
              <td className="num text-right">{fmtInt(Math.round(r.l))}</td>
              <td className="num text-right">{fmtInt(Math.round(r.d))}</td>
              <td className="num text-right">{fmtPct(r.q, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule px-4 py-2 text-[13px] text-ink-2">
        <span>
          <span className="num">{fmtInt(v.n)}</span> coins{v.exclude_stables ? ", stablecoins left out" : ""}
        </span>
        <ProvenancePill refs={refs} title="Life table" />
      </div>
    </figure>
  );
}

/** The first screen: the headline in one sentence, what the site is, a coin search and the life table itself. */
export function Hero({ summary }: { summary: Summary }) {
  const router = useRouter();
  const { key } = useMethodology();
  const v = pickVariant(summary.variants, key, summary.headline_key).value;
  const refs = summary.provenance.length ? summary.provenance : MAP_REF;
  const dead = deadCount(summary);
  return (
    <section className="pb-12 pt-10 md:pt-14">
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <div>
          <h1 className="headline text-[44px] leading-[0.98] md:text-[68px]">
            {v?.median_years != null ? `Half of all cryptocurrencies are dead within ${fmtLife(v.median_years)}` : "How long does a cryptocurrency live?"}
          </h1>
          <p className="prose-ledger mt-5 max-w-2xl">
            Insurers estimate how long people live from mortality tables. Actuary builds the same tables for cryptocurrencies from CoinMarketCap&apos;s records: <span className="num">{fmtInt(summary.universe.total)}</span> coins listed since{" "}
            {summary.universe.first_listing.slice(0, 4)}, of which <span className="num">{fmtInt(dead)}</span> have died. CoinMarketCap keeps dead coins in its API with their listing date, last price and often a note on what happened to them.
          </p>
          <p className="prose-ledger mt-3 max-w-2xl">Price histories built from today&apos;s coin list leave those coins out, which makes the past look safer than it was.</p>
          <div className="mt-7 max-w-xl">
            <label className="mb-1 block text-[15px] font-semibold" htmlFor="hero-search">
              Look up the odds for a coin
            </label>
            <CoinSearch id="hero-search" onPick={(h) => router.push(`/certificate/${h.id}`)} placeholder="Name, ticker or CMC ID" />
            <div className="mt-2 text-[14px] text-ink-2">
              for example{" "}
              {TRY.map(([id, s], i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <Link href={`/certificate/${id}`} className="num text-slate underline">
                    {s}
                  </Link>
                </span>
              ))}
            </div>
          </div>
        </div>

        {v && <LifeTable v={v} from={summary.universe.first_listing.slice(0, 4)} to={summary.freeze_date.slice(0, 4)} refs={refs} />}
      </div>
    </section>
  );
}

const CONTENTS: [string, string][] = [
  ["#survival", "How long coins live"],
  ["#age", "Does age help"],
  ["#vintage", "Listing year"],
  ["#births", "Listings and deaths"],
  ["#zombies", "Coins that barely trade"],
  ["#model", "Predicting deaths"],
  ["#receipts", "Data sources"],
];

export function Contents() {
  return (
    <nav className="border-t-2 border-ink py-3" aria-label="Contents">
      <ol className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        {CONTENTS.map(([href, label], i) => (
          <li key={href}>
            <a href={href} className="hover:underline">
              <span className="num mr-1.5 text-ink-3">{i < 6 ? `${i + 1}.` : ""}</span>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Top-20 bump chart. Needs the snapshot tier, so it renders only when that bundle exists. */
export function BumpSection({ bump }: { bump: BC }) {
  const [autopsy, setAutopsy] = useState<GraveRow | null>(null);
  const openTomb = async (coin: BC["coins"][number]) => {
    const g = await fetchBundle("graveyard_index");
    const row = g?.rows.find((r) => r[0] === coin.id) as GraveRow | undefined;
    const fallback: GraveRow = [coin.id, coin.name, coin.symbol, coin.symbol.toLowerCase(), null, coin.death_date, null, (coin.cause as GraveRow[7]) ?? "silent_delisting", null, null, null, null, null, null, null, null];
    setAutopsy(row ?? fallback);
  };
  return (
    <section className="border-t-2 border-ink pb-14 pt-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="headline mt-1 text-[30px] md:text-[38px]">Every coin that ever made the Top-20</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <LegendSwatch color={COLORS.green} label="still alive" />
          <LegendSwatch color={COLORS.ink3} label="left the Top-20, alive" />
          <LegendSwatch color={COLORS.red} label="dead (†), click for its record" />
        </div>
      </div>
      <div className="card p-3 md:p-4">
        <BumpChart data={bump} onTombstone={openTomb} />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[12.5px] text-ink-2">Ranks from weekly snapshots; shaded bands mark euphoria (red) and crypto winter (blue).</span>
          <ProvenancePill
            refs={[
              { endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].{id,cmc_rank}", mode: "startup", params: { sort: "cmc_rank", limit: 1000 } },
              { endpoint: "GET /v1/global-metrics/quotes/historical", fields: "data.quotes[].quote.USD.total_market_cap", mode: "startup", params: { interval: "daily" } },
            ]}
            title="Top-20 bump chart"
          />
        </div>
      </div>
      {autopsy && <AutopsyModal row={autopsy} onClose={() => setAutopsy(null)} />}
    </section>
  );
}
