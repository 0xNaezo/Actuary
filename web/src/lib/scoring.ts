/**
 * Client-side actuarial scoring.
 *  - Cox PH conditional survival: P(survive Δ | age a) = (S0(a+Δ)/S0(a))^exp(Σ β_j (x_j − mean_j))
 *  - "Dead twins": weighted k-NN over standardized feature vectors of dead coins.
 *  - Portfolio quote: joint survival of a basket, assuming independent deaths.
 * Pure functions: shared by the certificate page, the portfolio builder and the OG image route.
 */
import type { CoxModel, KnnDeadTwins, LiveCoin } from "./types";

/**
 * Must stay identical to PLATFORM_GROUPS in pipeline/src/actuary/transform/build_warehouse.py:
 * the model was trained with exactly this mapping, and any other name falls into "Other".
 */
export const PLATFORM_ALIASES: Record<string, string> = {
  ethereum: "Ethereum",
  "bnb smart chain (bep20)": "BNB",
  "bnb beacon chain (bep2)": "BNB",
  bnb: "BNB",
  solana: "Solana",
  base: "Base",
};

/** Map a raw CMC platform name to the model's platform group. */
export function platformGroup(name: string | null | undefined, category?: string | null, groups?: string[], reference?: string | null): string {
  if (category === "coin" || !name) return "Native";
  const g = PLATFORM_ALIASES[name.trim().toLowerCase()] ?? name.trim();
  // the model's own groups win (one-hot columns + the omitted reference group)
  if (groups && groups.length) return groups.includes(g) || g === reference ? g : "Other";
  return ["Ethereum", "BNB", "Solana", "Base", "Native"].includes(g) ? g : "Other";
}

function toDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isFinite(d.getTime()) ? d : null;
}

/**
 * Birth = CMC listing date (date_added), as in the pipeline (build_warehouse.py), so a live coin's age
 * is on the same clock as the survival model; fallback first_historical_data, then date_launched.
 */
export function birthDate(coin: Pick<LiveCoin, "date_added" | "date_launched"> & { first_historical_data?: string | null }): Date | null {
  return toDate(coin.date_added) ?? toDate(coin.first_historical_data ?? null) ?? toDate(coin.date_launched);
}

export function ageYears(coin: Parameters<typeof birthDate>[0], asOf: Date = new Date()): number | null {
  const b = birthDate(coin);
  if (!b) return null;
  return Math.max(0, (asOf.getTime() - b.getTime()) / (365.25 * 86400000));
}

