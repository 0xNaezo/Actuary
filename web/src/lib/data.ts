/**
 * Server-side bundle loader. Reads JSON bundles from ACTUARY_DATA_DIR (default web/public/data).
 * Every bundle is optional: a missing or unreadable file returns null and the UI renders a
 * "pending backfill" state. Never import this from a client component.
 */
import fs from "node:fs";
import path from "node:path";
import type {
  BumpChart,
  CohortHeatmap,
  CoinDirectory,
  CoinFeatures,
  CoxModel,
  GraveyardIndex,
  KnnDeadTwins,
  LindyWeibull,
  MigrationMatrix,
  PreDelisting,
  ProvenanceManifest,
  Summary,
  SurvivalCurves,
  SurvivorshipBacktest,
} from "./types";

export interface BundleMap {
  summary: Summary;
  survival_curves: SurvivalCurves;
  lindy_weibull: LindyWeibull;
  cox_model: CoxModel;
  cohort_heatmap: CohortHeatmap;
  migration_matrix: MigrationMatrix;
  pre_delisting: PreDelisting;
  survivorship_backtest: SurvivorshipBacktest;
  bump_top20: BumpChart;
  graveyard_index: GraveyardIndex;
  knn_dead_twins: KnnDeadTwins;
  coin_directory: CoinDirectory;
  coin_features: CoinFeatures;
  provenance_manifest: ProvenanceManifest;
}

export type BundleName = keyof BundleMap;

export const BUNDLE_NAMES: BundleName[] = [
  "summary",
  "survival_curves",
  "lindy_weibull",
  "cox_model",
  "cohort_heatmap",
  "migration_matrix",
  "pre_delisting",
  "survivorship_backtest",
  "bump_top20",
  "graveyard_index",
  "knn_dead_twins",
  "coin_directory",
  "coin_features",
  "provenance_manifest",
];

export function isBundleName(n: string): n is BundleName {
  return (BUNDLE_NAMES as string[]).includes(n);
}

export function dataDir(): string {
  const env = process.env.ACTUARY_DATA_DIR;
  const base = process.cwd();
  if (env) return path.isAbsolute(env) ? env : path.join(base, env);
  return path.join(base, "public", "data");
}

const cache = new Map<string, { mtime: number; value: unknown }>();

function readJson<T>(file: string): T | null {
  try {
    const st = fs.statSync(file);
    const hit = cache.get(file);
    if (hit && hit.mtime === st.mtimeMs) return hit.value as T;
    const value = JSON.parse(fs.readFileSync(file, "utf8")) as T;
    cache.set(file, { mtime: st.mtimeMs, value });
    return value;
  } catch {
    return null;
  }
}

export function loadBundle<K extends BundleName>(name: K): BundleMap[K] | null {
  return readJson<BundleMap[K]>(path.join(dataDir(), `${name}.json`));
}

export function bundleExists(name: BundleName): boolean {
  return fs.existsSync(path.join(dataDir(), `${name}.json`));
}

export function bundleRawText(name: BundleName): string | null {
  try {
    return fs.readFileSync(path.join(dataDir(), `${name}.json`), "utf8");
  } catch {
    return null;
  }
}

/** Repository docs (docs/*.md and docs/proof/*), resolved relative to the web dir. */
export function docsDir(): string {
  return path.resolve(process.cwd(), "..", "docs");
}

export function readDoc(rel: string): string | null {
  try {
    const p = path.resolve(docsDir(), rel);
    if (!p.startsWith(docsDir())) return null;
    return fs.readFileSync(p, "utf8");
  } catch {
    return null;
  }
}

export function listProofFiles(): string[] {
  try {
    return fs
      .readdirSync(path.join(docsDir(), "proof"))
      .filter((f) => /^[\w.-]+\.(json|sha256|txt)$/.test(f))
      .sort();
  } catch {
    return [];
  }
}

export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL || "https://github.com/0xNaezo/CMC_hackathon";
