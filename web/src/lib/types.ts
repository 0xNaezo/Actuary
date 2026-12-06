/**
 * Data contract between the Python pipeline (pipeline/src/actuary/analytics/export_web.py)
 * and the web app. Every bundle lives in web/public/data/<name>.json.
 *
 * Two data tiers:
 *  - "universe"  : built from /v1/cryptocurrency/map + /v2/cryptocurrency/info + /v3 quotes
 *                  (works keyless). Scope "all", death definition "hard".
 *  - "snapshots" : built from 13 years of /v1/cryptocurrency/listings/historical +
 *                  /v1/global-metrics/quotes/historical (needs the Startup key).
 *                  Unlocks scopes top100/top500, death defs rank/economic, migration matrix,
 *                  event study, survivorship backtest, bump chart, birth regime c(t).
 * A bundle (or a variant inside one) that the current dataset cannot support is absent;
 * the UI must show a "requires Startup backfill" state instead of failing.
 */

export type Scope = "top100" | "top500" | "all";
export type DeathDef = "hard" | "rank" | "economic";
/** `${scope}|${death_def}|m${excludeMigrations?1:0}|s${excludeStables?1:0}` e.g. "all|hard|m1|s1" */
export type VariantKey = string;

export interface ProvenanceRef {
  /** e.g. "GET /v1/cryptocurrency/map" */
  endpoint: string;
  /** JSON path(s) of the fields used, e.g. "data[].last_historical_data" */
  fields: string;
  mode: "keyless" | "startup" | "live-keyless";
  params?: Record<string, string | number>;
  /** proof file in docs/proof (relative), when one exists */
  proof?: string;
  sha256?: string;
  status_timestamp?: string;
  credit_count?: number;
  calls?: number;
  note?: string;
}

export interface WeibullFit {
  k: number;
  k_ci: [number, number];
  lambda: number;
  loglik: number;
  loglik_exp: number;
  lrt_stat: number;
  lrt_p: number;
  verdict: "lindy" | "memoryless" | "aging";
}

export interface VariantSummary {
  key: VariantKey;
  scope: Scope;
  death_def: DeathDef;
  exclude_migrations: boolean;
  exclude_stables: boolean;
  n: number;
  deaths: number;
  censored: number;
  median_years: number | null;
  median_ci: [number | null, number | null];
  rmst5: number;
  rmst10: number;
  /** horizon actually used for the restricted mean (<=10, limited by follow-up) */
  rmst_tau: number;
  /** probability of surviving 1/3/5 years from entry */
  s1: number;
  s3: number;
  s5: number;
  /** conditional remaining life expectancy (restricted to 10y) at age a: keys "0","1","3","5" */
  e_a: Record<string, number | null>;
  /** conditional 1-year death probability at age a, keys "0".."10" */
  q_a: Record<string, number | null>;
  weibull: WeibullFit;
}

export interface Summary {
  /** set ONLY by web/scripts/make-fixtures.mjs; the UI shows a red banner when true */
  synthetic?: boolean;
  generated_at: string;
  freeze_date: string;
  dataset_sha256: string;
  tiers: { universe: boolean; snapshots: boolean };
  mode: "keyless" | "startup";
  universe: {
    total: number;
    active: number;
    inactive: number;
    untracked: number;
    ever_traded?: number;
    dead_with_death_date?: number;
    first_listing: string;
    live_snapshot?: { active_cryptocurrencies: number; total_cryptocurrencies: number; timestamp: string };
  };
  /** the variant used for the hero numbers */
  headline_key: VariantKey;
  default_scope: Scope;
  available_scopes: Scope[];
  available_defs: DeathDef[];
  variants: Record<VariantKey, VariantSummary>;
  /** free-text findings in display order, each with numbers baked in */
  findings: { id: string; title: string; value: string; detail: string; provenance: ProvenanceRef[] }[];
  provenance: ProvenanceRef[];
}

export interface Curve {
  t: number[]; // years
  s: number[];
  lo: number[];
  hi: number[];
  at_risk: number[];
}

export interface GroupCurve extends Curve {
  label: string;
  n: number;
  deaths: number;
  median_years: number | null;
  rmst5: number;
}

export interface SurvivalCurves {
  variants: Record<VariantKey, { km: Curve; weibull: { t: number[]; s: number[] } }>;
  /** grouped curves for the headline variant (and others when cheap) */
  groups: Record<
    VariantKey,
    {
      by_vintage: GroupCurve[];
      by_type: GroupCurve[]; // coin vs token
      by_platform: GroupCurve[];
      by_regime?: GroupCurve[]; // snapshots tier: Euphoria/Transition/Winter (or boom index tiers in universe tier)
      logrank: { grouping: string; chi2: number; df: number; p: number }[];
    }
  >;
}

export interface HazardSeries {
  age: number[];
  h: number[];
  lo: number[];
  hi: number[];
}

