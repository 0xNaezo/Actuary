"use client";

import { useState } from "react";
import type { CohortHeatmap as CH, CoxModel, ProvenanceRef, Summary } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { CohortHeatmap } from "@/components/charts/CohortHeatmap";
import { CoxForestPlot } from "@/components/charts/CoxForestPlot";
import { Panel, Section } from "@/components/ui/Section";
import { Pending, VariantNote } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { describeKey, pickVariant } from "@/lib/variants";
import { fmtPct } from "@/lib/format";
import { CalibrationNote } from "./CalibrationNote";

export function CohortCoxSection({ summary, heatmap, cox }: { summary: Summary; heatmap: CH | null; cox: CoxModel | null }) {
  const { key } = useMethodology();
  const [sel, setSel] = useState<number | null>(null);
  const hv = pickVariant(heatmap?.variants, key, summary.headline_key);
  const selRow = hv.value?.rows.find((r) => r.year === sel) ?? null;
  const refs: ProvenanceRef[] = [
    { endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,platform}", mode: "keyless" },
    { endpoint: "GET /v2/cryptocurrency/info", fields: 'data["<id>"].{category,tags,platform,date_added,notice}', mode: "keyless" },
    ...(cox?.tier === "snapshots"
      ? [
          { endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].{cmc_rank,num_market_pairs,quote.USD.volume_24h,quote.USD.market_cap}", mode: "startup" as const },
          { endpoint: "GET /v1/global-metrics/quotes/historical", fields: "data.quotes[].quote.USD.total_market_cap → c(t)", mode: "startup" as const },
        ]
      : []),
  ];
  const strongest = cox ? [...cox.covariates].filter((c) => c.p < 0.05).sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta))[0] : null;

  return (
    <Section
      id="vintage"
      number="2"
      kicker="Vintage effects & the Cox model"
      title="Children of the bubble"
      dek={
        strongest ? (
          <>
            Retention by year of entry, and what each trait does to the hazard holding the others fixed. The largest significant association:{" "}
            <strong className={strongest.hr > 1 ? "text-vermilion" : "text-green"}>
              {strongest.label} ×{strongest.hr.toFixed(2)}
            </strong>{" "}
            on the risk of death. Hazard ratios are associations, not causes.
          </>
        ) : (
          "Retention by year of entry and a multivariate Cox proportional-hazards model. Hazard ratios are associations, not causes."
        )
      }
      aside={<ProvenancePill refs={refs} title="Cohorts & Cox model" />}
    >
      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <Panel title={<div className="kicker">Cohort retention — share alive N years after entry</div>}>
          <VariantNote requested={key} shown={hv.key} />
          {hv.value ? (
            <>
              <CohortHeatmap v={hv.value} onSelect={setSel} selected={sel} />
              {selRow && (
                <p className="mt-3 border-t border-rule pt-2 text-[13px]">
                  <strong className="num">{selRow.year}</strong> entrants: {selRow.n.toLocaleString()} coins, {selRow.deaths.toLocaleString()} dead so far.
                  {selRow.retention[0] !== null && <> After one year {fmtPct(selRow.retention[0])} were alive</>}
                  {selRow.retention.filter((x) => x !== null).length > 2 && (
                    <>
                      ; after {selRow.retention.filter((x) => x !== null).length} years, {fmtPct(selRow.retention.filter((x) => x !== null).slice(-1)[0] as number)}.
                    </>
                  )}
                  {selRow.regime && <> Entry regime: {selRow.regime}.</>}
                </p>
              )}
            </>
          ) : (
            <Pending compact title="Cohort heatmap pending" unlockedBy={["GET /v1/cryptocurrency/map"]} />
          )}
        </Panel>
        <Panel
          title={
            <>
              <div className="kicker">Cox proportional hazards · hazard ratio (log scale)</div>
              {cox && <span className="num text-[11px] text-ink-2">{describeKey(cox.key)}</span>}
            </>
          }
          footer={
            cox ? (
              <span>
                n = {cox.n.toLocaleString()}, deaths = {cox.deaths.toLocaleString()}. Filled squares: p &lt; 0.05. Reference platform: {cox.reference_platform}. Covariates measured at entry only (no look-ahead).
              </span>
            ) : undefined
          }
        >
          {cox ? (
            <>
              <CoxForestPlot covariates={cox.covariates} />
              <div className="mt-4 grid grid-cols-2 gap-px border border-ink bg-ink md:grid-cols-4">
                <div className="bg-paper p-3">
                  <div className="kicker">C-index (train)</div>
                  <div className="headline text-2xl">{cox.concordance_train.toFixed(3)}</div>
                </div>
                <div className="bg-paper p-3">
                  <div className="kicker">C-index (out of sample)</div>
                  <div className="headline text-2xl text-slate">{cox.validation ? cox.validation.c_index.toFixed(3) : "—"}</div>
                </div>
                <div className="bg-paper p-3">
                  <div className="kicker">Brier 3y (model / null)</div>
                  <div className="num mt-1 text-[15px]">
                    {cox.validation?.brier_3y !== null && cox.validation?.brier_3y !== undefined ? cox.validation.brier_3y.toFixed(3) : "—"} / {cox.validation?.brier_3y_null !== null && cox.validation?.brier_3y_null !== undefined ? cox.validation.brier_3y_null.toFixed(3) : "—"}
                  </div>
                </div>
                <div className="bg-paper p-3">
                  <div className="kicker">Temporal split</div>
                  <div className="mt-1 text-[12px] leading-snug">{cox.validation ? `train ≤ ${cox.validation.train_cutoff}; test ${cox.validation.test_window}` : "—"}</div>
                </div>
              </div>
              <CalibrationNote validation={cox.validation} />
            </>
          ) : (
            <Pending compact title="Cox model pending" unlockedBy={["GET /v2/cryptocurrency/info", "GET /v1/cryptocurrency/listings/historical"]} />
          )}
        </Panel>
      </div>
    </Section>
  );
}
