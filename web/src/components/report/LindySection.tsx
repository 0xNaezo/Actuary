"use client";

import { useEffect, useState } from "react";
import type { LindyWeibull, ProvenanceRef, Summary, SurvivalCurves } from "@/lib/types";
import { useMethodology } from "@/components/controls/MethodologyContext";
import { RobustnessControls } from "@/components/controls/MethodologyBar";
import { SurvivalCurve, type CurveSeries } from "@/components/charts/SurvivalCurve";
import { HazardPlot } from "@/components/charts/HazardPlot";
import { COLORS, SERIES } from "@/components/charts/Axis";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { VariantNote } from "@/components/ui/Pending";
import { Term } from "@/components/ui/Term";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { parseVariantKey, pickVariant } from "@/lib/variants";
import { fmtInt, fmtLife, fmtP, fmtPct, fmtYears, oneIn } from "@/lib/format";
import { fetchBundle } from "@/lib/useBundle";

type Grouping = "overall" | "by_vintage" | "by_type" | "by_platform" | "by_regime";
const GROUP_LABEL: Record<Grouping, string> = { overall: "All coins", by_vintage: "By listing year", by_type: "Coin vs token", by_platform: "By chain", by_regime: "By market mood" };
const LR_NAME: Record<Grouping, string> = { overall: "", by_vintage: "vintage", by_type: "type", by_platform: "platform", by_regime: "regime" };

/** Kaplan–Meier value at time x, or null when the group has not been followed that long. */
function aliveAt(c: { t: number[]; s: number[] }, x: number): number | null {
  if (!c.t.length || c.t[c.t.length - 1] < x) return null;
  let v = 1;
  for (let i = 0; i < c.t.length && c.t[i] <= x; i++) v = c.s[i];
  return v;
}

