"use client";

import { useState } from "react";
import type { BumpChart as BC, GraveyardIndex, ProvenanceRef, Summary } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { BumpChart } from "@/components/charts/BumpChart";
import { LegendSwatch } from "@/components/ui/Section";
import { Pending } from "@/components/ui/Pending";
import { describeKey, pickVariant } from "@/lib/variants";
import { fmtInt, fmtP, fmtPct } from "@/lib/format";
import { COLORS } from "@/components/charts/Axis";
import { AutopsyModal, type GraveRow } from "@/components/graveyard/AutopsyModal";
import { fetchBundle } from "@/lib/useBundle";

const VERDICT: Record<string, { label: string; tone: string; sentence: string }> = {
  lindy: { label: "Age lowers risk", tone: "text-green", sentence: "The older a coin gets, the less likely it is to die next year — crypto obeys the Lindy effect." },
  memoryless: { label: "Age does not protect", tone: "text-ochre", sentence: "Risk of death does not change with age: survival is memoryless, like radioactive decay." },
  aging: { label: "Coins wear out", tone: "text-vermilion", sentence: "Risk of death rises with age: coins age and become obsolete." },
};

export function HeroSection({ summary, bump }: { summary: Summary; bump: BC | null }) {
  const { key } = useMethodology();
  const { value: v, key: shownKey } = pickVariant(summary.variants, key, summary.headline_key);
  const [autopsy, setAutopsy] = useState<{ row: GraveRow; coin: BC["coins"][number] } | null>(null);
  if (!v) return <Pending title="No survival variants in this dataset" unlockedBy={["GET /v1/cryptocurrency/map"]} />;
  const verdict = VERDICT[v.weibull.verdict] ?? VERDICT.memoryless;
  const coreRefs: ProvenanceRef[] = summary.provenance.length
    ? summary.provenance
    : [{ endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active}", mode: "keyless" }];

  const openTomb = async (coin: BC["coins"][number]) => {
    const g = await fetchBundle("graveyard_index");
    const row = g?.rows.find((r) => r[0] === coin.id) as GraveRow | undefined;
    const fallback: GraveRow = [coin.id, coin.name, coin.symbol, coin.symbol.toLowerCase(), null, coin.death_date, null, (coin.cause as GraveRow[7]) ?? "silent_delisting", null, null, null, null, null, null, null, null];
    setAutopsy({ row: row ?? fallback, coin });
  };

  return (
    <section className="pb-12 pt-8">
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <div className="kicker">The actuarial report · CoinMarketCap archive 2013–{summary.freeze_date.slice(0, 4)}</div>
          <h1 className="headline mt-2 text-[44px] leading-[1.02] md:text-[64px]">
            How long does a cryptocurrency <em className="text-vermilion">live</em>?
          </h1>
          <p className="prose-ledger mt-4 max-w-2xl text-ink-2">
            We ran {fmtInt(summary.universe.total)} CoinMarketCap listings — {fmtInt(summary.universe.dead_with_death_date ?? summary.universe.inactive + summary.universe.untracked)} of them already dead — through the mathematics insurers use for human mortality: Kaplan–Meier life tables, a Weibull test of the Lindy effect and Cox
            proportional hazards. {verdict.sentence}
          </p>
          <div className="mt-2 text-[12px] text-ink-3">
            Showing <span className="num">{describeKey(shownKey)}</span>
            {shownKey !== key && <span className="ml-1 text-ochre">(closest available variant)</span>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px self-end border border-ink bg-ink">
          <div className="bg-paper p-4">
            <div className="kicker">Median life</div>
            <div className="headline mt-1 text-[54px] leading-none md:text-[64px]">
              {v.median_years !== null ? v.median_years.toFixed(1) : `>${v.rmst_tau}`}
              <span className="ml-1 text-2xl text-ink-2">yrs</span>
            </div>
            <div className="num mt-1 text-[11.5px] text-ink-2">
              95% CI {v.median_ci[0] !== null ? v.median_ci[0].toFixed(2) : "—"}–{v.median_ci[1] !== null ? v.median_ci[1].toFixed(2) : "not reached"}
            </div>
            {v.median_years === null && <div className="mt-1 text-[11.5px] text-ink-2">Median not reached; restricted mean over 10 yrs: {v.rmst10.toFixed(1)} yrs</div>}
            <div className="mt-2">
              <ProvenancePill refs={coreRefs} title="Median life (Kaplan–Meier)" />
            </div>
          </div>
          <div className="bg-paper p-4">
            <div className="kicker">Lindy test · Weibull shape</div>
            <div className={`headline mt-1 text-[54px] leading-none md:text-[64px] ${verdict.tone}`}>
              <span className="text-3xl italic">k</span>={v.weibull.k.toFixed(2)}
            </div>
            <div className="num mt-1 text-[11.5px] text-ink-2">
              95% CI {v.weibull.k_ci[0].toFixed(2)}–{v.weibull.k_ci[1].toFixed(2)} · LRT vs k=1 {fmtP(v.weibull.lrt_p)}
            </div>
            <div className={`mt-1 text-[13px] font-medium ${verdict.tone}`}>{verdict.label}</div>
            <div className="mt-2">
              <ProvenancePill refs={coreRefs} title="Weibull Lindy test" />
            </div>
          </div>
          <div className="bg-paper p-4">
            <div className="kicker">Survive 1 · 3 · 5 years</div>
            <div className="num mt-2 text-[22px]">
              <span className="text-green">{fmtPct(v.s1, 0)}</span> · <span>{fmtPct(v.s3, 0)}</span> · <span className="text-vermilion">{fmtPct(v.s5, 0)}</span>
            </div>
            <div className="mt-1 text-[12px] text-ink-2">from entry, Kaplan–Meier</div>
          </div>
          <div className="bg-paper p-4">
            <div className="kicker">Sample</div>
            <div className="num mt-2 text-[22px]">
              {fmtInt(v.n)} <span className="text-[13px] text-ink-2">coins</span>
            </div>
            <div className="mt-1 text-[12px] text-ink-2">
              <span className="text-vermilion">{fmtInt(v.deaths)} deaths</span> · {fmtInt(v.censored)} still alive (right-censored)
            </div>
          </div>
        </div>
      </div>

      {summary.findings.length > 0 && (
        <ol className="mt-10 grid gap-px border border-rule bg-rule md:grid-cols-3">
          {summary.findings.slice(0, 6).map((f, i) => (
            <li key={f.id} className="min-w-0 bg-card p-4 [overflow-wrap:anywhere]">
              <div className="kicker">
                <span className="text-vermilion">{String(i + 1).padStart(2, "0")}</span> · {f.title}
              </div>
              <div className="headline mt-1 text-[28px]">{f.value}</div>
              <p className="mt-1 text-[13px] text-ink-2">{f.detail}</p>
              <div className="mt-2">
                <ProvenancePill refs={f.provenance} title={f.title} />
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-12">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="kicker">The river of tombstones</div>
            <h2 className="headline text-[28px] md:text-[34px]">Every coin that ever made the Top-20</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <LegendSwatch color={COLORS.green} label="still alive" />
            <LegendSwatch color={COLORS.ink3} label="left the Top-20, alive" />
            <LegendSwatch color={COLORS.red} label="dead (†) — click for autopsy" />
          </div>
        </div>
        {bump ? (
          <div className="card p-3 md:p-4">
            <BumpChart data={bump} onTombstone={openTomb} />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11.5px] text-ink-2">Ranks from weekly snapshots, sampled per period; shaded bands mark euphoria (red) and crypto winter (blue) from c(t).</span>
              <ProvenancePill
                refs={[
                  { endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].{id,cmc_rank}", mode: "startup", params: { sort: "cmc_rank", limit: 1000 } },
                  { endpoint: "GET /v1/global-metrics/quotes/historical", fields: "data.quotes[].quote.USD.total_market_cap", mode: "startup", params: { interval: "daily" } },
                ]}
                title="Top-20 bump chart"
              />
            </div>
          </div>
        ) : (
          <Pending title="13-year Top-20 bump chart" unlockedBy={["GET /v1/cryptocurrency/listings/historical (2013-04-28 → today)", "GET /v1/global-metrics/quotes/historical"]}>
            Point-in-time ranks need the weekly historical snapshots, available on the Startup plan. The rest of the report runs on keyless data.
          </Pending>
        )}
      </div>
      {autopsy && <AutopsyModal row={autopsy.row} onClose={() => setAutopsy(null)} />}
    </section>
  );
}
