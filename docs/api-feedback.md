# CMC API feedback

Written while building Actuary: a survival analysis of every asset CoinMarketCap has listed since
2013. Every point in section A was hit in practice on the live API. Each one lists the request, what
we expected, what we got, and a suggestion. Section B comes from reading the documentation and the
plan matrix while designing the keyed backfill, which this submission did not run. Raw responses for the observations are committed in
[`docs/proof/`](proof/) (SHA-256 in `manifest.json`), and every call is in
[`credit_ledger.json`](proof/credit_ledger.json).

Legend: 🔴 blocks or silently corrupts an analysis · 🟠 costs real engineering time · 🟡 docs / polish.

---

## A. Observed on the live API (keyless `/public-api`, December 2026)

### A1. 🔴 Keyless `map` silently drops `first_historical_data` / `last_historical_data` for dead coins

```
GET /public-api/v1/cryptocurrency/map?listing_status=active&start=1&limit=5000&sort=id
    &aux=platform,first_historical_data,last_historical_data,is_active,status
GET /public-api/v1/cryptocurrency/map?listing_status=untracked&start=1&limit=5000&sort=id
    &aux=platform,first_historical_data,last_historical_data,is_active,status
GET /public-api/v1/cryptocurrency/map?listing_status=inactive&limit=100
    &aux=first_historical_data,last_historical_data,is_active,status
```

The `inactive` sample is a separate 100-row call; the full `inactive` harvest used the same
parameters as the other two.

* **Expected:** the two dates on every row: they are the only structured "birth" and "death"
  timestamps CMC has. The keyed docs show them for inactive coins.
* **Got:** on keyless calls the dates come back for all **7,756 active** coins and for **none of
  the 1,751 inactive and 29,913 untracked** coins. No error and no warning: the fields are just
  missing. Proof: `map_inactive_sample.json`, `map_untracked_sample.json`, `map_active_sample.json`.
* **Impact:** without a key you cannot date a single death from `map`. We had to recover death dates
  from the top-level `last_updated` of `v3/quotes/latest` (A2), which cost about 80 extra calls
  (31,664 dead ids at 400 per call).
* **Suggestion:** return the same `aux` fields keyless, or reject the `aux` value with an explicit
  error. Silently dropping requested fields is the worst of both.

### A2. 🔴 `v3/quotes/latest` for inactive coins: `quote[].last_updated` is "now" and `price` is null

```
GET /public-api/v3/cryptocurrency/quotes/latest?id=21821,21823,...,22312&skip_invalid=true
```

```json
{"id": 21821, "name": "ScarFace Lion", "is_active": 0, "num_market_pairs": 1,
 "last_updated": "2023-05-22T18:30:00.000Z",
 "quote": [{"symbol": "USD", "price": null, "market_cap": null, "volume_24h": 0,
            "last_updated": "2026-12-06T22:08:02.000Z"}]}
```

All 40 rows kept in `quotes_latest_inactive_sample.json` look like this: a stale top-level
`last_updated`, `price: null`, and a quote stamped with the request time. These ids are mostly
`untracked`; `inactive` ids such as OBXcoin (id 3473, last update 2019-04-16, see
`graveyard_index.json`) come back the same way, with `num_market_pairs: 0` as well.

* The changelog (v1.17.0) promises that quotes/latest "will continue to return the last updated
  price data for cryptocurrency that have transitioned to an inactive state ... identified as
  having a num_market_pairs of 0 and a stale last_updated date".
* **Got:** the last price is gone (`null`), and the *quote's* `last_updated` is the request time.
  Only the top-level `last_updated` is stale. A client that reads the quote object, as every SDK
  does, will conclude that a coin dead since 2019 was updated a second ago.
* **Suggestion:** keep the last real price and its real timestamp inside `quote[]`, or add an
  explicit `last_historical_data` / `delisted_at` field to the quote payload.

### A3. 🔴 Error `1022` on the keyless pool is undocumented

```
HTTP 429 {"status": {"error_code": 1022, ...}}
```

* The error table documents `1011 IP_RATE_LIMIT_REACHED`, and the keyless guide says only "back off
  and retry with exponential backoff". The pool actually answers with **1022**, which appears
  nowhere in the docs.
* **Measured:** sustained throughput is about **1 request per 20 s per IP**. Even at that pace,
  **71 of our 287** keyless calls were answered with 1022 (see `credit_ledger.json`). The
  documented advice (a brief backoff) does not clear it: we needed 30–60 s waits. Harvesting the
  registry keylessly (map + quotes + info for 39,420 ids) took about two hours.
* **Suggestion:** document 1022 next to 1011, state the pool size, and send `Retry-After` and
  `X-RateLimit-*` headers on 429s so clients can pace without guessing.

