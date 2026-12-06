"use client";

import { useEffect, useState } from "react";
import type { LindyWeibull, ProvenanceRef, Summary, SurvivalCurves } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { SurvivalCurve, type CurveSeries } from "@/components/charts/SurvivalCurve";
import { HazardPlot } from "@/components/charts/HazardPlot";
import { COLORS, SERIES } from "@/components/charts/Axis";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { Pending, VariantNote } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { DEATH_DEFS, SCOPES, pickVariant } from "@/lib/variants";
import { fmtP, fmtYears } from "@/lib/format";
import { fetchBundle } from "@/lib/useBundle";

type Grouping = "overall" | "by_vintage" | "by_type" | "by_platform" | "by_regime";
const GROUP_LABEL: Record<Grouping, string> = { overall: "Overall", by_vintage: "By vintage", by_type: "Coin vs token", by_platform: "By platform", by_regime: "By birth regime" };
const LR_NAME: Record<Grouping, string> = { overall: "", by_vintage: "vintage", by_type: "type", by_platform: "platform", by_regime: "regime" };

export function LindySection({ summary, initialCurves, lindy }: { summary: Summary; initialCurves: SurvivalCurves | null; lindy: LindyWeibull | null }) {
  const { key } = useMethodology();
  const [curves, setCurves] = useState<SurvivalCurves | null>(initialCurves);
  const [full, setFull] = useState(false);
  const [grouping, setGrouping] = useState<Grouping>("overall");

  // the page ships only the headline variant; fetch the full bundle the first time another is needed
  useEffect(() => {
    if (full) return;
    const need = !curves || !(key in curves.variants) || (grouping !== "overall" && !(key in curves.groups));
    if (!need) return;
    let alive = true;
    fetchBundle("survival_curves").then((d) => {
      if (alive && d) {
        setCurves(d);
        setFull(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [key, grouping, curves, full]);

  const refs: ProvenanceRef[] = [
    { endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active,status}", mode: "keyless", params: { listing_status: "active,inactive,untracked", limit: 5000 } },
    ...(summary.tiers.snapshots ? [{ endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].{id,cmc_rank,num_market_pairs,quote.USD.price}", mode: "startup" as const, params: { limit: 1000 } }] : []),
  ];

  const sv = pickVariant(curves?.variants, key, summary.headline_key);
  const gv = pickVariant(curves?.groups, key, summary.headline_key);
  const lv = pickVariant(lindy?.variants, key, summary.headline_key);
  const groups = gv.value;
  const available: Grouping[] = ["overall", ...(["by_vintage", "by_type", "by_platform", "by_regime"] as Grouping[]).filter((g) => groups && Array.isArray(groups[g as keyof typeof groups]) && (groups[g as keyof typeof groups] as unknown[]).length > 0)];

  let series: CurveSeries[] = [];
  if (grouping === "overall" || !groups) {
    if (sv.value) series = [{ label: "Kaplan–Meier", color: COLORS.green, curve: sv.value.km, band: true }];
  } else {
    const gs = (groups[grouping as Exclude<Grouping, "overall">] ?? []) as NonNullable<typeof groups>["by_vintage"];
    series = gs.filter((g) => g.n >= 5).map((g, i) => ({ label: `${g.label} (n=${g.n.toLocaleString()})`, color: SERIES[i % SERIES.length], curve: g, band: gs.length <= 2, n: g.n }));
  }
  const lr = groups?.logrank.find((l) => l.grouping === LR_NAME[grouping]);
  const groupRows = grouping !== "overall" && groups ? ((groups[grouping as Exclude<Grouping, "overall">] ?? []) as NonNullable<typeof groups>["by_vintage"]) : [];

  return (
    <Section
      id="lindy"
      number="1"
      kicker="Life tables & the Lindy test"
      title="Does age protect a cryptocurrency?"
      dek={
        lv.value ? (
          <>
            A Weibull survival model with shape <span className="num">k = {lv.value.fit.k.toFixed(2)}</span> {lv.value.fit.k < 1 ? "means the hazard falls as a coin ages" : lv.value.fit.k > 1 ? "means the hazard rises with age" : "means age changes nothing"}. Under the null of no Lindy effect (
            <span className="num">k = 1</span>) the likelihood-ratio test gives <span className="num">{fmtP(lv.value.fit.lrt_p)}</span>.
          </>
        ) : (
          "Kaplan–Meier survival with Greenwood log-log confidence bands, a Weibull fit and a smoothed hazard curve."
        )
      }
      aside={<ProvenancePill refs={refs} title="Life tables" />}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel
          title={
            <>
              <div className="kicker">Survival curve S(t)</div>
              <div className="seg" role="group" aria-label="Grouping">
                {(["overall", "by_vintage", "by_type", "by_platform", "by_regime"] as Grouping[]).map((g) => (
                  <button key={g} aria-pressed={grouping === g} disabled={!available.includes(g)} onClick={() => setGrouping(g)} title={available.includes(g) ? undefined : "Not available for this dataset"}>
                    {GROUP_LABEL[g]}
                  </button>
                ))}
              </div>
            </>
          }
          footer={
            <div className="flex flex-wrap items-center gap-3">
              {grouping === "overall" ? (
                <>
                  <LegendSwatch color={COLORS.green} label="Kaplan–Meier" />
                  <LegendSwatch color={COLORS.green} label="95% CI (Greenwood, log-log)" band />
                  <LegendSwatch color={COLORS.ink} label="Weibull fit" dashed />
                </>
              ) : (
                series.map((s) => <LegendSwatch key={s.label} color={s.color} label={s.label} />)
              )}
              {lr && (
                <span className="num ml-auto">
                  log-rank χ²={lr.chi2.toFixed(1)}, df={lr.df}, {fmtP(lr.p)}
                </span>
              )}
            </div>
          }
        >
          <VariantNote requested={key} shown={grouping === "overall" ? sv.key : gv.key} />
          {series.length ? <SurvivalCurve series={series} weibull={grouping === "overall" ? sv.value?.weibull : null} xMax={13} /> : <Pending compact title="Curve not available" />}
          {groupRows.length > 0 && (
            <table className="tbl mt-3">
              <thead>
                <tr>
                  <th>Group</th>
                  <th className="text-right">n</th>
                  <th className="text-right">deaths</th>
                  <th className="text-right">median</th>
                  <th className="text-right">RMST 5y</th>
                </tr>
              </thead>
              <tbody>
                {groupRows.map((g, i) => (
                  <tr key={g.label}>
                    <td>
                      <span className="mr-1.5 inline-block h-2 w-2" style={{ background: SERIES[i % SERIES.length] }} />
                      {g.label}
                    </td>
                    <td className="num text-right">{g.n.toLocaleString()}</td>
                    <td className="num text-right">{g.deaths.toLocaleString()}</td>
                    <td className="num text-right">{g.median_years !== null ? fmtYears(g.median_years) : "not reached"}</td>
                    <td className="num text-right">{fmtYears(g.rmst5, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel
          title={<div className="kicker">Annual probability of death by age, q(a)</div>}
          footer={
            <div className="flex flex-wrap gap-3">
              <LegendSwatch color="#ebe3d2" label="life table q(a) ± Wilson CI" band />
              <LegendSwatch color={COLORS.red} label="smoothed Nelson–Aalen hazard" />
              <LegendSwatch color={COLORS.ink} label="Weibull hazard" dashed />
              <LegendSwatch color={COLORS.slate} label="k = 1 reference" dashed />
            </div>
          }
        >
          <VariantNote requested={key} shown={lv.key} />
          {lv.value ? <HazardPlot v={lv.value} /> : <Pending compact title="Hazard curve pending" unlockedBy={["GET /v1/cryptocurrency/map"]} />}
        </Panel>
      </div>

      {lindy && lindy.robustness.length > 0 && (
        <div className="mt-5">
          <div className="kicker mb-2">Robustness of the verdict — same test, every definition of death</div>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Death definition</th>
                  <th>Universe</th>
                  <th className="text-right">Weibull k</th>
                  <th className="text-right">95% CI</th>
                  <th className="text-right">Median life</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {lindy.robustness.map((r) => (
                  <tr key={r.key} className={r.key === key ? "bg-paper-deep" : ""}>
                    <td>{DEATH_DEFS.find((d) => d.id === r.death_def)?.label ?? r.death_def}</td>
                    <td>{SCOPES.find((s) => s.id === r.scope)?.label ?? r.scope}</td>
                    <td className="num text-right">{r.k.toFixed(3)}</td>
                    <td className="num text-right">
                      [{r.k_ci[0].toFixed(2)}, {r.k_ci[1].toFixed(2)}]
                    </td>
                    <td className="num text-right">{r.median_years !== null ? fmtYears(r.median_years) : "not reached"}</td>
                    <td className={r.verdict === "lindy" ? "text-green" : r.verdict === "aging" ? "text-vermilion" : "text-ochre"}>{r.verdict === "lindy" ? "Lindy (k < 1)" : r.verdict === "aging" ? "Aging (k > 1)" : "Memoryless (k ≈ 1)"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Section>
  );
}