export interface LindyWeibull {
  variants: Record<
    VariantKey,
    {
      fit: WeibullFit;
      /** smoothed Nelson-Aalen hazard (annualised), ages 0..10 */
      hazard: HazardSeries;
      /** life-table annual death probability q(a) by integer age */
      life_table: { age: number; at_risk: number; deaths: number; q: number; q_lo: number; q_hi: number }[];
      weibull_hazard: { age: number[]; h: number[] };
      /** optional: constant annual hazard of the k=1 (exponential) fit = deaths / exposure-years */
      memoryless_h?: number;
    }
  >;
  robustness: { key: VariantKey; death_def: DeathDef; scope: Scope; k: number; k_ci: [number, number]; median_years: number | null; verdict: WeibullFit["verdict"] }[];
}

export interface CoxCovariate {
  name: string;
  label: string;
  beta: number;
  se: number;
  hr: number;
  hr_lo: number;
  hr_hi: number;
  p: number;
  /** column mean used for centering by lifelines */
  mean: number;
  ph_p?: number;
}

export interface CoxModel {
  key: VariantKey;
  tier: "universe" | "snapshots";
  n: number;
  deaths: number;
  covariates: CoxCovariate[];
  /** baseline survival S0(t) at covariate means (centered model) */
  baseline: { t: number[]; s0: number[] };
  concordance_train: number;
  validation: {
    train_cutoff: string;
    test_window: string;
    n_train: number;
    n_test: number;
    c_index: number;
    brier_3y: number | null;
    brier_3y_null: number | null;
    /** calibration: survival at `horizon` implied by pre-cutoff history vs observed in the test cohort */
    horizon?: number;
    s_train?: number;
    s_test_observed?: number | null;
    s_test_predicted_mean?: number;
    /** 1 = lowest predicted risk; observed share alive at the horizon */
    risk_quintiles?: { quintile: number; n: number; observed: number; predicted: number }[];
  } | null;
  /** How the client computes the covariate vector of a live coin (see web/src/lib/scoring.ts) */
  feature_notes: Record<string, string>;
  /** platform groups used for one-hot encoding (reference group omitted) */
  platform_groups: string[];
  reference_platform: string;
  /** listing-boom index lookup for the client (month -> value) in universe tier */
  boom_index?: Record<string, number>;
  /** web addition (optional, snapshots tier): cycle ratio c(t) by month "YYYY-MM" for birth_euphoria/birth_winter/birth_c */
  cycle_c?: Record<string, number>;
}

export interface CohortHeatmap {
  variants: Record<
    VariantKey,
    {
      ages: number[]; // 1..10
      rows: {
        year: number;
        n: number;
        regime?: string;
        boom_index?: number;
        retention: (number | null)[]; // KM survival at +1..+10y, null = not yet observable
        deaths: number;
      }[];
    }
  >;
}

export interface MigrationMatrix {
  states: string[];
  p1: number[][];
  p1_lo: number[][];
  p1_hi: number[][];
  n1: number[][];
  p3_emp: number[][];
  p3_markov: number[][];
  memory_gap: number[][];
  frobenius: number;
  diag_gap: number[];
  comeback_rate: number;
  comeback_n: number;
  comeback_ci: [number, number];
  pairs_1y: number;
  pairs_3y: number;
}

export interface PreDelisting {
  /** snapshots tier only */
  event_study?: {
    tau_weeks: number[];
    pairs_median: number[];
    pairs_p25: number[];
    pairs_p75: number[];
    turnover_median: number[];
    control_pairs_median: number[];
    n_dead: number;
    n_control: number;
    lead_time_weeks_median: number | null;
  };
  /** universe tier: what a coin looks like on its last recorded quote before going inactive */
  death_profile: {
    n: number;
    pairs_median: number | null;
    pairs_share_le1: number | null;
    volume_median: number | null;
    volume_share_lt_1k: number | null;
    mcap_median: number | null;
    last_rank_median: number | null;
  };
  /** active coins that already match the death profile */
  watchlist: {
    id: number;
    name: string;
    symbol: string;
    rank: number | null;
    pairs: number | null;
    volume_24h: number | null;
    market_cap: number | null;
    age_years: number | null;
    drawdown?: number | null;
    score: number;
  }[];
  watchlist_counts: { active_total: number; zombie_profile: number; pairs_le1: number; volume_lt_1k: number };
}

export interface SurvivorshipBacktest {
  starts: number[];
  weightings: ("equal" | "cap")[];
  series: Record<
    string /* `${start}|${weighting}` */,
    {
      dates: string[];
      honest_liquidation: number[];
      honest_zero: number[];
      lookahead: number[];
      cagr: { honest_liquidation: number; honest_zero: number; lookahead: number };
      premium_pp: number;
    }
  >;
  by_year: { year: number; honest_liquidation: number; honest_zero: number; lookahead: number; dead_in_year: string[] }[];
}

export interface BumpChart {
  dates: string[];
  regimes: { start: string; end: string; regime: "Euphoria" | "Transition" | "Winter" }[];
  coins: {
    id: number;
    name: string;
    symbol: string;
    ranks: (number | null)[];
    status: "alive" | "dead" | "exited";
    death_date: string | null;
    cause: string | null;
  }[];
}

