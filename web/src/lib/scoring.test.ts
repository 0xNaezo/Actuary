import { describe, expect, it } from "vitest";
import type { CoxModel, KnnDeadTwins, LiveCoin } from "./types";
import {
  ageYears,
  baselineAt,
  birthDate,
  conditionalSurvival,
  findDeadTwins,
  linearPredictor,
  platformGroup,
  portfolioQuote,
  queryVector,
  rawFeature,
  scoreCoin,
  stepAt,
  tailHazard,
  weightedDistance,
} from "./scoring";

function coin(p: Partial<LiveCoin> = {}): LiveCoin {
  return {
    source: "live",
    id: 1,
    name: "Test",
    symbol: "TST",
    slug: "test",
    category: "token",
    is_active: true,
    cmc_rank: 100,
    num_market_pairs: 9,
    date_added: "2020-01-01T00:00:00.000Z",
    date_launched: null,
    first_historical_data: null,
    platform: { id: 1027, name: "Ethereum" },
    tags: [],
    infinite_supply: false,
    notice: null,
    logo: null,
    usd: { price: 1, market_cap: 1_000_000, volume_24h: 10_000, percent_change_24h: 0, percent_change_7d: 0 },
    last_updated: null,
    status: [],
    ...p,
  };
}

function cox(p: Partial<CoxModel> = {}): CoxModel {
  return {
    key: "all|hard|m1|s1",
    tier: "universe",
    n: 100,
    deaths: 50,
    covariates: [],
    baseline: { t: [1, 2, 3, 4], s0: [0.9, 0.8, 0.6, 0.5] },
    concordance_train: 0.7,
    validation: null,
    feature_notes: {},
    platform_groups: ["Ethereum", "BNB", "Other"],
    reference_platform: "Native",
    ...p,
  };
}

const cov = (name: string, beta: number, mean: number) => ({ name, label: name, beta, se: 0.1, hr: Math.exp(beta), hr_lo: 0, hr_hi: 0, p: 0.01, mean });

describe("stepAt", () => {
  const t = [1, 2, 3];
  const s = [0.9, 0.7, 0.4];
  it("is 1 before the first event", () => expect(stepAt(t, s, 0.5)).toBe(1));
  it("is right-continuous at event times", () => {
    expect(stepAt(t, s, 1)).toBe(0.9);
    expect(stepAt(t, s, 1.999)).toBe(0.9);
    expect(stepAt(t, s, 2)).toBe(0.7);
  });
  it("holds the last value", () => expect(stepAt(t, s, 99)).toBe(0.4));
  it("handles an empty curve", () => expect(stepAt([], [], 3)).toBe(1));
});

describe("baselineAt", () => {
  const m = cox();
  it("does not extrapolate inside the horizon", () => expect(baselineAt(m, 2.5)).toEqual({ s0: 0.8, extrapolated: false }));
  it("continues the baseline's own trailing hazard past the horizon and flags it", () => {
    // window = min(4, tmax - t0) = 3 years: h = -ln(S0(4) / S0(1)) / 3 = ln(0.9 / 0.5) / 3
    const h = Math.log(0.9 / 0.5) / 3;
    expect(tailHazard(m)).toBeCloseTo(h, 12);
    const r = baselineAt(m, 6);
    expect(r.extrapolated).toBe(true);
    expect(r.s0).toBeCloseTo(0.5 * Math.exp(-h * 2), 12);
  });
  it("is continuous at the horizon", () => {
    expect(baselineAt(m, 4).s0).toBe(0.5);
    expect(baselineAt(m, 4 + 1e-9).s0).toBeCloseTo(0.5, 6);
  });
  it("holds flat when the curve shows no deaths in the window", () => {
    const flat = cox({ baseline: { t: [1, 2, 3, 4], s0: [0.5, 0.5, 0.5, 0.5] } });
    expect(baselineAt(flat, 10)).toEqual({ s0: 0.5, extrapolated: true });
  });
  it("matches the real model's late-life rate, not the population Weibull", () => {
    // ages 10 -> 14 of the shipped model: S0 0.0375 -> 0.0214, about 0.14 deaths per year
    const real = cox({ baseline: { t: [0, 10, 13, 14], s0: [1, 0.037549, 0.021418, 0.021418] } });
    expect(tailHazard(real)).toBeCloseTo(Math.log(0.037549 / 0.021418) / 4, 10);
  });
});

