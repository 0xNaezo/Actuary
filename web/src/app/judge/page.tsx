import type { Metadata } from "next";
import { listProofFiles, loadBundle, readDoc, REPO_URL } from "@/lib/data";
import { feedbackHeadlines } from "@/lib/docs";
import type { BumpChart, GraveyardIndex } from "@/lib/types";
import { JudgeTour, type CohortFate, type JudgeData } from "@/components/judge/JudgeTour";
import type { GraveRow } from "@/components/graveyard/AutopsyModal";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "90-second judge tour",
  description: "The finding, a dead coin's receipt, the robustness check, a live keyless call and the API budget in ninety seconds.",
};

function cohortFate(b: BumpChart | null): CohortFate | null {
  if (!b || !b.dates.length || !b.coins.length) return null;
  let i = b.dates.findIndex((d) => d >= "2018-01-01");
  if (i < 0) i = 0;
  const last = b.dates.length - 1;
  if (i === last) return null;
  const members = b.coins.filter((c) => c.ranks[i] !== null && (c.ranks[i] as number) <= 20);
  if (!members.length) return null;
  const stillTop = members.filter((c) => c.ranks[last] !== null && (c.ranks[last] as number) <= 20 && c.status !== "dead").length;
  const dead = members.filter((c) => c.status === "dead");
  return {
    date: b.dates[i],
    lastDate: b.dates[last],
    n: members.length,
    stillTop,
    dead: dead.length,
    aliveOutside: members.length - stillTop - dead.length,
    deadNames: dead.sort((a, b2) => (a.ranks[i] as number) - (b2.ranks[i] as number)).map((c) => `${c.name}${c.death_date ? ` (${c.death_date.slice(0, 4)})` : ""}`),
  };
}

function pickTomb(g: GraveyardIndex | null, b: BumpChart | null): GraveRow | null {
  if (!g || !g.rows.length) return null;
  const byId = new Map(g.rows.map((r) => [r[0], r]));
  if (b && b.dates.length) {
    // prefer the best-ranked member of the January-2018 Top-20 that later died
    let i = b.dates.findIndex((d) => d >= "2018-01-01");
    if (i < 0) i = 0;
    const dead = b.coins.filter((c) => c.status === "dead" && byId.has(c.id));
    dead.sort((a, c) => (a.ranks[i] ?? 1e9) - (c.ranks[i] ?? 1e9) || Math.min(...a.ranks.map((r) => r ?? 1e9)) - Math.min(...c.ranks.map((r) => r ?? 1e9)));
    if (dead.length) return byId.get(dead[0].id) ?? null;
  }
  const ranked = g.rows.filter((r) => r[14] !== null);
  const pool = ranked.length ? ranked : g.rows;
  return [...pool].sort((a, b2) => Number(b2[15] !== null) - Number(a[15] !== null) || (a[14] ?? 1e9) - (b2[14] ?? 1e9) || a[0] - b2[0])[0] ?? null;
}

export default function JudgePage() {
  const summary = loadBundle("summary");
  const lindy = loadBundle("lindy_weibull");
  const cox = loadBundle("cox_model");
  const bump = loadBundle("bump_top20");
  const manifest = loadBundle("provenance_manifest");
  const d: JudgeData = {
    headlineKey: summary?.headline_key ?? null,
    head: summary ? (summary.variants[summary.headline_key] ?? null) : null,
    universe: summary ? { total: summary.universe.total, dead: summary.universe.dead_with_death_date ?? summary.universe.inactive + summary.universe.untracked, first_listing: summary.universe.first_listing } : null,
    freezeDate: summary?.freeze_date ?? null,
    datasetHash: summary?.dataset_sha256 ?? null,
    cohort: cohortFate(bump),
    tomb: pickTomb(loadBundle("graveyard_index"), bump),
    proofs: manifest
      ? manifest.proofs.map((p) => ({ file: p.file, endpoint: p.endpoint, sha256: p.sha256, status_timestamp: p.status_timestamp, credit_count: p.credit_count }))
      : listProofFiles().map((f) => ({ file: f, endpoint: "", sha256: "", status_timestamp: null, credit_count: null })),
    robustness: lindy?.robustness ?? [],
    availableDefs: summary?.available_defs ?? [],
    validation: cox?.validation ?? null,
    concordance: cox?.concordance_train ?? null,
    coxTier: cox?.tier ?? null,
    manifest: manifest ? { endpoints: manifest.endpoints, totals: manifest.totals, verify: manifest.verify, mode: manifest.mode } : null,
    feedback: feedbackHeadlines(readDoc("api-feedback.md")),
    repoUrl: REPO_URL,
    cox,
    lindy,
  };
  return (
    <main className="mx-auto max-w-[1240px] px-4 md:px-8">
      <div className="pt-6">
        <div className="kicker">For the jury · 90 seconds · ← → to step, space to play</div>
      </div>
      <JudgeTour d={d} />
    </main>
  );
}
