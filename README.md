<p align="center">
  <img src="web/src/app/icon.svg" width="96" height="96" alt="Actuary logo: four rows of a coin cohort, the living share in ink shrinking as the dead share in red grows">
</p>

<h1 align="center">Actuary</h1>

<h3 align="center">Life tables for crypto</h3>

<p align="center">
  <b>Every coin CoinMarketCap ever listed, treated as a life.</b><br>
  Actuary builds the mortality tables of the crypto market from CMC's archive, dead coins included,
  tests whether crypto follows the Lindy effect, and issues an <i>Actuarial Certificate</i> for any living coin.
</p>

<p align="center">
  Website: <a href="https://actuary-omega.vercel.app/"><b>actuary-omega.vercel.app</b></a>
</p>

<p align="center">
  <a href="https://actuary-omega.vercel.app/"><img alt="Live demo" src="https://img.shields.io/badge/live-actuary--omega.vercel.app-B3271E"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-16243A"></a>
  <a href="https://coinmarketcap.com/api/"><img alt="Data: CoinMarketCap API" src="https://img.shields.io/badge/data-CoinMarketCap%20API-1B4FD8"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/python-3.11%2B-3776AB?logo=python&logoColor=white">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white">
  <img alt="Build with CMC, Round 2" src="https://img.shields.io/badge/Build%20with%20CMC-Round%202-2E6B4F">
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#key-findings">Key findings</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#reproducing-the-data">Data</a> ·
  <a href="#cmc-api-endpoints">API</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#license">License</a>
</p>

<p align="center">
  <a href="https://actuary-omega.vercel.app/"><img src="docs/assets/home.png" alt="Actuary home page: half of all cryptocurrencies are dead within 17 months, next to a life table per 1,000 new listings" width="100%"></a>
</p>

---

## Overview

Insurers estimate how long people live from mortality tables. Actuary builds the same tables for
cryptocurrencies: **39,420 CoinMarketCap registry ids** since 2013, **26,805** of them dead.

Most market-data vendors forget an asset once it is delisted, so every backtest built on them
silently suffers from survivorship bias. CMC keeps the dead in its registry: 31,664 inactive and
untracked ids are still there, 26,805 of them with a dated last data point, their listing date,
their metadata and often the free-text `notice` explaining what happened. Actuary turns that
archive into an honest, survivorship-free life table.

**Track:** Data & Visualisation · Built on the CoinMarketCap API for *Build with CMC, Round 2*.

## Demo

https://github.com/user-attachments/assets/ad23c627-3db0-43e4-b930-28509b708138

### For judges

