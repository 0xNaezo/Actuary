# Methodology

Actuary treats every asset CoinMarketCap ever listed as a life: it is born when CMC lists it, it
may die, and if it has not died by the freeze date it is right-censored. Every number on the site
comes from the deterministic pipeline in `pipeline/` (fixed `RANDOM_SEED = 42`, freeze date
`2026-12-06`). This page gives the definitions, formulas and known limitations.

## 1. Two data tiers

| Tier | CMC endpoints | Needs | What it powers |
|---|---|---|---|
| **Universe** | `/v1/cryptocurrency/map` (active, inactive, untracked), `/v2/cryptocurrency/info`, `/v3/cryptocurrency/quotes/latest`, `/v3/cryptocurrency/listings/latest` | nothing: keyless `/public-api` works | life tables for the whole registry (scope `all`, death `hard`), Lindy test, Cox model on birth covariates, graveyard, dead twins (birth profile), zombie watchlist |
| **Snapshots** | `/v1/cryptocurrency/listings/historical` (weekly Top-1000 + monthly 5000 since 2013-04-28), `/v1/global-metrics/quotes/historical`, `/v2/cryptocurrency/price-performance-stats/latest` | the Startup key, once | Top-100 / Top-500 scopes, `rank` and `economic` deaths, cycle-ratio regimes, rank migration matrix, pre-delisting event study, survivorship backtest, dead twins (dynamic profile) |

The export picks the tier automatically: if the warehouse holds snapshots and global history the
headline variant is `top100|hard|m1|s1`, otherwise `all|hard|m1|s1`. Bundles of the snapshots tier
are never synthesised; they are absent until the backfill has run.

## 2. Lifetimes

For each asset *i*:

* **Birth** `t_enter`: `v2/info.date_added` (fallback: the quote's `date_added`, then
  `map.first_historical_data`). The same field exists for dead and living assets, so the choice
  does not bias one group.
* **Hard death**: the asset is `inactive` or `untracked` in `map` and has market history. The death
  date is `map.last_historical_data` (keyed), else the **top-level** `last_updated` of
  `/v3/cryptocurrency/quotes/latest` when it lies more than 2 days before the server's
  `status.timestamp`. (`quote[].last_updated` is always "now" for dead assets and is ignored.)
* **Rank death** (snapshots tier): first week of a run of >= 52 consecutive weeks outside the league
  (Top-100 / Top-500) with no return.
* **Economic death** (snapshots tier): first week where price <= 5% of the running maximum since
  entry and, over the next 52 weeks, price never reaches 2x the minimum of that window.
* **League entry** (snapshots tier): first week starting >= 2 consecutive weeks inside the league.
* **Duration** `T_i = max(1, days(t_exit - t_enter)) / 365.25` years; event `delta_i in {0, 1}`.
* **Censoring**: at the freeze date for `hard`; at `last snapshot - 52 weeks` for `rank` and
  `economic`, because their confirmation window would otherwise bias the end of the sample.

Exclusions and filters (each one is a toggle in the UI and a separate variant key
`scope|death|m{0,1}|s{0,1}`):

* **Migrations** (`m1`): a death that is a ticker migration or rebrand is censored at its last data
  point instead of counted. Sources: a curated, hand-verified registry
  (`pipeline/curated/migrations.json`), plus automatic matches where the `notice` text says
  "migrated / rebranded / swapped" **and** a successor exists (same website domain, Twitter handle or
  source repository, or a >= 0.85 name similarity with a listing within 45 days). A notice that also
  mentions an exploit, hack or collapse is classified as `exploit_collapse` and stays a death.
* **Stables / wrapped / tokenised** (`s1`): stablecoins, wrapped and bridged assets, liquid
  staking/restaking tokens and tokenised stocks, ETFs, gold and treasuries are removed: they are
  claims on something else, not independent lives (`pipeline/curated/exclusions.json`).
* Assets that never had market data, assets without a birth date, and assets whose death precedes
  their birth are dropped and counted in each variant's `dropped` field.

## 3. Kaplan–Meier

`S(t) = prod_{t_j <= t} (1 - d_j / n_j)`, Greenwood variance
`Var S(t) = S(t)^2 sum d_j / (n_j (n_j - d_j))`, and the log–log 95% band
`S(t)^{exp(+-1.96 sigma(t))}` with `sigma^2 = sum d_j/(n_j(n_j-d_j)) / (log S)^2`, which always stays
inside [0, 1]. Tested against `lifelines.KaplanMeierFitter` to 1e-6.

* **Median life**: `inf{t : S(t) <= 0.5}`, with a CI where the lower and upper bands cross 0.5
  (Brookmeyer–Crowley-type inversion of the pointwise band). "Not reached" is reported as such.
* **RMST(tau)** = integral of S from 0 to tau, for tau = 5 and 10 years, with its standard error.
* **Conditional survival** `S(a + Delta | T > a) = S(a + Delta) / S(a)`, and the remaining
  restricted life expectancy `e(a)`.
