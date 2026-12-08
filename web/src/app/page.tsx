import { loadBundle, readDoc, REPO_URL } from "@/lib/data";
import type { GraveyardIndex, SurvivalCurves } from "@/lib/types";
import type { GraveRow } from "@/components/graveyard/AutopsyModal";
import { BumpSection, Contents, Hero } from "@/components/report/HeroSection";
import { AgeSection, SurvivalSection } from "@/components/report/LindySection";
import { ModelSection, VintageSection } from "@/components/report/CohortCoxSection";
import { BirthsDeathsSection, FamousDeaths } from "@/components/report/GraveSections";
import { ZombieSection } from "@/components/report/PreDelistingSection";
import { MigrationSection } from "@/components/report/MigrationSection";
import { BacktestSection } from "@/components/report/BacktestSection";
import { ProofSection, countFeedback } from "@/components/report/ProofSection";
import { NoData } from "@/components/ui/NoData";

export const dynamic = "force-static";

/** Ship only the headline variant of the (large) survival-curve bundle in the HTML; the rest loads on demand. */
function trimCurves(c: SurvivalCurves | null, key: string): SurvivalCurves | null {
  if (!c) return null;
  return {
    variants: key in c.variants ? { [key]: c.variants[key] } : {},
    groups: key in c.groups ? { [key]: c.groups[key] } : {},
  };
}

/** Recognisable graves first (a Ponzi, an SEC case, a hack, an exchange shutdown, an exit scam), then any dead coin with a notice. */
const FAMOUS = [1513, 2591, 2202, 5483, 8551, 12605];

function famousDeaths(g: GraveyardIndex | null): GraveRow[] {
  if (!g) return [];
  const byId = new Map(g.rows.map((r) => [r[0], r]));
  const picked = FAMOUS.map((id) => byId.get(id)).filter((r): r is GraveRow => !!r);
  if (picked.length >= 3) return picked;
  return g.rows.filter((r) => r[7] === "exploit_collapse" && r[15]).slice(0, 6);
}

export default function ReportPage() {
  const summary = loadBundle("summary");
  if (!summary) return <NoData />;
  const curves = trimCurves(loadBundle("survival_curves"), summary.headline_key);
  const pre = loadBundle("pre_delisting");
  const grave = loadBundle("graveyard_index");
  const bump = loadBundle("bump_top20");
  const mm = loadBundle("migration_matrix");
  const bt = loadBundle("survivorship_backtest");
  return (
    <main className="mx-auto max-w-[1240px] px-4 md:px-8">
      <Hero summary={summary} />
      <Contents />
      <SurvivalSection summary={summary} initialCurves={curves} />
      <AgeSection summary={summary} lindy={loadBundle("lindy_weibull")} />
      <VintageSection summary={summary} heatmap={loadBundle("cohort_heatmap")} />
      {grave && <BirthsDeathsSection byYear={grave.by_year} />}
      <ZombieSection pre={pre} />
      <FamousDeaths rows={famousDeaths(grave)} total={grave?.rows.length ?? 0} />
      {/* snapshot-tier modules: only exist when the paid historical backfill has been run */}
      {bump && <BumpSection bump={bump} />}
      {mm && <MigrationSection mm={mm} />}
      {bt && <BacktestSection bt={bt} />}
      <ModelSection cox={loadBundle("cox_model")} />
      <ProofSection manifest={loadBundle("provenance_manifest")} feedbackCount={countFeedback(readDoc("api-feedback.md"))} repoUrl={REPO_URL} />
    </main>
  );
}