function median(xs: number[]): number | null {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export interface FeatureContext {
  boomIndex?: Record<string, number>;
  cycleC?: Record<string, number>;
  platformGroups?: string[];
  referencePlatform?: string | null;
  asOf?: Date;
}

/**
 * Raw (unstandardized) value of a named feature for a live coin. Returns null when the coin does
 * not carry the information; callers then use the model mean (a neutral contribution) and flag it.
 * Supported names (shared contract with pipeline/src/actuary/analytics/cox_vintage.py & dead_twins.py):
 *   is_token, platform_<Group>, infinite_supply, is_mineable, boom_index|birth_boom, boom_birth, lull_birth, birth_year,
 *   has_notice, log_entry_rank|log_rank, log_pairs_entry|log_pairs, log_turnover_entry|log_turnover,
 *   log_mcap, birth_euphoria, birth_winter, birth_c, age_years
 */
export function rawFeature(name: string, coin: LiveCoin, ctx: FeatureContext = {}): number | null {
  const birth = birthDate(coin);
  const month = birth ? birth.toISOString().slice(0, 7) : null;
  const pg = platformGroup(coin.platform?.name ?? null, coin.category, ctx.platformGroups, ctx.referencePlatform);
  const rank = coin.cmc_rank;
  const pairs = coin.num_market_pairs;
  const vol = coin.usd.volume_24h;
  const mcap = coin.usd.market_cap;
  if (name.startsWith("platform_")) return pg === name.slice("platform_".length) ? 1 : 0;
  switch (name) {
    case "is_token":
      return coin.category === "token" ? 1 : coin.category === "coin" ? 0 : coin.platform ? 1 : 0;
    case "infinite_supply":
      return coin.infinite_supply === null ? null : coin.infinite_supply ? 1 : 0;
    case "is_mineable":
      return coin.tags.includes("mineable") ? 1 : 0;
    case "has_notice":
      return coin.notice && coin.notice.trim().length ? 1 : 0;
    case "boom_birth":
    case "lull_birth": {
      // universe Cox covariates: listing month at a boom peak (index >= 0.9) / in a lull (<= 0.5)
      if (!ctx.boomIndex || !month || !(month in ctx.boomIndex)) return null;
      const b = ctx.boomIndex[month];
      return name === "boom_birth" ? (b >= 0.9 ? 1 : 0) : b <= 0.5 ? 1 : 0;
    }
    case "boom_index":
    case "birth_boom": {
      if (!ctx.boomIndex) return null;
      if (month && month in ctx.boomIndex) return ctx.boomIndex[month];
      return median(Object.values(ctx.boomIndex));
    }
    case "birth_year":
      return birth ? birth.getUTCFullYear() + birth.getUTCMonth() / 12 : null;
    case "age_years":
      return ageYears(coin, ctx.asOf);
    case "log_entry_rank":
    case "log_rank":
      return rank && rank > 0 ? Math.log(rank) : null;
    case "log_pairs_entry":
    case "log_pairs":
      return pairs !== null && pairs >= 0 ? Math.log1p(pairs) : null;
    case "log_turnover_entry":
    case "log_turnover":
      return vol !== null && mcap && mcap > 0 ? Math.min(3, Math.max(-14, Math.log(1e-6 + vol / mcap))) : null;
    case "log_mcap":
      return mcap !== null && mcap >= 0 ? Math.log1p(mcap) : null;
    case "birth_c":
      return month && ctx.cycleC && month in ctx.cycleC ? ctx.cycleC[month] : null;
    case "birth_euphoria": {
      const c = month && ctx.cycleC ? ctx.cycleC[month] : undefined;
      return c === undefined ? null : c >= 0.9 ? 1 : 0;
    }
    case "birth_winter": {
      const c = month && ctx.cycleC ? ctx.cycleC[month] : undefined;
      return c === undefined ? null : c <= 0.5 ? 1 : 0;
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ baseline survival */
/** Right-continuous step function lookup on a baseline curve. */
export function stepAt(t: number[], s: number[], x: number): number {
  if (!t.length) return 1;
  if (x < t[0]) return 1;
  let lo = 0;
  let hi = t.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t[mid] <= x) lo = mid;
    else hi = mid - 1;
  }
  return s[lo];
}

export interface BaselineEval {
  s0: number;
  extrapolated: boolean;
}

/** Years of baseline used to estimate the tail hazard beyond the observed horizon. */
export const TAIL_WINDOW_YEARS = 4;

/** Last time on the baseline curve: the oldest age the archive has observed. */
export function baselineHorizon(cox: Pick<CoxModel, "baseline">): number {
  const T = cox.baseline.t;
  return T.length ? T[T.length - 1] : 0;
}

/**
 * Constant hazard the baseline itself shows over its last TAIL_WINDOW_YEARS:
 * h = -ln(S0(tmax) / S0(tmax - w)) / w. It continues the model's own late-life mortality instead of
 * borrowing the whole-population Weibull, whose hazard at old ages is about twice as high.
 */
export function tailHazard(cox: Pick<CoxModel, "baseline">): number {
  const T = cox.baseline.t;
  const S = cox.baseline.s0;
  if (T.length < 2) return 0;
  const tmax = T[T.length - 1];
  const w = Math.min(TAIL_WINDOW_YEARS, tmax - T[0]);
  if (!(w > 0)) return 0;
  const sEnd = S[S.length - 1];
  const sStart = stepAt(T, S, tmax - w);
  if (!(sEnd > 0) || !(sStart > 0)) return 0;
  return Math.max(0, -Math.log(sEnd / sStart) / w);
}

/** S0(t); beyond the observed horizon the baseline's trailing hazard is continued and the value is flagged. */
export function baselineAt(cox: Pick<CoxModel, "baseline">, t: number): BaselineEval {
  const T = cox.baseline.t;
  const S = cox.baseline.s0;
  const tmax = baselineHorizon(cox);
  if (t <= tmax || !T.length) return { s0: Math.max(0, Math.min(1, stepAt(T, S, t))), extrapolated: false };
  const sEnd = S[S.length - 1];
  return { s0: Math.max(0, sEnd * Math.exp(-tailHazard(cox) * (t - tmax))), extrapolated: true };
}

export interface CovariateContribution {
  name: string;
  label: string;
  x: number;
  mean: number;
  beta: number;
  /** β(x − mean): positive raises hazard */
  contribution: number;
  imputed: boolean;
}

export function linearPredictor(cox: CoxModel, coin: LiveCoin, ctx: FeatureContext = {}): { lp: number; parts: CovariateContribution[] } {
  const fctx: FeatureContext = {
    boomIndex: ctx.boomIndex ?? cox.boom_index,
    cycleC: ctx.cycleC ?? cox.cycle_c,
    platformGroups: ctx.platformGroups ?? cox.platform_groups,
    referencePlatform: ctx.referencePlatform ?? cox.reference_platform,
    asOf: ctx.asOf,
  };
  const parts: CovariateContribution[] = cox.covariates.map((c) => {
    const raw = rawFeature(c.name, coin, fctx);
    const imputed = raw === null || !Number.isFinite(raw);
    const x = imputed ? c.mean : (raw as number);
    return { name: c.name, label: c.label, x, mean: c.mean, beta: c.beta, contribution: c.beta * (x - c.mean), imputed };
  });
  return { lp: parts.reduce((a, p) => a + p.contribution, 0), parts };
}

export interface SurvivalQuote {
  horizon: number;
  p: number;
  extrapolated: boolean;
}

/** Conditional survival over horizons for a coin of age a with linear predictor lp. */
export function conditionalSurvival(
  cox: CoxModel,
  age: number,
  lp: number,
  horizons: number[] = [1, 3, 5],
): SurvivalQuote[] {
  const sa = baselineAt(cox, age);
  const hr = Math.exp(lp);
  return horizons.map((h) => {
    const sb = baselineAt(cox, age + h);
    const ratio = sa.s0 > 1e-12 ? Math.min(1, sb.s0 / sa.s0) : sb.s0 > 0 ? 1 : 0;
    return { horizon: h, p: Math.max(0, Math.min(1, Math.pow(ratio, hr))), extrapolated: sa.extrapolated || sb.extrapolated };
  });
}

/** Conditional survival curve for the certificate sparkline (0..maxH years ahead). */
export function survivalPath(cox: CoxModel, age: number, lp: number, maxH = 5, step = 0.25) {
  const out: { t: number; p: number; extrapolated: boolean }[] = [];
  for (let h = 0; h <= maxH + 1e-9; h += step) {
    const q = conditionalSurvival(cox, age, lp, [h])[0];
    out.push({ t: h, p: q.p, extrapolated: q.extrapolated });
  }
  return out;
}

export interface CoinScore {
  age: number | null;
  lp: number;
  hr: number;
  parts: CovariateContribution[];
  quotes: SurvivalQuote[];
  path: { t: number; p: number; extrapolated: boolean }[];
  ageUnknown: boolean;
  /** Oldest age the archive has observed (end of the baseline curve). */
  tmax: number;
  /** The coin is already older than tmax: no odds are quoted, only its relative risk. */
  beyondArchive: boolean;
}

export function scoreCoin(cox: CoxModel, coin: LiveCoin, asOf: Date = new Date()): CoinScore {
  const a0 = ageYears(coin, asOf);
  const age = a0 ?? 0;
  const { lp, parts } = linearPredictor(cox, coin, { asOf });
  const tmax = baselineHorizon(cox);
  return {
    age: a0,
    lp,
    hr: Math.exp(lp),
    parts,
    quotes: conditionalSurvival(cox, age, lp, [1, 3, 5]),
    path: survivalPath(cox, age, lp, 5, 0.25),
    ageUnknown: a0 === null,
    tmax,
    beyondArchive: a0 !== null && tmax > 0 && a0 >= tmax,
  };
}

/* ------------------------------------------------------------------ dead twins */
export interface Twin {
  id: number;
  name: string;
  symbol: string;
  ageAtObs: number;
  remaining: number;
  deathDate: string;
  distance: number;
  similarity: number;
}

export function queryVector(knn: KnnDeadTwins, coin: LiveCoin, cox: CoxModel | null, asOf: Date = new Date()): { z: number[]; imputed: string[] } {
  const ctx: FeatureContext = { boomIndex: cox?.boom_index, platformGroups: cox?.platform_groups, referencePlatform: cox?.reference_platform, cycleC: cox?.cycle_c, asOf };
  const imputed: string[] = [];
  const z = knn.features.map((f, i) => {
    const raw = rawFeature(f, coin, ctx);
    if (raw === null || !Number.isFinite(raw)) {
      imputed.push(f);
      return 0; // standardized center
    }
    const sc = knn.scale[i] || 1;
    return (raw - knn.center[i]) / sc;
  });
  return { z, imputed };
}

export function weightedDistance(a: number[], b: number[], w: number[]): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    d += (w[i] ?? 1) * diff * diff;
  }
  return Math.sqrt(d);
}

