#!/usr/bin/env node
/**
 * SYNTHETIC fixture generator for local development and tests ONLY.
 * Writes clearly-labelled fake bundles to web/fixtures/data/ (never to public/data).
 * Every number produced here is simulated; summary.json carries "synthetic": true and the UI
 * shows a red "SYNTHETIC FIXTURE DATA" banner whenever it is loaded.
 *
 *   node scripts/make-fixtures.mjs            # -> fixtures/data
 *   ACTUARY_DATA_DIR=fixtures/data npm run dev
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "..", "fixtures", "data");
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- seeded RNG
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(42);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const randn = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

const FREEZE = new Date("2026-12-06T00:00:00Z");
const YEAR = 365.25 * 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// ---------------------------------------------------------------- synthetic universe
const PLATFORMS = ["Native", "Ethereum", "BNB", "Solana", "Base", "Other"];
const SYL = ["ka", "zo", "lum", "tri", "vex", "nar", "qua", "bit", "mon", "dex", "ora", "fin", "gal", "pix", "ryu", "sol", "tek", "vor"];
function fakeName(i) {
  const a = SYL[i % SYL.length];
  const b = SYL[(i * 7 + 3) % SYL.length];
  const c = SYL[(i * 13 + 5) % SYL.length];
  return { name: `${a[0].toUpperCase()}${a.slice(1)}${b}${i % 3 === 0 ? c : ""} (synthetic)`, symbol: `${a}${b}`.slice(0, 4).toUpperCase() + (i % 10) };
}

function sampleWeibull(k, lambda) {
  return lambda * Math.pow(-Math.log(1 - rnd()), 1 / k);
}

function makeCohort(n, k, lambda, idBase) {
  const coins = [];
  for (let i = 0; i < n; i++) {
    // more births in later years (listing booms 2017-18, 2021, 2024)
    let y = 2013.3 + Math.pow(rnd(), 0.6) * 13.5;
    if (rnd() < 0.15) y = 2017.6 + rnd() * 0.8;
    if (rnd() < 0.15) y = 2021.0 + rnd() * 1.0;
    const birth = new Date(Date.UTC(2013, 3, 28) + (y - 2013.32) * YEAR);
    if (birth > FREEZE) continue;
    const plat = pick(PLATFORMS);
    const boom = (y > 2017.6 && y < 2018.4) || (y > 2021 && y < 2022) ? 0.9 : 0.4 + rnd() * 0.3;
    const hr = Math.exp((plat === "Native" ? -0.4 : 0.15) + (boom > 0.8 ? 0.35 : 0) + 0.2 * randn());
    const life = sampleWeibull(k, lambda / Math.pow(hr, 1 / k));
    const maxObs = (FREEZE - birth) / YEAR;
    const dead = life < maxObs;
    const t = Math.max(1 / 365.25, dead ? life : maxObs);
    const nm = fakeName(idBase + i);
    coins.push({ id: idBase + i, ...nm, birth, t, dead, plat, boom, year: Math.floor(y) });
  }
  return coins;
}

// ---------------------------------------------------------------- KM machinery
function km(rows) {
  const sorted = [...rows].sort((a, b) => a.t - b.t);
  const times = [];
  let atRisk = sorted.length;
  let s = 1;
  let greenwood = 0;
  const out = { t: [0], s: [1], lo: [1], hi: [1], at_risk: [atRisk] };
  let i = 0;
  while (i < sorted.length) {
    const t = sorted[i].t;
    let d = 0;
    let c = 0;
    while (i < sorted.length && sorted[i].t === t) {
      if (sorted[i].dead) d++;
      else c++;
      i++;
    }
    if (d > 0) {
      s *= 1 - d / atRisk;
      if (atRisk - d > 0) greenwood += d / (atRisk * (atRisk - d));
      times.push(t);
      // log-log CI
      let lo = s;
      let hi = s;
      if (s > 0 && s < 1) {
        const se = Math.sqrt(greenwood) / Math.abs(Math.log(s));
        lo = Math.pow(s, Math.exp(1.96 * se));
        hi = Math.pow(s, Math.exp(-1.96 * se));
      }
      out.t.push(t);
      out.s.push(s);
      out.lo.push(lo);
      out.hi.push(hi);
      out.at_risk.push(atRisk);
    }
    atRisk -= d + c;
  }
  return out;
}
function downsample(c, maxPts = 120) {
  if (c.t.length <= maxPts) return roundCurve(c);
  const idx = new Set([0, c.t.length - 1]);
  for (let j = 0; j < maxPts; j++) idx.add(Math.round((j * (c.t.length - 1)) / (maxPts - 1)));
  const keep = [...idx].sort((a, b) => a - b);
  return roundCurve({ t: keep.map((i) => c.t[i]), s: keep.map((i) => c.s[i]), lo: keep.map((i) => c.lo[i]), hi: keep.map((i) => c.hi[i]), at_risk: keep.map((i) => c.at_risk[i]) });
}
function roundCurve(c) {
  return { t: c.t.map(r4), s: c.s.map(r4), lo: c.lo.map(r4), hi: c.hi.map(r4), at_risk: c.at_risk };
}
function sAt(c, x) {
  let v = 1;
  for (let i = 0; i < c.t.length; i++) if (c.t[i] <= x) v = c.s[i];
  return v;
}
function medianOf(c) {
  for (let i = 0; i < c.t.length; i++) if (c.s[i] <= 0.5) return r4(c.t[i]);
  return null;
}
function rmst(c, tau) {
  let area = 0;
  for (let i = 0; i < c.t.length; i++) {
    const t0 = c.t[i];
    const t1 = i + 1 < c.t.length ? Math.min(c.t[i + 1], tau) : tau;
    if (t0 >= tau) break;
    area += c.s[i] * Math.max(0, t1 - t0);
  }
  return r4(area);
}

// ---------------------------------------------------------------- variants
const SCOPES = ["top100", "top500", "all"];
const DEFS = ["hard", "rank", "economic"];
const PARAMS = {
  "top100|hard": [0.62, 9.5, 260],
  "top100|rank": [0.7, 3.2, 260],
  "top100|economic": [0.66, 4.5, 260],
  "top500|hard": [0.68, 6.5, 900],
  "top500|rank": [0.74, 2.6, 900],
  "all|hard": [0.78, 4.2, 3000],
  "all|rank": [0.8, 2.0, 3000],
  "all|economic": [0.72, 2.8, 3000],
  // top500|economic intentionally missing -> tests the disabled control state
};

const variants = {};
const cohorts = {};
let idBase = 100000;
for (const scope of SCOPES)
  for (const def of DEFS) {
    const p = PARAMS[`${scope}|${def}`];
    if (!p) continue;
    for (const m of [1, 0])
      for (const st of [1, 0]) {
        if (scope === "top100" && def === "rank" && m === 0) continue; // another gap
        const key = `${scope}|${def}|m${m}|s${st}`;
        const kAdj = p[0] + (m ? 0 : 0.03) + (st ? 0 : -0.02);
        const coins = makeCohort(p[2], kAdj, p[1] * (m ? 1 : 0.93), idBase);
        idBase += p[2] + 10;
        cohorts[key] = coins;
        const c = km(coins);
        const deaths = coins.filter((x) => x.dead).length;
        const s1 = sAt(c, 1),
          s3 = sAt(c, 3),
          s5 = sAt(c, 5);
        const e_a = {};
        for (const a of [0, 1, 3, 5]) {
          const sa = sAt(c, a);
          e_a[a] = sa > 0 ? r4((rmst(c, a + 10) - rmst(c, a)) / sa) : null;
        }
        const q_a = {};
        for (let a = 0; a <= 10; a++) {
          const sa = sAt(c, a);
          q_a[a] = sa > 0 && a + 1 <= 13 ? r4(1 - sAt(c, a + 1) / sa) : null;
        }
        const k = r4(kAdj + 0.02 * randn());
        const verdict = k < 0.95 ? "lindy" : k > 1.05 ? "aging" : "memoryless";
        variants[key] = {
          key,
          scope,
          death_def: def,
          exclude_migrations: !!m,
          exclude_stables: !!st,
          n: coins.length,
          deaths,
          censored: coins.length - deaths,
          median_years: medianOf(c),
          median_ci: [medianOf({ ...c, s: c.lo }), medianOf({ ...c, s: c.hi })],
          rmst5: rmst(c, 5),
          rmst10: rmst(c, 10),
          rmst_tau: 10,
          s1: r4(s1),
          s3: r4(s3),
          s5: r4(s5),
          e_a,
          q_a,
          weibull: { k, k_ci: [r4(k - 0.05), r4(k + 0.05)], lambda: p[1], loglik: -1234.5, loglik_exp: -1290.1, lrt_stat: 111.2, lrt_p: 1e-9, verdict },
        };
      }
  }

const headline_key = "top100|hard|m1|s1";

// ---------------------------------------------------------------- write helpers
function write(name, obj) {
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(obj));
  console.log(`  ${name}.json  ${(fs.statSync(path.join(OUT, `${name}.json`)).size / 1024).toFixed(1)} KB`);
}
const prov = (endpoint, fields, mode = "startup", extra = {}) => ({ endpoint, fields, mode, ...extra });

// ---------------------------------------------------------------- summary
const hv = variants[headline_key];
write("summary", {
  synthetic: true,
  generated_at: new Date().toISOString(),
  freeze_date: "2026-12-06",
  dataset_sha256: "0000000000000000000000000000000000000000000000000000000000000000",
  tiers: { universe: true, snapshots: true },
  mode: "startup",
  universe: { total: 40338, active: 7764, inactive: 28012, untracked: 4562, first_listing: "2013-04-28", live_snapshot: { active_cryptocurrencies: 7764, total_cryptocurrencies: 40338, timestamp: "2026-12-06T20:52:59.999Z" } },
  headline_key,
  default_scope: "top100",
  available_scopes: ["top100", "top500", "all"],
  available_defs: ["hard", "rank", "economic"],
  variants,
  findings: [
    { id: "median", title: "Median life of a Top-100 entrant", value: `${hv.median_years ?? "n/a"} yrs`, detail: "SYNTHETIC — Kaplan–Meier median, Greenwood log-log CI.", provenance: [prov("GET /v1/cryptocurrency/listings/historical", "data[].cmc_rank")] },
    { id: "lindy", title: "Lindy test", value: `k = ${hv.weibull.k}`, detail: "SYNTHETIC — Weibull shape below 1: hazard falls with age.", provenance: [prov("GET /v1/cryptocurrency/map", "data[].last_historical_data", "keyless")] },
    { id: "zombies", title: "Living zombies", value: "1,234", detail: "SYNTHETIC — active coins that already look like the median dead coin on its last day.", provenance: [prov("GET /v3/cryptocurrency/listings/latest", "data[].num_market_pairs", "keyless")] },
  ],
  provenance: [
    prov("GET /v1/cryptocurrency/listings/historical", "data[].{id,cmc_rank,num_market_pairs,quote.USD.market_cap}", "startup", { params: { date: "2018-01-07", limit: 1000 }, proof: "listings_historical_2018_01_07.json", sha256: "f".repeat(64), status_timestamp: "2026-12-06T21:00:00Z", credit_count: 10 }),
    prov("GET /v1/cryptocurrency/map", "data[].{first_historical_data,last_historical_data,is_active}", "keyless", { params: { listing_status: "inactive", limit: 5000 } }),
  ],
});

// ---------------------------------------------------------------- survival curves + lindy
const survival = { variants: {}, groups: {} };
const lindy = { variants: {}, robustness: [] };
for (const [key, coins] of Object.entries(cohorts)) {
  const c = km(coins);
  const v = variants[key];
  const wt = [];
  const ws = [];
  for (let t = 0; t <= 13; t += 0.25) {
    wt.push(r4(t));
    ws.push(r4(Math.exp(-Math.pow(t / v.weibull.lambda, v.weibull.k))));
  }
  survival.variants[key] = { km: downsample(c), weibull: { t: wt, s: ws } };
  const group = (label, filter) => {
    const sub = coins.filter(filter);
    const gc = km(sub);
    return { label, n: sub.length, deaths: sub.filter((x) => x.dead).length, median_years: medianOf(gc), rmst5: rmst(gc, 5), ...downsample(gc, 80) };
  };
  survival.groups[key] = {
    by_vintage: [
      group("2013–2016", (x) => x.year <= 2016),
      group("2017–2018", (x) => x.year >= 2017 && x.year <= 2018),
      group("2019–2020", (x) => x.year >= 2019 && x.year <= 2020),
      group("2021–2022", (x) => x.year >= 2021 && x.year <= 2022),
      group("2023–2026", (x) => x.year >= 2023),
    ],
    by_type: [group("Coin (native)", (x) => x.plat === "Native"), group("Token", (x) => x.plat !== "Native")],
    by_platform: PLATFORMS.map((pl) => group(pl, (x) => x.plat === pl)),
    by_regime: [group("Euphoria", (x) => x.boom >= 0.9), group("Transition", (x) => x.boom > 0.5 && x.boom < 0.9), group("Winter", (x) => x.boom <= 0.5)],
    logrank: [
      { grouping: "vintage", chi2: 48.2, df: 4, p: 1e-9 },
      { grouping: "type", chi2: 22.1, df: 1, p: 2.6e-6 },
      { grouping: "platform", chi2: 31.7, df: 5, p: 6.8e-6 },
      { grouping: "regime", chi2: 17.3, df: 2, p: 1.7e-4 },
    ],
  };
  // life table + hazard
  const life_table = [];
  for (let a = 0; a <= 10; a++) {
    const atRisk = coins.filter((x) => x.t >= a).length;
    const deaths = coins.filter((x) => x.dead && x.t >= a && x.t < a + 1).length;
    const q = atRisk ? deaths / atRisk : 0;
    const z = 1.96;
    const denom = 1 + (z * z) / Math.max(1, atRisk);
    const centre = (q + (z * z) / (2 * Math.max(1, atRisk))) / denom;
    const half = (z * Math.sqrt((q * (1 - q)) / Math.max(1, atRisk) + (z * z) / (4 * Math.max(1, atRisk) ** 2))) / denom;
    if (atRisk > 0) life_table.push({ age: a, at_risk: atRisk, deaths, q: r4(q), q_lo: r4(Math.max(0, centre - half)), q_hi: r4(Math.min(1, centre + half)) });
  }
  const age = [];
  const h = [];
  const lo = [];
  const hi = [];
  for (let a = 0.25; a <= 10; a += 0.25) {
    const base = (v.weibull.k / v.weibull.lambda) * Math.pow(a / v.weibull.lambda, v.weibull.k - 1);
    const noisy = base * (1 + 0.08 * randn());
    age.push(r4(a));
    h.push(r4(noisy));
    lo.push(r4(noisy * 0.8));
    hi.push(r4(noisy * 1.25));
  }
  const totalT = coins.reduce((s, x) => s + x.t, 0);
  lindy.variants[key] = {
    fit: v.weibull,
    hazard: { age, h, lo, hi },
    life_table,
    weibull_hazard: { age, h: age.map((a) => r4((v.weibull.k / v.weibull.lambda) * Math.pow(a / v.weibull.lambda, v.weibull.k - 1))) },
    memoryless_h: r4(v.deaths / totalT),
  };
  if (key.endsWith("|m1|s1"))
    lindy.robustness.push({ key, death_def: v.death_def, scope: v.scope, k: v.weibull.k, k_ci: v.weibull.k_ci, median_years: v.median_years, verdict: v.weibull.verdict });
}
write("survival_curves", survival);
write("lindy_weibull", lindy);

// ---------------------------------------------------------------- cox
const boom_index = {};
for (let y = 2013; y <= 2026; y++)
  for (let mth = 1; mth <= 12; mth++) {
    const yy = y + (mth - 1) / 12;
    boom_index[`${y}-${String(mth).padStart(2, "0")}`] = r4((yy > 2017.6 && yy < 2018.4) || (yy > 2021 && yy < 2022) ? 0.85 + rnd() * 0.15 : 0.3 + rnd() * 0.4);
  }
const cycle_c = {};
for (const k of Object.keys(boom_index)) cycle_c[k] = r4(Math.min(1, boom_index[k] + 0.1));
const coxCov = (name, label, beta, se, mean) => {
  const p = 2 * (1 - 0.5 * (1 + Math.tanh(Math.abs(beta / se) * 0.8)));
  return { name, label, beta, se, hr: r4(Math.exp(beta)), hr_lo: r4(Math.exp(beta - 1.96 * se)), hr_hi: r4(Math.exp(beta + 1.96 * se)), p: r4(Math.max(1e-6, p)), mean, ph_p: r4(0.05 + rnd() * 0.9) };
};
const baseT = [];
const baseS = [];
for (let t = 0; t <= 12.5; t += 0.1) {
  baseT.push(r4(t));
  baseS.push(r4(Math.exp(-Math.pow(t / 5.5, 0.72))));
}
write("cox_model", {
  key: headline_key,
  tier: "snapshots",
  n: hv.n,
  deaths: hv.deaths,
  covariates: [
    coxCov("log_entry_rank", "Entry rank (log)", 0.31, 0.06, 3.4),
    coxCov("is_token", "Token vs native coin", 0.22, 0.09, 0.62),
    coxCov("platform_Ethereum", "Ethereum token", -0.08, 0.12, 0.41),
    coxCov("platform_BNB", "BNB Chain token", 0.35, 0.15, 0.12),
    coxCov("platform_Solana", "Solana token", 0.18, 0.2, 0.05),
    coxCov("platform_Other", "Other platform", 0.27, 0.14, 0.04),
    coxCov("infinite_supply", "Infinite supply", 0.12, 0.1, 0.18),
    coxCov("is_mineable", "Mineable (PoW)", -0.25, 0.1, 0.21),
    coxCov("birth_euphoria", "Born in euphoria (c ≥ 0.9)", 0.41, 0.11, 0.33),
    coxCov("birth_winter", "Born in winter (c ≤ 0.5)", -0.19, 0.13, 0.22),
    coxCov("log_pairs_entry", "More market pairs at entry", -0.28, 0.05, 2.9),
    coxCov("log_turnover_entry", "Turnover vol/mcap (log)", -0.06, 0.04, -3.1),
  ],
  baseline: { t: baseT, s0: baseS },
  concordance_train: 0.712,
  validation: { train_cutoff: "2021-12-31", test_window: "2022–2023 entrants, 3y horizon", n_train: 640, n_test: 180, c_index: 0.688, brier_3y: 0.171, brier_3y_null: 0.214 },
  feature_notes: { log_entry_rank: "ln(cmc_rank) at entry", is_token: "category == token", birth_euphoria: "c(t) ≥ 0.90 at birth" },
  platform_groups: ["Native", "Ethereum", "BNB", "Solana", "Other"],
  reference_platform: "Native",
  boom_index,
  cycle_c,
});

// ---------------------------------------------------------------- cohort heatmap
const heat = { variants: {} };
for (const [key, coins] of Object.entries(cohorts)) {
  const rows = [];
  for (let y = 2013; y <= 2025; y++) {
    const sub = coins.filter((x) => x.year === y);
    if (!sub.length) continue;
    const c = km(sub);
    const retention = [];
    for (let a = 1; a <= 10; a++) retention.push(y + a > 2026.9 ? null : r4(sAt(c, a)));
    rows.push({ year: y, n: sub.length, regime: y === 2017 || y === 2021 ? "Euphoria" : y === 2018 || y === 2022 ? "Winter" : "Transition", boom_index: r4(boom_index[`${y}-06`] ?? 0.5), retention, deaths: sub.filter((x) => x.dead).length });
  }
  heat.variants[key] = { ages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rows };
}
write("cohort_heatmap", heat);

// ---------------------------------------------------------------- migration matrix
const STATES = ["Top 1–10", "11–50", "51–100", "101–250", "251–1000", ">1000", "Dead"];
function randomStochastic(diag) {
  const m = [];
  for (let i = 0; i < 7; i++) {
    if (i === 6) {
      m.push([0, 0, 0, 0, 0, 0, 1]);
      continue;
    }
    const row = new Array(7).fill(0).map((_, j) => (j === i ? diag[i] : Math.exp(-Math.abs(j - i)) * rnd() + (j === 6 ? 0.05 * i : 0)));
    const sum = row.reduce((a, b) => a + b, 0);
    m.push(row.map((x) => r4(x / sum)));
  }
  return m;
}
function matmul(a, b) {
  return a.map((row) => b[0].map((_, j) => r4(row.reduce((s, x, k) => s + x * b[k][j], 0))));
}
const p1 = randomStochastic([6, 4, 3, 3, 3.5, 5]);
const p3m = matmul(matmul(p1, p1), p1);
const p3e = p3m.map((row, i) => {
  const r = row.map((x, j) => (i === j && i < 6 ? x * 1.25 : x));
  const s = r.reduce((a, b) => a + b, 0);
  return r.map((x) => r4(x / s));
});
const gap = p3e.map((row, i) => row.map((x, j) => r4(x - p3m[i][j])));
write("migration_matrix", {
  states: STATES,
  p1,
  p1_lo: p1.map((r) => r.map((x) => r4(Math.max(0, x - 0.03)))),
  p1_hi: p1.map((r) => r.map((x) => r4(Math.min(1, x + 0.03)))),
  n1: p1.map((r) => r.map((x) => Math.round(x * 4000))),
  p3_emp: p3e,
  p3_markov: p3m,
  memory_gap: gap,
  frobenius: r4(Math.sqrt(gap.flat().reduce((a, b) => a + b * b, 0))),
  diag_gap: gap.map((r, i) => r[i]),
  comeback_rate: 0.087,
  comeback_n: 412,
  comeback_ci: [0.062, 0.118],
  pairs_1y: 254000,
  pairs_3y: 171000,
});

// ---------------------------------------------------------------- pre-delisting
const tau = [];
const med = [];
const p25 = [];
const p75 = [];
const turn = [];
const ctrl = [];
for (let w = -52; w <= 0; w++) {
  tau.push(w);
  const decay = 100 * Math.exp(-Math.pow(Math.max(0, (w + 52) / 30), 2));
  med.push(r4(Math.max(3, decay)));
  p25.push(r4(Math.max(0, decay * 0.55)));
  p75.push(r4(Math.min(140, decay * 1.3 + 8)));
  turn.push(r4(0.02 * Math.exp((w + 52) / -40)));
  ctrl.push(r4(100 + 6 * Math.sin(w / 8)));
}
const watchlist = [];
for (let i = 0; i < 60; i++) {
  const nm = fakeName(900000 + i);
  watchlist.push({ id: 900000 + i, name: nm.name, symbol: nm.symbol, rank: 1500 + Math.floor(rnd() * 6000), pairs: Math.floor(rnd() * 2), volume_24h: r4(rnd() * 900), market_cap: r4(rnd() * 2e5), age_years: r4(1 + rnd() * 6), drawdown: r4(-0.9 - rnd() * 0.099), score: r4(1 - i / 80) });
}
write("pre_delisting", {
  event_study: { tau_weeks: tau, pairs_median: med, pairs_p25: p25, pairs_p75: p75, turnover_median: turn, control_pairs_median: ctrl, n_dead: 1834, n_control: 1834, lead_time_weeks_median: 31 },
  death_profile: { n: 28012, pairs_median: 1, pairs_share_le1: 0.71, volume_median: 412, volume_share_lt_1k: 0.64, mcap_median: 58000, last_rank_median: 4210 },
  watchlist,
  watchlist_counts: { active_total: 7764, zombie_profile: 1234, pairs_le1: 2210, volume_lt_1k: 1630 },
});

// ---------------------------------------------------------------- survivorship backtest
const bt = { starts: [2014, 2016, 2018, 2021], weightings: ["equal", "cap"], series: {}, by_year: [] };
for (const st of bt.starts)
  for (const w of bt.weightings) {
    const dates = [];
    const a = [];
    const b = [];
    const c = [];
    let va = 10000,
      vb = 10000,
      vc = 10000;
    for (let y = st; y <= 2026; y++)
      for (let mth = 0; mth < 12; mth++) {
        if (y === 2026 && mth > 10) break;
        dates.push(`${y}-${String(mth + 1).padStart(2, "0")}-01`);
        const mkt = 0.03 * randn() + 0.012;
        va *= 1 + mkt - 0.002;
        vb *= 1 + mkt - 0.004;
        vc *= 1 + mkt + (w === "equal" ? 0.012 : 0.008);
        a.push(Math.round(va));
        b.push(Math.round(vb));
        c.push(Math.round(vc));
      }
    const yrs = dates.length / 12;
    const cagr = (v) => r4(Math.pow(v / 10000, 1 / yrs) - 1);
    bt.series[`${st}|${w}`] = { dates, honest_liquidation: a, honest_zero: b, lookahead: c, cagr: { honest_liquidation: cagr(va), honest_zero: cagr(vb), lookahead: cagr(vc) }, premium_pp: r4((cagr(vc) - cagr(va)) * 100) };
  }
for (let y = 2014; y <= 2025; y++) bt.by_year.push({ year: y, honest_liquidation: r4(0.4 * randn()), honest_zero: r4(0.4 * randn() - 0.05), lookahead: r4(0.4 * randn() + 0.2), dead_in_year: y === 2018 ? ["SYN1", "SYN2"] : [] });
write("survivorship_backtest", bt);

// ---------------------------------------------------------------- bump chart
const bdates = [];
for (let y = 2013; y <= 2026; y++) for (const q of ["01", "04", "07", "10"]) if (!(y === 2013 && q === "01")) bdates.push(`${y}-${q}-01`);
const bcoins = [];
for (let i = 0; i < 45; i++) {
  const nm = fakeName(700000 + i);
  const start = Math.floor(rnd() * (bdates.length - 8));
  const len = 4 + Math.floor(rnd() * (bdates.length - start - 4));
  const dies = rnd() < 0.35;
  let r = 1 + Math.floor(rnd() * 20);
  const ranks = bdates.map((_, j) => {
    if (j < start || j > start + len) return null;
    r = Math.min(20, Math.max(1, r + Math.round(randn() * 2)));
    return r;
  });
  const lastIdx = Math.min(bdates.length - 1, start + len);
  const status = lastIdx === bdates.length - 1 ? "alive" : dies ? "dead" : "exited";
  bcoins.push({ id: 700000 + i, name: nm.name, symbol: nm.symbol, ranks, status, death_date: status === "dead" ? bdates[lastIdx] : null, cause: status === "dead" ? pick(["exploit_collapse", "silent_delisting", "liquidity_dryup", "migration"]) : null });
}
write("bump_top20", {
  dates: bdates,
  regimes: [
    { start: "2013-11-01", end: "2014-01-01", regime: "Euphoria" },
    { start: "2014-02-01", end: "2015-10-01", regime: "Winter" },
    { start: "2017-06-01", end: "2018-01-15", regime: "Euphoria" },
    { start: "2018-06-01", end: "2019-03-01", regime: "Winter" },
    { start: "2021-01-01", end: "2021-11-15", regime: "Euphoria" },
    { start: "2022-05-01", end: "2023-01-01", regime: "Winter" },
  ],
  coins: bcoins,
});

// ---------------------------------------------------------------- graveyard
const CAUSES = ["migration", "exploit_collapse", "liquidity_dryup", "silent_delisting", "untracked"];
const grows = [];
const counts = Object.fromEntries(CAUSES.map((c) => [c, 0]));
const allDead = Object.values(cohorts).flat().filter((x) => x.dead).slice(0, 2500);
for (const x of allDead) {
  const cause = pick(CAUSES);
  counts[cause]++;
  const death = new Date(x.birth.getTime() + x.t * YEAR);
  grows.push([x.id, x.name, x.symbol, x.symbol.toLowerCase(), iso(x.birth), iso(death), r4(x.t), cause, x.plat === "Native" ? null : x.plat, x.plat === "Native" ? "coin" : "token", Math.floor(rnd() * 3), r4(rnd() * 5000), r4(rnd() * 1e6), 1000 + Math.floor(rnd() * 8000), rnd() < 0.3 ? 1 + Math.floor(rnd() * 500) : null, cause === "migration" ? "SYNTHETIC: Project migrated to a new contract." : cause === "exploit_collapse" ? "SYNTHETIC: Exploit reported." : null]);
}
const byYear = [];
for (let y = 2013; y <= 2026; y++) byYear.push({ year: y, deaths: grows.filter((r) => r[5] && r[5].startsWith(String(y))).length, births: grows.filter((r) => r[4] && r[4].startsWith(String(y))).length });
write("graveyard_index", { columns: ["id", "name", "symbol", "slug", "birth", "death", "life_years", "cause", "platform", "category", "last_pairs", "last_volume", "last_mcap", "last_rank", "peak_rank", "notice"], rows: grows, counts, by_year: byYear });

// ---------------------------------------------------------------- knn
const feats = ["log_rank", "log_mcap", "log_turnover", "log_pairs", "is_token", "birth_c"];
const points = [];
for (const x of allDead.slice(0, 1500)) {
  const a = r4(Math.max(0, x.t * rnd()));
  points.push({ id: x.id, n: x.name, s: x.symbol, a, rem: r4(x.t - a), d: iso(new Date(x.birth.getTime() + x.t * YEAR)), x: feats.map(() => r4(randn())) });
}
write("knn_dead_twins", { tier: "snapshots", features: feats, labels: ["log rank", "log market cap", "log turnover", "log(1+pairs)", "token", "cycle ratio at birth"], weights: [2, 1, 1.5, 2, 0.5, 0.5], center: [5.5, 15, -3, 1.5, 0.6, 0.6], scale: [1.6, 3, 1.5, 1.2, 1, 0.3], points });

// ---------------------------------------------------------------- directory + features (real CMC ids for majors, synthetic metrics)
const majors = [
  [1, "Bitcoin", "BTC", "bitcoin", 1, "2010-07-13", "coin", null, 0, 1],
  [1027, "Ethereum", "ETH", "ethereum", 2, "2015-08-07", "coin", null, 1, 0],
  [5426, "Solana", "SOL", "solana", 6, "2020-04-10", "coin", null, 1, 0],
  [74, "Dogecoin", "DOGE", "dogecoin", 9, "2013-12-15", "coin", null, 1, 1],
  [1975, "Chainlink", "LINK", "chainlink", 14, "2017-09-20", "token", "Ethereum", 0, 0],
  [2010, "Cardano", "ADA", "cardano", 10, "2017-10-01", "coin", null, 0, 0],
  [5805, "Avalanche", "AVAX", "avalanche", 16, "2020-07-13", "coin", null, 0, 0],
  [6636, "Polkadot", "DOT", "polkadot-new", 22, "2020-08-19", "coin", null, 1, 0],
  [6783, "Axie Infinity", "AXS", "axie-infinity", 90, "2020-08-31", "token", "Ethereum", 0, 0],
  [6210, "The Sandbox", "SAND", "the-sandbox", 80, "2020-08-14", "token", "Ethereum", 0, 0],
  [1966, "Decentraland", "MANA", "decentraland", 95, "2017-09-17", "token", "Ethereum", 0, 0],
  [24478, "Pepe", "PEPE", "pepe", 30, "2023-04-17", "token", "Ethereum", 0, 0],
  [23095, "Bonk", "BONK", "bonk1", 60, "2022-12-29", "token", "Solana", 0, 0],
  [28752, "dogwifhat", "WIF", "dogwifhat", 70, "2023-12-19", "token", "Solana", 0, 0],
  [22861, "Celestia", "TIA", "celestia", 75, "2023-10-31", "coin", null, 1, 0],
  [29210, "Jupiter", "JUP", "jupiter-ag", 65, "2024-01-31", "token", "Solana", 0, 0],
  [30171, "Ethena", "ENA", "ethena", 55, "2024-04-02", "token", "Ethereum", 0, 0],
];
const dirRows = majors.map((m) => [m[0], m[1], m[2], m[3], m[4], 1]);
const featRows = majors.map((m) => [m[0], m[5], m[6], m[7], m[8], m[9], m[4], 50 + Math.floor(rnd() * 900), r4(1e6 + rnd() * 1e9), r4(1e8 + rnd() * 1e11)]);
for (let i = 0; i < 300; i++) {
  const nm = fakeName(800000 + i);
  dirRows.push([800000 + i, nm.name, nm.symbol, nm.symbol.toLowerCase(), 100 + i * 7, 1]);
  featRows.push([800000 + i, iso(Date.UTC(2016, 0, 1) + rnd() * 10 * YEAR), "token", pick(["Ethereum", "BNB Smart Chain (BEP20)", "Solana", "Base"]), 0, 0, 100 + i * 7, Math.floor(rnd() * 40), r4(rnd() * 1e6), r4(rnd() * 1e8)]);
}
for (const g of grows.slice(0, 200)) dirRows.push([g[0], g[1], g[2], g[3], null, 0]);
write("coin_directory", { columns: ["id", "name", "symbol", "slug", "rank", "is_active"], rows: dirRows });
write("coin_features", { columns: ["id", "birth", "category", "platform", "infinite_supply", "mineable", "rank", "pairs", "volume_24h", "market_cap"], rows: featRows, as_of: "2026-12-06" });

// ---------------------------------------------------------------- provenance manifest
write("provenance_manifest", {
  generated_at: new Date().toISOString(),
  mode: "startup",
  endpoints: [
    { method: "GET", path: "/v1/cryptocurrency/listings/historical", mode: "startup", calls: 875, credits: 13610, first_ts: "2026-12-07T10:00:00Z", last_ts: "2026-12-07T10:09:00Z", purpose: "Weekly Top-1000 snapshots 2013–2026 (SYNTHETIC numbers)", tier: "snapshots" },
    { method: "GET", path: "/v1/cryptocurrency/map", mode: "keyless", calls: 9, credits: 0, first_ts: "2026-12-06T21:03:39Z", last_ts: "2026-12-06T21:08:00Z", purpose: "Universe: active, inactive, untracked + first/last_historical_data", tier: "universe" },
    { method: "GET", path: "/v2/cryptocurrency/info", mode: "keyless", calls: 180, credits: 0, first_ts: null, last_ts: null, purpose: "notice, tags, category, date_launched", tier: "universe" },
    { method: "GET", path: "/v1/global-metrics/quotes/latest", mode: "live-keyless", calls: 0, credits: 0, first_ts: null, last_ts: null, purpose: "Live telemetry ribbon", tier: "live" },
  ],
  proofs: [{ file: "listings_historical_2018_01_07.json", endpoint: "GET /v1/cryptocurrency/listings/historical", params: { date: "2018-01-07", limit: 100 }, sha256: "f".repeat(64), status_timestamp: "2026-12-07T10:00:00Z", credit_count: 1, bytes: 120000 }],
  totals: { calls: 1064, credits: 14200, errors: { "1022": 12 } },
  verify: { tests_passed: 104, manifest_ok: true, at: "2026-12-07T12:00:00Z" },
});

console.log(`SYNTHETIC fixtures written to ${OUT}`);
