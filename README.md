# Actuary: life tables for crypto

**Every coin CoinMarketCap ever listed, treated as a life.** Actuary builds the mortality
tables of the crypto market from CMC's archive, dead coins included. It tests whether crypto
assets follow the Lindy effect, measures how much a coin's birth vintage matters, and issues an
*Actuarial Certificate* for any living coin: its odds of surviving 1, 3 and 5 years, plus its three
closest "dead twins" from history.

Track: **Data & Visualisation**. Built on the CoinMarketCap API for *Build with CMC, Round 2*.

<!-- HEADLINE:START -->
**What the archive says** (keyless tier, 39,420 registry ids, frozen 2026-12-06, variant `all|hard|m1|s1`):

| | |
|---|---|
| Median life (every coin CMC has listed) | **1.4 years** (95% CI 1.38–1.43): Kaplan–Meier over 32,593 coins, 26,281 deaths |
| Still alive after 1 / 3 / 5 years | **60.0%** / **27.8%** / **14.5%** |
| Lindy test | **k = 0.87** (95% CI 0.86–0.88), verdict *lindy*. A new listing dies within a year with probability 40.0%; a five-year-old with 23.4% |
| Vintage | 3-year survival **61.7%** for coins listed in 2018, **15.2%** for 2023 (best and worst listing years) |
| Formally alive, economically dead | **538 of 7,756** active coins trade on at most one market pair with < $1,000 a day |
| Out-of-sample check | C-index 0.57. The ranking of risk transfers to later listings; the absolute level does not (see [methodology §5](docs/methodology.md)) |
<!-- HEADLINE:END -->

## Why this is only possible with CMC

Most market-data vendors forget an asset once it is delisted, so every backtest built on them
silently suffers from survivorship bias. CMC keeps the dead in its archive: about 31,000
inactive and untracked ids still have their listing date, their last data point, their
metadata and the free-text `notice` explaining what happened. Actuary turns that archive into an
honest, survivorship-free life table.

## What you can do with it

| Page | What it shows |
|---|---|
| `/` | Survival curves (Kaplan–Meier with 95% bands) by vintage, type and chain; the Lindy test; the cohort heat map; the robustness switch (3 death definitions × migrations × stablecoins) |
| `/certificate` | Pick any living coin and get its Actuarial Certificate: conditional survival odds from the Cox model, its life-table position and three dead twins. Shareable, with an OG card for X |
| `/graveyard` | Every dead coin with its birth, death and cause (migration, exploit or collapse, liquidity dry-up, silent delisting), searchable |
| `/judge` | A 90-second guided tour: headline finding → autopsy with the raw JSON receipt → robustness → a **live keyless call right now** → endpoints, credits and API feedback |
| `/methodology` | Formulas, definitions and limitations (also in [`docs/methodology.md`](docs/methodology.md)) |

Each number links to the CMC response it came from (Provenance drawer → `docs/proof/*.json`,
with its SHA-256 recorded in `docs/proof/manifest.json`).

## Quick start

```bash
make verify   # no API key needed: receipts, secret scan, bundle invariants, pytest, web typecheck + tests
```

```bash
make dev      # web app on the committed data bundles: http://localhost:3000
```

Requirements: Python ≥ 3.11 (uses `uv` when installed), Node ≥ 20.

## Reproducing the data

```bash
cp .env.example .env          # only needed for the keyed backfill; never commit .env
```

```bash
make harvest   # keyless: map (active/inactive/untracked) + v3 quotes + v2 info + macro. Slow, resumable
```

```bash
make ingest    # keyed Startup backfill: weekly/monthly listings/historical since 2013-04-28, global metrics, ATH stats
```

```bash
make analyze   # warehouse -> statistics -> web/public/data/*.json -> docs/proof receipts
```

Every response is cached as gzip under `raw_cache/<mode>/<endpoint>/`, so a rerun spends zero
credits. Every network call is logged to `raw_cache/ledger.jsonl` (endpoint, params, HTTP status,
`error_code`, `credit_count`, SHA-256 of the body, never the key) and aggregated into
`docs/proof/credit_ledger.json`.

### Two data tiers

| Tier | Needs | Powers |
|---|---|---|
| **Universe** | nothing (keyless `/public-api`) | life tables of the whole registry, Lindy test, Cox model on birth covariates, graveyard, dead twins, zombie watchlist, the live certificate |
| **Snapshots** | the Startup key, once | Top-100/Top-500 cohorts, rank and economic deaths, cycle regimes, rank migration matrix, pre-delisting event study, survivorship backtest |