describe("conditionalSurvival", () => {
  const m = cox();
  it("equals the baseline ratio at lp = 0", () => {
    const [q1] = conditionalSurvival(m, 1, 0, [1]);
    expect(q1.p).toBeCloseTo(0.8 / 0.9, 12);
  });
  it("raises the ratio to exp(lp)", () => {
    const [q] = conditionalSurvival(m, 1, Math.log(2), [2]);
    expect(q.p).toBeCloseTo(Math.pow(0.6 / 0.9, 2), 12);
  });
  it("is monotone non-increasing in the horizon and bounded", () => {
    const qs = conditionalSurvival(m, 0, 0.3, [0, 1, 2, 3, 5]);
    for (let i = 1; i < qs.length; i++) expect(qs[i].p).toBeLessThanOrEqual(qs[i - 1].p + 1e-12);
    for (const q of qs) {
      expect(q.p).toBeGreaterThanOrEqual(0);
      expect(q.p).toBeLessThanOrEqual(1);
    }
    expect(qs[4].extrapolated).toBe(true);
  });
});

describe("features", () => {
  it("birth is the CMC listing date, like the pipeline", () => {
    const b = birthDate({ date_added: "2021-05-01", date_launched: "2020-03-01", first_historical_data: "2020-06-01" });
    expect(b?.toISOString().slice(0, 10)).toBe("2021-05-01");
    expect(birthDate({ date_added: null, date_launched: "2020-03-01", first_historical_data: "2020-06-01" })?.toISOString().slice(0, 10)).toBe("2020-06-01");
    expect(ageYears({ date_added: null, date_launched: null })).toBeNull();
    expect(ageYears({ date_added: "2020-01-01T00:00:00Z", date_launched: null }, new Date("2022-01-01T12:00:00Z"))).toBeCloseTo(2.0, 2);
  });
  it("computes the universe boom/lull covariates from the boom index", () => {
    const coin = { date_added: "2021-05-10T00:00:00Z", tags: [], usd: { volume_24h: null, market_cap: null } } as unknown as Parameters<typeof rawFeature>[1];
    const ctx = { boomIndex: { "2021-05": 0.95, "2019-02": 0.3 } };
    expect(rawFeature("boom_birth", coin, ctx)).toBe(1);
    expect(rawFeature("lull_birth", coin, ctx)).toBe(0);
    expect(rawFeature("boom_birth", coin, {})).toBeNull();
  });
  it("maps platforms to model groups", () => {
    expect(platformGroup("BNB Smart Chain (BEP20)", "token")).toBe("BNB");
    expect(platformGroup("BNB Beacon Chain (BEP2)", "token")).toBe("BNB");
    expect(platformGroup("Binance Smart Chain", "token")).toBe("Other");
    expect(platformGroup("Ethereum", "coin")).toBe("Native");
    expect(platformGroup(null, "token")).toBe("Native");
    expect(platformGroup("Polygon", "token", ["Ethereum", "Other"])).toBe("Other");
    expect(platformGroup("Arbitrum", "token", ["Arbitrum", "Other"])).toBe("Arbitrum");
    expect(platformGroup("Ethereum", "token", ["BNB", "Other"], "Ethereum")).toBe("Ethereum");
  });
  it("computes raw features", () => {
    const c = coin();
    expect(rawFeature("is_token", c)).toBe(1);
    expect(rawFeature("platform_Ethereum", c, { platformGroups: ["Ethereum", "BNB"] })).toBe(1);
    expect(rawFeature("platform_BNB", c, { platformGroups: ["Ethereum", "BNB"] })).toBe(0);
    expect(rawFeature("log_rank", c)).toBeCloseTo(Math.log(100));
    expect(rawFeature("log_pairs_entry", c)).toBeCloseTo(Math.log1p(9));
    expect(rawFeature("log_turnover", c)).toBeCloseTo(Math.log(1e-6 + 0.01));
    expect(rawFeature("is_mineable", coin({ tags: ["mineable"] }))).toBe(1);
    expect(rawFeature("infinite_supply", coin({ infinite_supply: null }))).toBeNull();
    expect(rawFeature("log_rank", coin({ cmc_rank: null }))).toBeNull();
    expect(rawFeature("unknown_feature", c)).toBeNull();
    expect(rawFeature("birth_euphoria", c, { cycleC: { "2020-01": 0.95 } })).toBe(1);
    expect(rawFeature("birth_winter", c, { cycleC: { "2020-01": 0.4 } })).toBe(1);
    expect(rawFeature("boom_index", c, { boomIndex: { "2020-01": 1.7 } })).toBe(1.7);
  });
  it("imputes the mean (zero contribution) for missing inputs", () => {
    const m = cox({ covariates: [cov("log_rank", 0.5, 3), cov("infinite_supply", 0.2, 0.3)] });
    const { lp, parts } = linearPredictor(m, coin({ cmc_rank: null, infinite_supply: true }));
    expect(parts[0].imputed).toBe(true);
    expect(parts[0].contribution).toBe(0);
    expect(lp).toBeCloseTo(0.2 * (1 - 0.3), 12);
  });
  it("scores a coin end to end", () => {
    const m = cox({ covariates: [cov("is_token", 0.3, 0.5)] });
    const s = scoreCoin(m, coin(), new Date("2021-01-01T00:00:00Z"));
    expect(s.age).toBeCloseTo(1.0, 1);
    expect(s.tmax).toBe(4);
    expect(s.beyondArchive).toBe(false);
    expect(s.hr).toBeCloseTo(Math.exp(0.15), 10);
    expect(s.quotes.map((q) => q.horizon)).toEqual([1, 3, 5]);
    expect(s.path[0].p).toBeCloseTo(1, 12);
  });
});