* **Life table**: per integer age, at-risk, deaths, censored and the actuarial
  `q(a) = d / (n - c/2)` with a Wilson 95% interval (the hazard chart).
* **Yearly death rate from Kaplan–Meier**: `q_KM(a) = 1 - S(a + 1) / S(a)`. The per-1,000 life
  table and the headline numbers use this one, because it handles censoring exactly instead of
  counting coins censored during the year as half-exposed. The two differ slightly: at age 5 the
  headline variant gives 23.4% (Kaplan–Meier) against 22.8% (actuarial).

## 4. Lindy test

Weibull model `S(t) = exp(-(t/lambda)^k)`, hazard `h(t) = (k/lambda)(t/lambda)^{k-1}`. The MLE
profiles lambda out analytically (`lambda^k = sum T_i^k / D`) and maximises the profile likelihood
over k. The likelihood-ratio test of `H0: k = 1` (exponential, memoryless) uses
`Lambda = 2(l(k, lambda) - l(1, lambda_0)) ~ chi^2_1`. A bootstrap of 1000 resamples, stratified by
event status, gives the 95% CI for k.

Verdict: **lindy** if p < 0.05 and the whole CI is below 1 (the hazard falls with age: every
year survived makes the next one safer); **aging** if p < 0.05 and the CI is above 1; otherwise
**memoryless**. A model-free check sits next to it: the Nelson–Aalen hazard smoothed with an
Epanechnikov kernel (bandwidth 0.5 years, renormalised near age 0) with a log-scale 95% band.

## 5. Vintage effect and Cox model

* **Listing-boom index** (universe tier, available keyless): `b3(m)` = mean monthly births over
  months m-2..m among assets that ever traded; `boom(m) = b3(m) / max_{m-11..m} b3`. It looks only
  backwards. Born in a **Boom** if `boom >= 0.9`, in a **Lull** if `<= 0.5`.
* **Cycle ratio** (snapshots tier): `c(t) = total_mcap(t) / max total_mcap over the trailing 365
  days`; **Euphoria** `c >= 0.90`, **Winter** `c <= 0.50`, Transition otherwise.
* Log-rank tests across regimes and vintages.
* **Cox PH** `h(t | x) = h_0(t) exp(beta' x)` (lifelines, ridge penalty 0.01), covariates measured
  at entry only. Universe model: token vs native coin, platform group (Ethereum, BNB, Solana, Base,
  Other vs native), mineable, boom/lull birth. Snapshots model adds log entry rank,
  log(1 + pairs), log turnover (`ln(1e-6 + volume/market cap)` clipped to [-14, 3]) and
  Euphoria/Winter birth. Schoenfeld residual tests (rank time transform) run per covariate as a
  diagnostic: the pipeline logs a warning when one fails, and the result is not exported to the site.
* **Excluded on purpose: `infinite_supply`.** CMC keeps this flag current only for live listings.
  In every listing year 2013–2023 it is True for 1.8–10.3% of living coins and at most 0.1% of dead ones,
  and 10,802 dead coins report `infinite_supply: false` next to `max_supply: null`. As a covariate
  it "predicts" survival only because the outcome wrote it (hazard ratio 0.17 when included), so
  the models and the dead-twin index leave it out (API feedback A9).
* **Temporal validation**: fit on entries up to 2021-12-31 with follow-up truncated at that cutoff
  (no information from the test period), then score entries from 2022-01-01 to 2023-11-30:
  Harrell's C-index (higher risk must mean shorter life) and the Brier score of 3-year survival
  against the Kaplan–Meier null model. Calibration is reported separately: observed 3-year
  survival of the test cohort vs the level implied by pre-cutoff history, and observed survival by
  quintile of predicted risk.
* **What the validation shows (keyless data, 6 December 2026).** The ranking transfers: C = 0.57,
  and the safest fifth of 2022–23 listings had 28% alive after 3 years against 8% for the riskiest
  fifth. The level does not: history up to 2021 implied 46% 3-year survival, and the 2022–23 cohort
  managed 18.5%. The plain life table trained on the same data misses by the same amount, and the
  Brier score of the model (0.245) is worse than the table's (0.225). Certificate odds are
  therefore relative to the full 2013–2026 table and likely optimistic for recent listings; the
  certificate says so.

The certificate for an asset of age a with covariates x uses
`P(survive Delta) = (S_0(a + Delta) / S_0(a))^{exp(beta'(x - xbar))}` from the Breslow baseline.
The baseline is exported up to age 14. Past that, `S_0` continues at the constant hazard the
baseline itself shows over its last four years (`h = -ln(S_0(14) / S_0(10)) / 4`, about 0.14 a
year), and every figure that reaches past age 14 is marked with ≈. An asset already older than 14
(Bitcoin, listed by CMC since 2010) gets no odds at all, only its relative risk; the portfolio quote
leaves such positions out.

