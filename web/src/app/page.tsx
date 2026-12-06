import { loadBundle } from "@/lib/data";
import type { SurvivalCurves } from "@/lib/types";
import { MethodologyBar } from "@/components/controls/MethodologyBar";
import { HeroSection } from "@/components/report/HeroSection";
import { LindySection } from "@/components/report/LindySection";
import { CohortCoxSection } from "@/components/report/CohortCoxSection";
import { MigrationSection } from "@/components/report/MigrationSection";
import { PreDelistingSection } from "@/components/report/PreDelistingSection";
import { BacktestSection } from "@/components/report/BacktestSection";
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

export default function ReportPage() {
  const summary = loadBundle("summary");
  if (!summary) return <NoData />;
  const curves = trimCurves(loadBundle("survival_curves"), summary.headline_key);
  return (
    <>
      <MethodologyBar />
      <main className="mx-auto max-w-[1240px] px-4 md:px-8">
        <HeroSection summary={summary} bump={loadBundle("bump_top20")} />
        <nav className="num mb-8 flex flex-wrap gap-x-5 gap-y-1 border-y border-rule py-2 text-[12px] text-ink-2" aria-label="Sections">
          <a href="#lindy" className="hover:text-ink">§1 Lindy test</a>
          <a href="#vintage" className="hover:text-ink">§2 Vintages &amp; Cox</a>
          <a href="#migration" className="hover:text-ink">§3 Rank migration</a>
          <a href="#zombies" className="hover:text-ink">§4 Pre-delisting signal</a>
          <a href="#survivorship" className="hover:text-ink">§5 Survivorship premium</a>
          <a href="/certificate" className="ml-auto text-vermilion hover:underline">Get a coin&apos;s actuarial certificate →</a>
        </nav>
        <LindySection summary={summary} initialCurves={curves} lindy={loadBundle("lindy_weibull")} />
        <CohortCoxSection summary={summary} heatmap={loadBundle("cohort_heatmap")} cox={loadBundle("cox_model")} />
        <MigrationSection mm={loadBundle("migration_matrix")} />
        <PreDelistingSection pre={loadBundle("pre_delisting")} />
        <BacktestSection bt={loadBundle("survivorship_backtest")} />
      </main>
    </>
  );
}
