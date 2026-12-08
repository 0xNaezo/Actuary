"use client";

import { useState } from "react";
import type { CohortHeatmap as CH, CoxModel, ProvenanceRef, Summary } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { CohortHeatmap } from "@/components/charts/CohortHeatmap";
import { CoxForestPlot } from "@/components/charts/CoxForestPlot";
import { Panel, Section } from "@/components/ui/Section";
import { VariantNote } from "@/components/ui/Pending";
import { Term } from "@/components/ui/Term";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { describeKey, pickVariant } from "@/lib/variants";
import { fmtInt, fmtPct } from "@/lib/format";
import { CalibrationNote } from "./CalibrationNote";

const REFS: ProvenanceRef[] = [
  { endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,platform}", mode: "keyless" },
  { endpoint: "GET /v2/cryptocurrency/info", fields: 'data["<id>"].{category,tags,platform,date_added,notice}', mode: "keyless" },
];

/** Finding 3: survival by listing year. The title is computed from the best and worst vintage at age three. */
export function VintageSection({ summary, heatmap }: { summary: Summary; heatmap: CH | null }) {
  const { key } = useMethodology();
  const [sel, setSel] = useState<number | null>(null);
  const hv = pickVariant(heatmap?.variants, key, summary.headline_key);
  if (!hv.value) return null;
  const rows = hv.value.rows;
  const i3 = hv.value.ages.indexOf(3);
  const at3 = rows.filter((r) => r.n >= 100 && i3 >= 0 && r.retention[i3] !== null);
  const best = at3.length ? at3.reduce((a, b) => ((b.retention[i3] as number) > (a.retention[i3] as number) ? b : a)) : null;
  const worst = at3.length ? at3.reduce((a, b) => ((b.retention[i3] as number) < (a.retention[i3] as number) ? b : a)) : null;
  const ratio = best && worst ? Math.round((best.retention[i3] as number) / (worst.retention[i3] as number)) : null;
  const selRow = rows.find((r) => r.year === sel) ?? null;
  const known = selRow ? selRow.retention.filter((x) => x !== null) : [];

  return (
    <Section
      id="vintage"
      number="3"
      title={best && worst && ratio && ratio >= 2 ? `A coin listed in ${worst.year} was ${ratio}× less likely to reach age three than one listed in ${best.year}` : "Survival by listing year"}
      dek={
        best && worst ? (
          <>
            Each row is a listing year; each cell is the share of that year&apos;s coins still alive N years later. Green means most survived, red means most died. Of the <span className="num">{fmtInt(best.n)}</span> coins listed in {best.year},{" "}
            <strong className="num text-green">{fmtPct(best.retention[i3], 0)}</strong> were alive three years on; of the <span className="num">{fmtInt(worst.n)}</span> listed in {worst.year}, only <strong className="num text-vermilion">{fmtPct(worst.retention[i3], 0)}</strong>.
          </>
        ) : undefined
      }
      aside={<ProvenancePill refs={REFS} title="Survival by listing year" />}
    >
      <Panel
        title={
          <>
            <div className="kicker">Share alive N years after listing</div>
            <div className="text-[13px] text-ink-2">Click a year for detail. Boom and lull describe how many new coins were being listed that year.</div>
          </>
        }
      >
        <VariantNote requested={key} shown={hv.key} />
        <CohortHeatmap v={hv.value} onSelect={setSel} selected={sel} />
        {selRow && (
          <p className="mt-3 border-t border-rule pt-2 text-[14px]">
            <strong className="num">{selRow.year}</strong>: {selRow.n.toLocaleString()} coins listed, {selRow.deaths.toLocaleString()} dead so far.
            {selRow.retention[0] !== null && <> After one year {fmtPct(selRow.retention[0])} were alive</>}
            {known.length > 2 && (
              <>
                ; after {known.length} years, {fmtPct(known[known.length - 1] as number)}.
              </>
            )}
          </p>
        )}
      </Panel>
    </Section>
  );
}

/** The model behind the certificate, with its honest out-of-sample check. */
export function ModelSection({ cox }: { cox: CoxModel | null }) {
  if (!cox) return null;
  const val = cox.validation;
  const q = val?.risk_quintiles ?? [];
  const safest = q[0];
  const riskiest = q[q.length - 1];
  const strongest = [...cox.covariates].filter((c) => c.p < 0.05).sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta))[0];
  return (
    <Section
      id="model"
      number="6"
      title="Traits at listing predict which coins die, but only weakly"
      dek={
        <>
          A <Term k="cox">Cox model</Term> estimates how each trait a coin has when it is listed changes its risk of dying.
          {strongest && (
            <>
              {" "}
              The largest effect is {strongest.label.toLowerCase()}, with {strongest.hr > 1 ? `${Math.round((strongest.hr - 1) * 100)}% more` : `${Math.round((1 - strongest.hr) * 100)}% less`} risk.
            </>
          )}
          {safest && riskiest && (
            <>
              {" "}
              Fitted on coins listed up to {val?.train_cutoff.slice(0, 4)} and tested on later ones, it put the right coin of a pair first {Math.round(val!.c_index * 100)}% of the time (guessing gives 50%). Of the fifth it rated safest,{" "}
              <strong className="num">{fmtPct(safest.observed, 0)}</strong> were alive after three years; of the riskiest fifth, <strong className="num">{fmtPct(riskiest.observed, 0)}</strong>.
            </>
          )}
        </>
      }
      aside={<ProvenancePill refs={REFS} title="Cox model" />}
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel
          title={
            <>
              <div className="kicker">What each trait does to the risk of dying</div>
              <span className="num text-[12px] text-ink-2">{describeKey(cox.key)}</span>
            </>
          }
          footer={
            <span>
              Left of ×1: lower risk; right: higher. Filled squares are statistically significant (p &lt; 0.05). {fmtInt(cox.n)} coins, {fmtInt(cox.deaths)} deaths. Traits are measured at listing, so the model sees nothing from later. These are associations and do not show cause.
            </span>
          }
        >
          <CoxForestPlot covariates={cox.covariates} />
        </Panel>
        <Panel title={<div className="kicker">Test on coins listed after the training period</div>}>
          <div className="grid grid-cols-2 gap-px border border-ink bg-ink">
            <div className="bg-card p-3">
              <div className="kicker">
                Ranking accuracy (<Term k="cindex">C-index</Term>)
              </div>
              <div className="figure text-3xl text-slate">{val ? val.c_index.toFixed(2) : cox.concordance_train.toFixed(2)}</div>
              <div className="text-[12px] text-ink-2">0.50 is guessing, 1.00 is perfect</div>
            </div>
            <div className="bg-card p-3">
              <div className="kicker">Test coins</div>
              <div className="figure text-3xl">{val ? fmtInt(val.n_test) : "—"}</div>
              <div className="text-[12px] text-ink-2">{val ? `listed ${val.test_window.replace("..", " to ")}` : "in-sample only"}</div>
            </div>
          </div>
          <CalibrationNote validation={val} />
        </Panel>
      </div>
    </Section>
  );
}