## 6. Rank migration matrix (snapshots tier)

Seven states: Top 1–10, 11–50, 51–100, 101–250, 251–1000, >1000 and Dead (absorbing). One-year
transitions are counted on all pairs (t, t + 12 months) of monthly 5000-deep snapshots. An asset
missing at t + 12 months is Dead if its hard death happened by then, otherwise ">1000". Each cell
gets a Wilson 95% interval. **Markov memory test**: the empirical 3-year matrix (t, t + 36 months)
is compared with `P1^3` using the Frobenius norm and the diagonal gap. A positive diagonal gap means
leaders are stickier than a memoryless chain predicts. **Comeback rate**: the share of assets that
left the Top-100 for at least 52 weeks and later came back for at least 4 consecutive weeks.

## 7. Pre-delisting signal

* **Event study** (snapshots tier): hard-dead assets with at least 26 weeks of weekly snapshots are
  aligned on their death week; `num_market_pairs` is indexed to 100 at T-52w and compared, with
  P25–P75 bands, to survivors in the same rank bucket. The lead time is when the median falls
  below 50% of its yearly maximum.
* **Zombie watchlist**: with snapshots, living assets are scored by the share of dead assets that
  were at least as liquid at death (pairs, volume, and ATH drawdown when available). Without
  snapshots CMC gives no pre-death profile (see the API feedback), so the universe tier uses
  absolute rules. The zombie count (538 of 7,756 living coins on 6 December 2026) is every living
  coin with <= 1 market pair and < $1,000 of 24h volume. The 100-row watchlist ranks coins aged
  >= 1 year by how many of three flags they raise (<= 1 pair, < $1,000 volume, < $100k market cap),
  then by lowest 24h volume, then by CMC rank.

## 8. Survivorship-bias premium (snapshots tier)

Every 1 January the honest portfolio buys the point-in-time Top-20 non-stable assets from
`listings/historical`, dead-to-be assets included. Two treatments of an asset that dies inside the
year: liquidation at its last recorded price, or a 100% write-off. The look-ahead portfolio holds
today's Top-20 projected back in time. Equal and cap weights; CAGR premium in percentage points.

## 9. Dead twins

* Universe tier: the birth profile of every dead asset (birth year, token, mineable, boom index,
  platform) as robust-standardised features (median / IQR). Only dead assets
  that outlived the query asset's current age are candidates.
* Snapshots tier: dynamic profiles of dead assets observed at half-year ages (log rank, log market
  cap, log turnover, log pairs, token, birth cycle ratio). Candidates are observations within
  +-20% (at least +-0.25 years) of the query age.

The nearest 3 distinct assets by weighted Euclidean distance are shown. The same lookup runs in the
browser (`web/src/lib/scoring.ts`) and in Python (`dead_twins.query`, used in tests).

**Portfolio quote**: expected surviving weight `sum w_k P_k(Delta)` and expected surviving
positions `sum P_k(Delta)`. The probability of losing at least one position, `1 - prod P_k(Delta)`,
assumes independence. Deaths cluster in crypto winters, so the true tail risk is higher; the UI
says so.

## 10. Limitations

* **Death is CMC's view.** "Inactive" and "untracked" mean CMC stopped tracking market data, which
  covers abandoned projects, exchange delistings, and also data-quality removals. The `economic`
  and `rank` definitions exist to show that the headline does not depend on this one definition.
* **Untracked assets without history.** About three quarters of the registry is `untracked`. Many
  of these never had a price. Only assets with evidence of market data enter the analysis, and
  the rest are counted in `dropped.never_traded`.
* **Keyless death dates are coarser.** Without the key, the death date of a dead asset is the
  top-level `last_updated` of its last quote, not `map.last_historical_data`. The two agree for
  most assets, and the keyed backfill replaces the keyless value wherever both exist.
* **Birth dates.** `date_added` is when CMC listed the asset, not when the project launched.
  Assets listed late look younger than they are, which lowers early-age mortality.
* **Migrations.** The curated registry is short. The automatic matcher needs both a migration
  notice and a successor, so unannounced rebrands still count as deaths unless `m1` catches them.
* **Bulk status changes.** Death dates cluster: on 10 days CMC stopped tracking 100 or more assets
  at once (2,349 of 26,805 deaths; 614 on 2021-10-11 alone). These are clean-ups of the registry,
  so a death date is when CMC gave up on an asset, which can lag its economic end.
* **Vintage drift.** Recent vintages die faster than older ones (3-year survival 62% for 2018
  listings, 15% for 2023). A model fitted on the whole history averages over this drift (see the
  temporal validation in §5).
* **Independence.** Confidence intervals treat assets as independent. Correlated deaths in
  crypto winters make true uncertainty wider than shown.