### A4. 🟠 Most dead coins are `untracked`, not `inactive`, and the docs define neither in terms of history

* `map` statuses: **7,756 active · 1,751 inactive · 29,913 untracked**. The docs describe
  `untracked` as "listed but do not yet meet methodology requirements", which reads like coins that
  *never* traded. In practice **25,218 of the 29,913** untracked ids have market history in
  `v3/quotes/latest` (a stale top-level `last_updated`). **12,973** of them traded for more than a
  year and **4,052** for more than three years before going quiet. They are dead coins, and there
  are 16 times more of them than `inactive` ones (1,587 inactive ids with history).
* **Impact:** a "dead coins = inactive" analysis sees about 6% of the deaths. We treat
  `untracked` coins with market history as dead and drop untracked coins with none
  (`dropped.never_traded`).
* **Suggestion:** split the state (`untracked_never_traded` vs `untracked_formerly_tracked`), or
  add `ever_tracked: bool` to `map`.

### A5. 🟠 `cmc100-historical` caps `count` at 10, without saying so in the docs

```
GET /public-api/v3/index/cmc100-historical?count=1000&interval=daily
→ 400 "'count' should be a positive number in range [1, 10]"
```

The reference does not mention the range. Ten points is not a "historical" series. Suggestion:
document the bound and allow `time_start` / `time_end` paging like the other historical endpoints.

### A6. 🟠 `platform` means different things in `map` and `v2/info`

* **Different id spaces and types.** In `map`, `platform.id` is the *platform* id as an integer
  (`{"id": 1, "name": "Ethereum"}`). In `v2/info`, the same object carries the *cryptocurrency* id
  as a string (`{"id": "1027", "name": "Ethereum"}`). This held in **30,284 of 30,284** rows that
  have a platform in both responses (e.g. id 13827). A join on `platform.id` across the two endpoints silently
  matches nothing.
* **Native coins get a platform in `v2/info`.** `map` correctly returns `platform: null` for
  Bitcoin, Litecoin, XRP, Dogecoin and Peercoin. `v2/info` gives Bitcoin, Litecoin, XRP and
  Dogecoin a platform pointing at *themselves* (Dogecoin with `token_address` `0xeeee…eeee`), and
  gives Peercoin an Ethereum contract (a bridged representation). Across the whole registry,
  **590 of 3,055** `category: "coin"` rows carry a platform in `v2/info` (218 of them pointing at
  themselves), while `map` has `platform: null` for all 590.
* **Impact:** "is this a token?" depends on which endpoint you ask. Actuary uses `category` first,
  falls back to `map.platform`, and never reads `v2/info.platform`.
* **Suggestion:** one id space (and one type) for `platform.id` everywhere, and `platform: null`
  for native assets in `v2/info`.

### A7. 🟡 `price-performance-stats/latest` is not available keyless

It is not in the keyless endpoint list (we did not call it), which is fine. But it is the only endpoint that gives an
all-time high, which is the most natural "is this coin dying?" signal. A keyless ATH (even just
the `all_time` period) would make zombie screens possible without a key.

### A8. 🟡 A dead coin's pre-death profile is unrecoverable from `quotes/latest`

For every dead coin, `price` and `market_cap` are null and `volume_24h` is almost always 0 (A2).
For `inactive` coins `num_market_pairs` is zeroed too (1,539 of the 1,571 we class as
`liquidity_dryup`); `untracked` coins keep their last pair count (only 362 of 24,003 show 0). The
last *real* price and volume of a coin before it died are only available from the weekly
`listings/historical` snapshots, which are keyed. The keyless tier therefore cannot answer "what
did coins look like right before they died?". Our keyless watchlist falls back to absolute rules.

---

### A9. 🔴 `infinite_supply` is only maintained for live listings

```
GET /public-api/v3/cryptocurrency/quotes/latest?id=<dead ids>   (31,664 inactive/untracked rows)
GET /public-api/v3/cryptocurrency/listings/latest               (7,766 active rows)
```

(`listings/latest` was paged six minutes after `map` counted 7,756 active ids, so the two counts
differ by ten.)

| | `infinite_supply: true` | `false` with `max_supply: null` |
|---|---|---|
| active (listings) | 268 (3.5%) | 2,784 |
| dead (quotes) | 74 (0.2%) | 10,802 |

* Within every listing year from 2013 to 2023 the flag is True for 1.8–10.3% of the coins still
  alive and for at most 0.1% of the coins that died. A dead coin is reported as `false` even when
  its `max_supply` is `null` (10,802 rows), so `false` here means "not maintained", not "capped".