The site picks the tier from the data it finds. Snapshot-tier sections stay hidden until
`make ingest && make analyze` has run. Nothing is mocked in their place.

## CMC API endpoints used

| Endpoint | Key? | Used for |
|---|---|---|
| `GET /v1/cryptocurrency/map` (`active`, `inactive`, `untracked`) | keyless | the registry: who lived, who died, birth/death dates (`first_/last_historical_data` with a key) |
| `GET /v2/cryptocurrency/info` | keyless | `date_added`, `category`, `tags`, `notice` (migration / collapse text), urls for the migration matcher |
| `GET /v3/cryptocurrency/quotes/latest` | keyless | last data point of dead coins; live quotes for the certificate |
| `GET /v3/cryptocurrency/listings/latest` | keyless | current rank, pairs, volume and market cap of every living coin |
| `GET /v1/global-metrics/quotes/latest` | keyless | live market context on the site |
| `GET /v3/fear-and-greed/historical` | keyless | market mood at birth (context) |
| `GET /v1/altcoin-season-index/historical` | keyless | macro context |
| `GET /v3/index/cmc100-latest` | keyless | live index context |
| `GET /v1/cryptocurrency/listings/historical` | Startup | weekly Top-1000 and monthly 5000-deep snapshots since 2013-04-28 |
| `GET /v1/global-metrics/quotes/historical` | Startup | total market cap since 2013 → cycle ratio c(t) and birth regimes |
| `GET /v2/cryptocurrency/price-performance-stats/latest` | Startup | all-time-high drawdown for the zombie watchlist |
| `GET /v1/key/info` | Startup | credit budget before and after the backfill (receipt) |

The live parts of the site (`/api/cmc/*`) call only keyless endpoints through a server-side
proxy with an endpoint allowlist and caching. They keep working after the hackathon key reverts to
Basic.

## Proof of real API calls

* [`docs/proof/`](docs/proof/): real CMC responses (trimmed to a sample, with the SHA-256 of the
  full original body), the probe report, the credit ledger and `manifest.json`.
* `make verify` recomputes every SHA-256 against the manifest and scans the repository for the
  API key.
* Code: [`pipeline/src/actuary/cmc_client.py`](pipeline/src/actuary/cmc_client.py) (async client:
  keyed and keyless, pacing, retry on 1008/1022/5xx, 200-with-error detection, ledger).

## API feedback

[`docs/api-feedback.md`](docs/api-feedback.md) has 19 concrete items, each with the request, the
response and a suggestion. The top four:

1. Most dead coins are `untracked`, not `inactive`: 25,218 untracked ids have market history
   against 1,587 inactive ones, so a "dead = inactive" analysis sees about 6% of the deaths.
2. `infinite_supply` is maintained only for live listings (True for 3.5% of active coins, 0.2% of
   dead ones). Used as a feature it leaks the outcome: hazard ratio 0.17.
3. Keyless `map` silently drops `first_historical_data` / `last_historical_data` for all
   inactive and untracked coins (they are returned for active ones).
4. For dead coins, `v3/quotes/latest` returns `price: null` and a `quote[].last_updated` equal to
   the request time. Only the top-level `last_updated` is the real last data point.

## Repository layout

```
pipeline/              Python 3.11+: ingest, warehouse, analytics, export (package `actuary`)
  src/actuary/         cmc_client, ingest/, transform/, analytics/, receipts, verify, cli
  curated/             hand-verified migrations and exclusion lists
  tests/               offline pytest suite (synthetic data only; no network)
web/                   Next.js 15 app (App Router, D3), reads web/public/data/*.json
docs/                  proof/, methodology.md, api-feedback.md
raw_cache/             gzip response cache (git-ignored)
```

## Tests

`make test` runs the offline suite: CMC response parsing (v1 dict vs v3 array, string and integer
`error_code`), the client's retry and cache logic against a mock transport, Kaplan–Meier, Greenwood,
median and RMST against `lifelines`, Weibull recovery of k = 0.6 / 1.0 / 1.5 and the LRT, Cox
hazard-ratio recovery and temporal validation, migration-matrix invariants, event definitions,
receipts tamper detection, and an end-to-end run from a synthetic raw cache to every web bundle.

No API key is ever committed: `.env` is git-ignored and only `.env.example` is tracked.