<!-- Fill in the remaining links before submitting. -->
| | |
|---|---|
| Live demo | [actuary-omega.vercel.app](https://actuary-omega.vercel.app/) |
| Demo video | [Watch](https://github.com/user-attachments/assets/ad23c627-3db0-43e4-b930-28509b708138) (plays in the [Demo](#demo) section above) |
| Post on X (#BuildwithCMC) | _link_ |
| DoraHacks submission | _link_ |

A 90-second tour:

1. **The headline** on [`/`](https://actuary-omega.vercel.app/): half of all listed coins are dead
   within 17 months. Hover the survival curve, then click any **ⓘ CMC** badge: it opens the exact
   API call behind the chart, with its parameters and the raw response.
2. **A certificate**: [`/certificate/1027`](https://actuary-omega.vercel.app/certificate/1027)
   (Ethereum) or any coin from the search box. The coin's data is fetched live from the keyless
   API; the survival maths runs in the browser.
3. **The graveyard**: [`/graveyard`](https://actuary-omega.vercel.app/graveyard), 26,805 dead coins
   with their cause, and CMC's own notice text where it published one.
4. **The receipts**: [`docs/proof/`](docs/proof/) holds real CMC responses with their SHA-256, and
   `make verify` re-checks them with no API key.
5. **API feedback**: [`docs/api-feedback.md`](docs/api-feedback.md), 19 issues found while building.

## Key findings

<!-- HEADLINE:START -->
**What the archive says** (keyless tier, 39,420 registry ids, frozen 2026-12-06, variant `all|hard|m1|s1`: all listings, hard deaths (delisted), migrations censored, stablecoins excluded):

| | |
|---|---|
| Median life (coins CMC has listed that ever traded, stablecoins and wrapped assets excluded) | **1.4 years** (95% CI 1.38–1.43): Kaplan–Meier over 32,593 coins, 26,281 deaths (96 verified migrations counted as censored, not dead) |
| Still alive after 1 / 3 / 5 years | **60.0%** / **27.8%** / **14.5%** |
| Lindy test | **k = 0.87** (95% CI 0.86–0.88), verdict *lindy*. A new listing dies within a year with probability 40.0%; a five-year-old with 23.4% (Kaplan–Meier) |
| Vintage | 3-year survival **61.7%** for coins listed in 2018, **15.2%** for 2023 (best and worst listing years) |
| Formally alive, economically dead | **538 of 7,756** active coins trade on at most one market pair with < $1,000 a day |
| Out-of-sample check | C-index 0.57. The ranking of risk transfers to later listings; the absolute level does not (see [methodology §5](docs/methodology.md)) |
<!-- HEADLINE:END -->

The headline counts 26,281 deaths rather than 26,805 because stablecoins and wrapped assets are
excluded and 96 verified migrations (a token swap, not a death) are counted as censored. Both
are toggles on the site.

## Features

| Page | What it shows |
|---|---|
| [`/`](https://actuary-omega.vercel.app/) | The findings, one per section in plain English: survival curves (Kaplan–Meier with 95% bands), the Lindy test with its robustness check, listing-year vintages, births vs deaths per year, the zombie watchlist, famous graves, the Cox model's accuracy, and the API receipts |
| [`/certificate`](https://actuary-omega.vercel.app/certificate) | Pick any living coin and get its Actuarial Certificate: conditional survival odds from the Cox model, its relative risk and three dead twins. Also a portfolio quote for up to 10 coins. Shareable, with an image card for X |
| [`/graveyard`](https://actuary-omega.vercel.app/graveyard) | Every dead coin with its birth, death and cause (quietly dropped to `untracked`, liquidity dry-up, migration, exploit or collapse, silent delisting), searchable |
| [`/methodology`](https://actuary-omega.vercel.app/methodology) | Formulas, definitions, the endpoints and credit ledger, limitations (also in [`docs/methodology.md`](docs/methodology.md)) |

Each number links to the CMC response it came from (Provenance drawer → `docs/proof/*.json`,
with its SHA-256 recorded in `docs/proof/manifest.json`).

<table>
  <tr>
    <td width="50%"><a href="https://actuary-omega.vercel.app/certificate/1027"><img src="docs/assets/certificate.png" alt="Actuarial Certificate for Ethereum: 86% chance it is still listed in one year, 67% in five, with its risk drivers and dead twins"></a></td>
    <td width="50%"><a href="https://actuary-omega.vercel.app/graveyard"><img src="docs/assets/graveyard.png" alt="Graveyard: 26,805 dead coins by cause of death, and coins listed versus died per year"></a></td>
  </tr>
  <tr>
    <td align="center"><b>Actuarial Certificate</b>: survival odds for any living coin</td>
    <td align="center"><b>Graveyard</b>: every dead coin and its cause</td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
  CMC["CoinMarketCap API<br/>keyless /public-api"] --> CL["cmc_client<br/>pacing · retry · ledger"]
  CL --> RC[("raw_cache/<br/>gzip responses")]
  RC --> WH["warehouse<br/>coins.parquet"]
  RC --> PR["docs/proof/<br/>receipts + SHA-256"]
  WH --> AN["analytics<br/>Kaplan–Meier · Weibull · Cox · dead twins"]
  AN --> BU["web/public/data/*.json"]
  BU --> WEB["Next.js app"]
  CMC -. "live, via /api/cmc/*" .-> WEB
```

1. **Harvest.** An async client ([`cmc_client.py`](pipeline/src/actuary/cmc_client.py)) walks the
   whole registry through the keyless API, paced and retried on 1008/1022/5xx, with
   200-with-error detection (the same client handles the keyed Startup tier). Every response is cached as gzip and logged to a credit ledger.
2. **Warehouse.** Raw responses become one row per CMC id: registry status, metadata, last quote,
   birth and death dates, with hand-verified migrations and exclusions from
   [`pipeline/curated/`](pipeline/curated/).
3. **Analytics.** Kaplan–Meier life tables with Greenwood bands, a Weibull fit for the Lindy test,
   a Cox model on birth covariates with temporal validation, and k-nearest "dead twins".
4. **Export.** Deterministic JSON bundles (`RANDOM_SEED = 42`, freeze date 2026-12-06) feed the
   web app, and the receipts in `docs/proof/` record the SHA-256 of every response they came from.
5. **Web.** A Next.js app renders the bundles with D3. Certificates fetch the coin live through a
   cached server-side proxy and run the survival maths in the browser.

**Stack:** Python 3.11 (httpx, pandas, pyarrow, scipy, lifelines) · Next.js 15, React 19, D3,
Tailwind CSS 4, TypeScript · pytest, Vitest.

## Getting started

Requirements: Python ≥ 3.11 (uses `uv` when installed), Node ≥ 22.12.

```bash
git clone https://github.com/0xNaezo/Actuary.git && cd Actuary
```

```bash
make verify   # no API key needed: receipts, secret scan, bundle invariants, pytest, web typecheck + tests
```

```bash
make dev      # web app on the committed data bundles: http://localhost:3000
```

For a deployment (for example Vercel with the root directory set to `web/`), set
`NEXT_PUBLIC_SITE_URL` to the public URL so the share cards point at it. On Vercel the production
URL is picked up automatically.

## Reproducing the data

```bash
make harvest   # keyless: map (active/inactive/untracked) + v3 quotes + v2 info + macro. Slow, resumable
```

```bash
make analyze   # warehouse -> receipts -> statistics -> web/public/data/*.json -> README headline
```

`make analyze` runs `build`, `proofs`, `export` and `headline` in that order. Every response is
cached as gzip under `raw_cache/<mode>/<endpoint>/`, so a rerun spends zero credits. Every network
call is logged to `raw_cache/ledger.jsonl` (endpoint, params, HTTP status, `error_code`,
`credit_count`, SHA-256 of the body, never the key). The raw cache is git-ignored; its aggregate is
committed as [`docs/proof/credit_ledger.json`](docs/proof/credit_ledger.json). On a clean clone
`make proofs` refuses to run rather than overwrite the committed receipts.

| Command | What it does |
|---|---|
| `make verify` | receipts SHA-256, secret scan, bundle invariants, offline pytest suite, web typecheck and tests |
| `make dev` | web app on the committed bundles |
| `make probe` | preflight probes (keyless always; keyed ones need `.env`) |
| `make harvest` | keyless harvest of the whole registry (no key, slow, resumable) |
| `make ingest` | keyed Startup backfill (needs `CMC_PRO_API_KEY` in `.env`), resumable |
| `make analyze` | warehouse → statistics → `web/public/data/*.json` → `docs/proof` receipts → README headline |

### Two data tiers

| Tier | Needs | Powers | In this submission |
|---|---|---|---|
| **Universe** | nothing (keyless `/public-api`) | life tables of the whole registry, Lindy test, Cox model on birth covariates, graveyard, dead twins, zombie watchlist, the live certificate | **yes**: every number on the site |
| **Snapshots** | a Startup key, once (`cp .env.example .env`, then `make ingest`) | Top-100/Top-500 cohorts, rank and economic deaths, cycle regimes, rank migration matrix, pre-delisting event study, survivorship backtest | implemented and tested offline, **not run** |

The site picks the tier from the data it finds. Snapshot-tier sections stay hidden until
`make ingest && make analyze` has run. Nothing is mocked in their place.

## CMC API endpoints

**Called to build this dataset** (all keyless; counts from
[`credit_ledger.json`](docs/proof/credit_ledger.json), 287 calls, 383 credits):

| Endpoint | Calls | Used for |
|---|---|---|
| `GET /v1/cryptocurrency/map` (`active`, `inactive`, `untracked`) | 16 | the registry: who lived and who died |
| `GET /v2/cryptocurrency/info` | 148 | `date_added` (birth), `category`, `tags`, `notice` (migration / collapse text), urls for the migration matcher |
| `GET /v3/cryptocurrency/quotes/latest` | 111 | last data point of dead coins (the death date) |
| `GET /v3/cryptocurrency/listings/latest` | 3 | current rank, pairs, volume and market cap of every living coin (zombie watchlist) |
| `GET /v1/global-metrics/quotes/latest` | 2 | live market context |
| `GET /v3/fear-and-greed/historical` | 3 | harvested as macro context; not used by the keyless analytics |
| `GET /v1/altcoin-season-index/historical` | 1 | harvested as macro context; not used by the keyless analytics |
| `GET /v3/index/cmc100-latest` | 1 | harvested as macro context; not used by the keyless analytics |
| `GET /v3/index/cmc100-historical` | 2 | probed; both calls failed (see API feedback A5) |

**Called live by the site** through its server-side proxy (three fixed routes under `/api/cmc/*`,
keyless, cached): `/v1/global-metrics/quotes/latest` for the ticker, and
`/v3/cryptocurrency/quotes/latest` + `/v2/cryptocurrency/info` for certificates and portfolios.
They keep working after the hackathon key reverts to Basic.

**Implemented for the Startup tier, not run for this submission** (`make ingest`):
`/v1/cryptocurrency/listings/historical` (weekly Top-1000 and monthly 5000-deep snapshots since
2013-04-28), `/v1/global-metrics/quotes/historical` (cycle ratio),
`/v2/cryptocurrency/price-performance-stats/latest` (all-time-high drawdown),
`/v1/cryptocurrency/listings/new` and `/v1/key/info` (credit budget receipt).

### Proof of real API calls

* [`docs/proof/`](docs/proof/): real CMC responses (trimmed to a sample, with the SHA-256 of the
  full original body), the probe report, the credit ledger and `manifest.json`.
* `make verify` recomputes every SHA-256, fails on any receipt that is missing from or added to
  the manifest, and scans every file git would commit for an API key.
* Code: [`pipeline/src/actuary/cmc_client.py`](pipeline/src/actuary/cmc_client.py).

### API feedback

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

## Testing

`make test` runs the offline suite: CMC response parsing (v1 dict vs v3 array, string and integer
`error_code`), the client's retry and cache logic against a mock transport, Kaplan–Meier, Greenwood,
median and RMST against `lifelines`, Weibull recovery of k = 0.6 / 1.0 / 1.5 and the LRT, Cox
hazard-ratio recovery and temporal validation, migration-matrix invariants, event definitions,
receipts tamper detection and the secret scan, and an end-to-end run from a synthetic raw cache to
every web bundle. `make web-check` runs the TypeScript checks and the vitest suite (scoring, live
proxy, routes, formatting).

No API key is ever committed: `.env` is git-ignored and only `.env.example` is tracked.

## Repository layout

```
pipeline/              Python 3.11+: ingest, warehouse, analytics, export (package `actuary`)
  src/actuary/         cmc_client, ingest/, transform/, analytics/, receipts, verify, cli
  curated/             hand-verified migrations and exclusion lists
  tests/               offline pytest suite (synthetic data only; no network)
web/                   Next.js 15 app (App Router, D3), reads web/public/data/*.json
docs/                  proof/, methodology.md, api-feedback.md, assets/
raw_cache/             gzip response cache (git-ignored)
```

## Documentation

* [Methodology](docs/methodology.md): definitions, formulas, validation and limitations
* [API feedback](docs/api-feedback.md): 19 issues found in the CMC API while building
* [Proof manifest](docs/proof/manifest.json): every committed receipt and its SHA-256

## License

[MIT](LICENSE). Data © CoinMarketCap, used through its public API. Nothing here is investment advice.