* **Impact:** anyone who uses the flag as a feature "discovers" that infinite-supply coins almost
  never die: a Cox model gave it a hazard ratio of 0.17. The outcome wrote the covariate. Actuary
  drops it from every model (methodology §5).
* **Suggestion:** freeze supply fields at deactivation and return `null` (unknown) rather than
  `false` when CMC no longer maintains them.

---

## B. Found in the documentation while designing the backfill

1. 🟠 **`quote` changes shape between v1 and v3 of the same resource.** `listings/historical` (v1)
   returns `quote.USD` as a dict and `listings/latest` (v3) returns `quote: [{symbol: "USD", ...}]`.
   The same domain object needs two parsers (`pipeline/src/actuary/normalize.py`).
2. 🟡 **No response schema for `GET /v3/cryptocurrency/listings/latest`.** The OpenAPI reference
   shows `type: object`, so SDK generators miss the `quote[]` array until a live call.
3. 🔴 **No machine-readable deactivation reason or successor.** Inactive rows have no
   `deactivation_reason` (delisted / exploit / migrated / merged) and no `successor_id`. Migration
   information lives only in the free-text Markdown `notice` of `v2/info`, so we had to build a
   regex classifier, a heuristic matcher and a hand-curated registry
   (`pipeline/curated/migrations.json`) to stop MATIC→POL or FTM→S from counting as deaths.
4. 🟠 **Three "birth" dates with undocumented semantics:** `date_added` (listings/info),
   `date_launched` (info) and `first_historical_data` (map). Measured on all **7,756 active coins**
   (keyless `map` + `v2/info`, 6 December 2026):

   | Comparison | Coins |
   |---|---|
   | `first_historical_data` within 1 day of `date_added` | 4,111 (53.0%) |
   | `first_historical_data` more than 30 days **after** `date_added` | 845 (10.9%) |
   | `first_historical_data` more than 30 days **before** `date_added` | 687 (8.9%) |
   | gap larger than a year | 296 (3.8%) |
   | `date_launched` present | 5,106 (65.8%) |
   | `date_launched` more than 30 days before `date_added` | 2,025 |

   * Price history *before* the listing: VIN (id 39806) was added on 2026-03-24, but its history
     starts on 2022-08-01.
   * Coins that came back from the dead: Luckycoin (id 22) and Junkcoin (id 26) were added on
     2013-06-14, but their `first_historical_data` is in late 2024. The ids were revived, and `map` dates
     their history from the revival rather than the original listing.
   * Bitcoin's `date_added` is 2010-07-13, three years before CMC's first ranking snapshot
     (2013-04-28).

   Actuary uses `date_added` as birth because it exists for dead and living coins alike.
   Suggestion: document what each date means, and expose `relisted_at` for revived ids.
5. 🟠 **Historical `tags` are limited to `mineable`** in `listings/historical` ("Currently only a
   mineable tag will be returned"). Point-in-time sector analysis therefore has to use today's tags
   from `v2/info`, which is look-ahead bias.
6. 🟡 **Inconsistent batch billing.** Since v3.0.5 the listing endpoints bill 1 credit per 250 coins,
   but `/v1/cryptocurrency/listings/historical` still bills 1 credit per 100.
7. 🟡 **Keyless endpoint count disagrees.** The keyless guide lists 18 Standard + 17 DEX endpoints;
   the changelog (v3.0.2) says 19 Standard.
8. 🟡 **Copy-paste error in `/v3/cryptocurrency/quotes/historical`.** `market_cap` is described as
   "Number of market pairs available at the current historical interval".
9. 🟠 **Track brief vs plan.** The Data & Visualisation track suggests `exchange listings`
   (`/v1/exchange/listings/latest`), which the plan matrix does not include in the Startup plan
   issued for the hackathon.
10. 🟠 **Startup keys revert to Basic before judging (10–25 December).** A project that calls Startup
    endpoints at demo time breaks exactly while it is being judged. Actuary avoids this: the keyed
    backfill is a one-off batch job (not run for this submission), and the live demo uses only
    keyless endpoints. Suggestion: keep hackathon keys
    read-only until judging ends, or say so prominently in the brief.

---

## C. What worked well

* **The archive is the product.** Very few data vendors keep dead assets queryable with their
  dates, `notice` and metadata. CMC keeps ~31k of them. That is what makes an honest, survivorship-free
  life table possible at all.
* `v2/info` accepts `skip_invalid=true` and large id batches, and it returns `notice` for dead
  coins, which is crucial for the migration filter.
* The keyless `/public-api` mirror really is a drop-in: same envelope, same parser. Actuary's live
  certificate (`/api/cmc/coin/[id]`) runs keyless only, so it keeps working after the key expires.
* `status.credit_count` on every response makes exact cost accounting trivial
  (see `credit_ledger.json`).