describe("dead twins", () => {
  const knn = (tier: KnnDeadTwins["tier"]): KnnDeadTwins => ({
    tier,
    features: ["log_rank", "is_token"],
    labels: ["rank", "token"],
    weights: [1, 1],
    center: [Math.log(100), 0.5],
    scale: [1, 0.5],
    points: [
      { id: 10, n: "Near", s: "NR", a: 2, rem: 3, d: "2023-01-01", x: [0.1, 1] },
      { id: 11, n: "Far", s: "FR", a: 2.1, rem: 1, d: "2022-01-01", x: [3, -1] },
      { id: 12, n: "Young", s: "YG", a: 0.2, rem: 0.5, d: "2019-01-01", x: [0, 1] },
      { id: 10, n: "Near", s: "NR", a: 2.05, rem: 2.9, d: "2023-01-01", x: [0.12, 1] },
    ],
  });
  it("weightedDistance is Euclidean with weights", () => expect(weightedDistance([0, 0], [3, 4], [1, 1])).toBe(5));
  it("standardises the query vector", () => {
    const { z, imputed } = queryVector(knn("snapshots"), coin(), null);
    expect(z[0]).toBeCloseTo(0, 12);
    expect(z[1]).toBeCloseTo(1, 12);
    expect(imputed).toEqual([]);
  });
  it("snapshots tier: matches by age window, nearest first, unique ids", () => {
    const tw = findDeadTwins(knn("snapshots"), [0, 1], 2, 3);
    expect(tw.map((t) => t.id)).toEqual([10, 11]);
    expect(tw[0].similarity).toBeGreaterThan(tw[1].similarity);
    expect(tw[0].remaining).toBe(3);
  });
  it("universe tier: only coins that outlived the current age", () => {
    const tw = findDeadTwins(knn("universe"), [0, 1], 2, 3);
    expect(tw.map((t) => t.id)).toEqual([10]);
    expect(tw[0].remaining).toBeCloseTo(1, 12);
  });
});

describe("portfolioQuote", () => {
  const pos = [
    { id: 1, name: "A", symbol: "A", weight: 3, p1: 0.9, p3: 0.8, p5: 0.7 },
    { id: 2, name: "B", symbol: "B", weight: 1, p1: 0.5, p3: 0.4, p5: 0.2 },
  ];
  it("computes weighted survival, survivors and P(lose at least one)", () => {
    const q = portfolioQuote(pos);
    expect(q.weights).toEqual([0.75, 0.25]);
    expect(q.expectedSurvivingWeight[5]).toBeCloseTo(0.75 * 0.7 + 0.25 * 0.2, 12);
    expect(q.expectedSurvivors[3]).toBeCloseTo(1.2, 12);
    expect(q.pLoseAtLeastOne[5]).toBeCloseTo(1 - 0.7 * 0.2, 12);
    expect(q.netMortalityRate).toBeCloseTo(0.75 * 0.1 + 0.25 * 0.5, 12);
    expect(q.weakest?.id).toBe(2);
  });
  it("handles an empty portfolio", () => {
    const q = portfolioQuote([]);
    expect(q.expectedSurvivors[5]).toBe(0);
    expect(q.pLoseAtLeastOne[5]).toBe(0);
    expect(q.weakest).toBeNull();
  });
});

describe("beyond the archive", () => {
  it("flags coins older than the baseline and still scores their relative risk", () => {
    const m = cox({ covariates: [cov("is_token", 0.3, 0.5)] });
    const s = scoreCoin(m, coin({ date_added: "2010-07-13T00:00:00Z" }), new Date("2026-12-06T00:00:00Z"));
    expect(s.beyondArchive).toBe(true);
    expect(s.hr).toBeCloseTo(Math.exp(0.15), 10);
  });
});