export function findDeadTwins(knn: KnnDeadTwins, z: number[], age: number, k = 3): Twin[] {
  const tol = Math.max(0.2 * age, 0.25);
  const cands = knn.points.filter((p) => (knn.tier === "universe" ? p.rem > age : Math.abs(p.a - age) <= tol));
  const scored = cands
    .map((p) => ({ p, d: weightedDistance(z, p.x, knn.weights) }))
    .sort((x, y) => x.d - y.d || x.p.id - y.p.id);
  const seen = new Set<number>();
  const out: Twin[] = [];
  for (const { p, d } of scored) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push({
      id: p.id,
      name: p.n,
      symbol: p.s,
      ageAtObs: knn.tier === "universe" ? age : p.a,
      remaining: knn.tier === "universe" ? Math.max(0, p.rem - age) : p.rem,
      deathDate: p.d,
      distance: d,
      similarity: 1 / (1 + d),
    });
    if (out.length >= k) break;
  }
  return out;
}

/* ------------------------------------------------------------------ portfolio */
export interface Position {
  id: number;
  name: string;
  symbol: string;
  weight: number;
  p1: number;
  p3: number;
  p5: number;
}

export interface PortfolioQuote {
  weights: number[];
  expectedSurvivingWeight: Record<1 | 3 | 5, number>;
  expectedSurvivors: Record<1 | 3 | 5, number>;
  pLoseAtLeastOne: Record<1 | 3 | 5, number>;
  netMortalityRate: number;
  weakest: Position | null;
}