const REFS: ProvenanceRef[] = [{ endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active,status}", mode: "keyless", params: { listing_status: "active,inactive,untracked", limit: 5000 } }];

/** Finding 1: the survival curve, annotated in plain words. */
export function SurvivalSection({ summary, initialCurves }: { summary: Summary; initialCurves: SurvivalCurves | null }) {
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

  const v = pickVariant(summary.variants, key, summary.headline_key).value;
  const sv = pickVariant(curves?.variants, key, summary.headline_key);
  const gv = pickVariant(curves?.groups, key, summary.headline_key);
  const groups = gv.value;
  const available: Grouping[] = ["overall", ...(["by_vintage", "by_type", "by_platform", "by_regime"] as Grouping[]).filter((g) => groups && Array.isArray(groups[g as keyof typeof groups]) && (groups[g as keyof typeof groups] as unknown[]).length > 0)];

  let series: CurveSeries[] = [];
  if (grouping === "overall" || !groups) {
    if (sv.value) series = [{ label: "Share still alive", color: COLORS.green, curve: sv.value.km, band: true }];
  } else {
    const gs = (groups[grouping as Exclude<Grouping, "overall">] ?? []) as NonNullable<typeof groups>["by_vintage"];
    series = gs.filter((g) => g.n >= 5).map((g, i) => ({ label: `${g.label} (n=${g.n.toLocaleString()})`, color: SERIES[i % SERIES.length], curve: g, band: gs.length <= 2, n: g.n }));
  }
  const lr = groups?.logrank.find((l) => l.grouping === LR_NAME[grouping]);
  const groupRows = grouping !== "overall" && groups ? ((groups[grouping as Exclude<Grouping, "overall">] ?? []) as NonNullable<typeof groups>["by_vintage"]) : [];
  const marks =
    grouping === "overall" && v
      ? [
          ...(v.median_years !== null ? [{ t: v.median_years, s: 0.5, label: `half dead after ${fmtLife(v.median_years)}` }] : []),
          { t: 3, s: v.s3, label: `${fmtPct(v.s3, 0)} alive at 3 years` },
          { t: 5, s: v.s5, label: `${oneIn(v.s5)} alive at 5 years` },
        ]
      : undefined;

  return (
    <Section
      id="survival"
      number="1"
      title={v ? `Only ${oneIn(v.s5)} coins is still alive five years after listing` : "How long coins live"}
      dek={
        v ? (
          <>
            The curve shows what share of coins is still alive N years after CoinMarketCap first listed it. After one year <strong className="num">{fmtPct(v.s1, 0)}</strong> remain, after three <strong className="num">{fmtPct(v.s3, 0)}</strong>, after five{" "}
            <strong className="num text-vermilion">{fmtPct(v.s5, 0)}</strong>. Based on <span className="num">{fmtInt(v.n)}</span> coins, <span className="num">{fmtInt(v.deaths)}</span> of them dead (
            <Term k="death">what counts as death</Term>).
          </>
        ) : undefined
      }
      aside={<ProvenancePill refs={REFS} title="Survival curve" />}
    >
      <Panel
        title={
          <>
            <div className="kicker">
              <Term k="km">Survival curve</Term>
            </div>
            <div className="seg" role="group" aria-label="Grouping">
              {available.map((g) => (
                <button key={g} aria-pressed={grouping === g} onClick={() => setGrouping(g)}>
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
                <LegendSwatch color={COLORS.green} label="share still alive" />
                <LegendSwatch color={COLORS.green} label="95% confidence band" band />
                <LegendSwatch color={COLORS.ink} label="model fit (Weibull)" dashed />
              </>
            ) : (
              series.map((s) => <LegendSwatch key={s.label} color={s.color} label={s.label} />)
            )}
            {lr && <span className="num ml-auto">groups differ: {fmtP(lr.p)} (log-rank test)</span>}
          </div>
        }
      >
        <VariantNote requested={key} shown={grouping === "overall" ? sv.key : gv.key} />
        {series.length > 0 && <SurvivalCurve series={series} weibull={grouping === "overall" ? sv.value?.weibull : null} xMax={13} height={380} marks={marks} />}
        {groupRows.length > 0 && (
          <table className="tbl mt-3">
            <thead>
              <tr>
                <th>Group</th>
                <th className="text-right">coins</th>
                <th className="text-right">dead</th>
                <th className="text-right">half dead after</th>
                <th className="text-right">alive at 3 yrs</th>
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
                  <td className="num text-right">{g.median_years !== null ? fmtLife(g.median_years) : "not yet"}</td>
                  <td className="num text-right">{fmtPct(aliveAt(g, 3), 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </Section>
  );
}

const VERDICT: Record<string, { label: string; tone: string }> = {
  lindy: { label: "Age protects", tone: "text-green" },
  memoryless: { label: "Age does not matter", tone: "text-ochre" },
  aging: { label: "Coins wear out", tone: "text-vermilion" },
};

/** Finding 2: the Lindy effect, in words first, then the hazard chart and the robustness check. */
export function AgeSection({ summary, lindy }: { summary: Summary; lindy: LindyWeibull | null }) {
  const { key } = useMethodology();
  const v = pickVariant(summary.variants, key, summary.headline_key).value;
  const lv = pickVariant(lindy?.variants, key, summary.headline_key);
  const q0 = v?.q_a["0"];
  const q5 = v?.q_a["5"];
  const verdict = VERDICT[v?.weibull.verdict ?? "memoryless"] ?? VERDICT.memoryless;
  const scopeDef = key.split("|").slice(0, 2).join("|") + "|";
  const variants = Object.values(summary.variants).filter((x) => x.key.startsWith(scopeDef));
  const parsed = parseVariantKey(key);

  return (
    <Section
      id="age"
      number="2"
      title={v?.weibull.verdict === "lindy" ? "The older a coin gets, the safer it is" : v?.weibull.verdict === "aging" ? "The older a coin gets, the riskier it is" : "Age does not change a coin's risk"}
      dek={
        q0 != null && q5 != null ? (
          <>
            A newly listed coin has a <strong className="num">{fmtPct(q0, 0)}</strong> chance of dying in its first year. For a coin that has already lasted five years the chance is <strong className="num">{fmtPct(q5, 0)}</strong>. This pattern is known as
            the <Term k="lindy">Lindy effect</Term>.
          </>
        ) : undefined
      }
      aside={<ProvenancePill refs={REFS} title="Age and risk of death" />}
    >
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel
          title={<div className="kicker">Chance of dying within the year, by the coin&apos;s age</div>}
          footer={
            <div className="flex flex-wrap gap-3">
              <LegendSwatch color={COLORS.rule} label="observed, per year of age" band />
              <LegendSwatch color={COLORS.red} label="smoothed trend" />
              <LegendSwatch color={COLORS.ink} label="model fit" dashed />
              <LegendSwatch color={COLORS.slate} label="if age did not matter" dashed />
            </div>
          }
        >
          <VariantNote requested={key} shown={lv.key} />
          {lv.value && <HazardPlot v={lv.value} />}
        </Panel>

        <div className="card flex min-w-0 flex-col gap-4 p-4 md:p-5">
          <div>
            <div className="kicker">Other ways of counting</div>
            <p className="mt-1 text-[15px]">
              The same analysis with stablecoins left in, and with swaps to a new token counted as deaths.{" "}
              {variants.every((x) => x.weibull.verdict === v?.weibull.verdict) ? `All ${variants.length} versions agree.` : "The versions do not all agree."} The switches change every chart on the page.
            </p>
          </div>
          <RobustnessControls />
          <div className="overflow-x-auto">
            <table className="tbl [&_td]:whitespace-nowrap">
              <thead>
                <tr>
                  <th>Stablecoins</th>
                  <th>Token move</th>
                  <th className="text-right">Coins</th>
                  <th className="text-right">Half dead</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((x) => {
                  const vd = VERDICT[x.weibull.verdict] ?? VERDICT.memoryless;
                  const cur = parsed && x.exclude_stables === parsed.exStables && x.exclude_migrations === parsed.exMig;
                  return (
                    <tr key={x.key} className={cur ? "bg-paper-deep font-semibold" : ""}>
                      <td>{x.exclude_stables ? "left out" : "kept"}</td>
                      <td>{x.exclude_migrations ? "not a death" : "a death"}</td>
                      <td className="num text-right">{fmtInt(x.n)}</td>
                      <td className="num text-right">{x.median_years !== null ? fmtLife(x.median_years) : "not yet"}</td>
                      <td className={vd.tone}>{vd.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {v && (
            <p className="mt-auto border-t border-rule pt-3 text-[13px] text-ink-2">
              Model detail: <Term k="weibull">Weibull shape</Term> <span className="num">k = {v.weibull.k.toFixed(2)}</span> (95% CI <span className="num">{v.weibull.k_ci[0].toFixed(2)}–{v.weibull.k_ci[1].toFixed(2)}</span>); k &lt; 1 means the{" "}
              <Term k="hazard">hazard</Term> falls with age. Likelihood-ratio test against k = 1: <span className="num">{fmtP(v.weibull.lrt_p)}</span>. <span className={verdict.tone}>{verdict.label}.</span> Median <span className="num">{fmtYears(v.median_years, 2)}</span>.
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}