export type CauseTag = "migration" | "exploit_collapse" | "liquidity_dryup" | "silent_delisting" | "untracked";

export interface GraveyardIndex {
  /** columnar storage: index i across all arrays describes one coin */
  columns: ["id", "name", "symbol", "slug", "birth", "death", "life_years", "cause", "platform", "category", "last_pairs", "last_volume", "last_mcap", "last_rank", "peak_rank", "notice"];
  rows: [
    number,
    string,
    string,
    string,
    string | null,
    string | null,
    number | null,
    CauseTag,
    string | null,
    string | null,
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
    string | null,
  ][];
  counts: Record<CauseTag, number>;
  by_year: { year: number; deaths: number; births: number }[];
}

export interface KnnDeadTwins {
  tier: "universe" | "snapshots";
  features: string[];
  labels: string[];
  weights: number[];
  center: number[];
  scale: number[];
  /** each point: a dead coin observed at age `a` (years) with standardized feature vector `x`,
   *  `rem` = years it lived after that observation, `d` = death date */
  points: { id: number; n: string; s: string; a: number; rem: number; d: string; x: number[] }[];
}

export interface CoinDirectory {
  columns: ["id", "name", "symbol", "slug", "rank", "is_active"];
  rows: [number, string, string, string, number | null, 0 | 1][];
}

export interface ProvenanceManifest {
  generated_at: string;
  mode: "keyless" | "startup";
  endpoints: {
    method: string;
    path: string;
    mode: string;
    calls: number;
    credits: number;
    first_ts: string | null;
    last_ts: string | null;
    purpose: string;
    tier: "universe" | "snapshots" | "live";
  }[];
  proofs: { file: string; endpoint: string; params: Record<string, unknown>; sha256: string; status_timestamp: string | null; credit_count: number | null; bytes: number }[];
  totals: { calls: number; credits: number; errors: Record<string, number> };
  verify: { tests_passed: number | null; manifest_ok: boolean | null; at: string | null };
}

/** Live keyless proxy responses (web/src/app/api/cmc/*) */
export interface LiveTicker {
  source: "live" | "cached_snapshot";
  timestamp: string;
  active_cryptocurrencies: number | null;
  total_cryptocurrencies: number | null;
  active_market_pairs: number | null;
  total_market_cap: number | null;
  total_volume_24h: number | null;
  past_24h_incremental_crypto_number: number | null;
  past_7d_incremental_crypto_number: number | null;
  past_30d_incremental_crypto_number: number | null;
  credit_count: number | null;
  elapsed: number | null;
}

export interface LiveCoin {
  source: "live" | "cached_snapshot" | "error";
  id: number;
  name: string;
  symbol: string;
  slug: string;
  category: "coin" | "token" | null;
  is_active: boolean;
  cmc_rank: number | null;
  num_market_pairs: number | null;
  date_added: string | null;
  date_launched: string | null;
  first_historical_data?: string | null;
  platform: { id: number; name: string } | null;
  tags: string[];
  infinite_supply: boolean | null;
  notice: string | null;
  logo: string | null;
  usd: { price: number | null; market_cap: number | null; volume_24h: number | null; percent_change_24h: number | null; percent_change_7d: number | null };
  last_updated: string | null;
  status: { timestamp: string | null; elapsed: number | null; credit_count: number | null }[];
  error?: string;
  /** web addition: raw keyless payload excerpts for the "Inspect Raw Keyless JSON" button */
  raw?: { quotes?: unknown; info?: unknown };
}

/* ------------------------------------------------------------------ web additions */

/**
 * OPTIONAL bundle coin_features.json (web addition): offline feature rows for active coins so the
 * certificate / portfolio can score without a live call (live data only refreshes them).
 * category: "coin" | "token" | null; platform: raw CMC platform name or null for native coins.
 */
export interface CoinFeatures {
  columns: ["id", "birth", "category", "platform", "infinite_supply", "mineable", "rank", "pairs", "volume_24h", "market_cap"];
  rows: [number, string | null, string | null, string | null, 0 | 1 | null, 0 | 1 | null, number | null, number | null, number | null, number | null][];
  as_of: string;
}

/** /api/cmc/coins?ids=1,1027 (batch live lookup for the portfolio builder) */
export interface LiveCoins {
  source: "live" | "cached_snapshot" | "error";
  coins: LiveCoin[];
  missing: number[];
}

/** /api/cmc/death-delta */
export interface DeathDelta {
  source: "live" | "cached_snapshot";
  checked_at: string;
  freeze_date: string | null;
  inactive_at_freeze: number | null;
  inactive_now: number | null;
  delta_inactive: number | null;
  watchlist_checked: number;
  newly_inactive: { id: number; name: string; symbol: string; num_market_pairs: number | null; is_active: boolean; last_updated: string | null }[];
  status: { endpoint: string; timestamp: string | null; credit_count: number | null; http_status: number; error_code: string }[];
  note?: string;
}