export function portfolioQuote(positions: Position[]): PortfolioQuote {
  const total = positions.reduce((a, p) => a + Math.max(0, p.weight), 0);
  const w = positions.map((p) => (total > 0 ? Math.max(0, p.weight) / total : 0));
  const H = [1, 3, 5] as const;
  const get = (p: Position, h: 1 | 3 | 5) => (h === 1 ? p.p1 : h === 3 ? p.p3 : p.p5);
  const esw = {} as Record<1 | 3 | 5, number>;
  const es = {} as Record<1 | 3 | 5, number>;
  const pl = {} as Record<1 | 3 | 5, number>;
  for (const h of H) {
    esw[h] = positions.reduce((a, p, i) => a + w[i] * get(p, h), 0);
    es[h] = positions.reduce((a, p) => a + get(p, h), 0);
    pl[h] = 1 - positions.reduce((a, p) => a * get(p, h), 1);
  }
  const weakest = positions.length ? positions.reduce((m, p) => (p.p5 < m.p5 ? p : m), positions[0]) : null;
  return {
    weights: w,
    expectedSurvivingWeight: esw,
    expectedSurvivors: es,
    pLoseAtLeastOne: pl,
    netMortalityRate: positions.reduce((a, p, i) => a + w[i] * (1 - p.p1), 0),
    weakest,
  };
}
