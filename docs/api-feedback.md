# CMC API feedback

Written while building Actuary: a survival analysis of every asset CoinMarketCap has listed since
2013. Every point below was hit in practice. Each one lists the exact request, what we expected,
what we got, and a suggestion. Raw responses for the observations are committed in
[`docs/proof/`](proof/) (SHA-256 in `manifest.json`), and every call is in
[`credit_ledger.json`](proof/credit_ledger.json).

Legend: 🔴 blocks or silently corrupts an analysis · 🟠 costs real engineering time · 🟡 docs / polish.

---

## A. Observed on the live API (keyless `/public-api`, December 2026)

### A1. 🔴 Keyless `map` silently drops `first_historical_data` / `last_historical_data` for dead coins

```
GET /public-api/v1/cryptocurrency/map?listing_status=inactive&limit=5000&sort=id
    &aux=platform,first_historical_data,last_historical_data,is_active,status
```

* **Expected:** the two dates on every row: they are the only structured "birth" and "death"
  timestamps CMC has. The keyed docs show them for inactive coins.
* **Got:** on keyless calls the dates come back for all **7,756 active** coins and for **none of
  the 1,751 inactive and 29,913 untracked** coins. No error and no warning: the fields are just
  missing. Proof: `map_inactive_sample.json`, `map_untracked_sample.json`, `map_active_sample.json`.
* **Impact:** without a key you cannot date a single death from `map`. We had to recover death dates
  from the top-level `last_updated` of `v3/quotes/latest` (A2), which cost about 75 extra calls.
* **Suggestion:** return the same `aux` fields keyless, or reject the `aux` value with an explicit
  error. Silently dropping requested fields is the worst of both.

### A2. 🔴 `v3/quotes/latest` for inactive coins: `quote[].last_updated` is "now" and `price` is null

```
GET /public-api/v3/cryptocurrency/quotes/latest?id=3473,...&skip_invalid=true
```

```json
{"id": 3473, "name": "OBXcoin", "is_active": 0, "num_market_pairs": 0,
 "last_updated": "2019-04-16T22:12:09.000Z",
 "quote": [{"symbol": "USD", "price": null, "market_cap": null, "volume_24h": 0,
            "last_updated": "2026-12-06T21:18:05.000Z"}]}
```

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
* **Measured:** sustained throughput is about **1 request per 20 s per IP**. The documented
  advice (a brief backoff) does not clear it: we needed 30–60 s waits. Harvesting the registry
  keylessly (map + quotes + info for ~39k ids) takes hours.
* **Suggestion:** document 1022 next to 1011, state the pool size, and send `Retry-After` and
  `X-RateLimit-*` headers on 429s so clients can pace without guessing.

### A4. 🟠 Most dead coins are `untracked`, not `inactive`, and the docs define neither in terms of history

* `map` statuses: **7,756 active · 1,751 inactive · 29,913 untracked**. The docs describe
  `untracked` as "listed but do not yet meet methodology requirements", which reads like coins that
  *never* traded. In practice thousands of them have years of market history and a stale
  `last_updated`, so they are dead coins too.
* **Impact:** a "dead coins = inactive" analysis undercounts deaths several times over. We treat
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
  as a string (`{"id": "1027", "name": "Ethereum"}`). This held in **2,054 of 2,054** tokens present
  in both responses (e.g. id 13827). A join on `platform.id` across the two endpoints silently
  matches nothing.
* **Native coins get a platform in `v2/info`.** `map` correctly returns `platform: null` for
  Bitcoin, Litecoin, XRP, Dogecoin and Peercoin. `v2/info` gives Bitcoin, Litecoin, XRP and
  Dogecoin a platform pointing at *themselves*, and gives Peercoin an Ethereum contract (a bridged
  representation). Overall, **233 of 1,721** `category: "coin"` rows in our harvest carry a
  platform.
* **Impact:** "is this a token?" depends on which endpoint you ask. Actuary uses `category` first,
  falls back to `map.platform`, and never reads `v2/info.platform`.
* **Suggestion:** one id space (and one type) for `platform.id` everywhere, and `platform: null`
  for native assets in `v2/info`.

### A7. 🟡 `price-performance-stats/latest` is keyless-blocked (403 1005)

It is not in the keyless list, which is fine. But it is the only endpoint that gives an
all-time high, which is the most natural "is this coin dying?" signal. A keyless ATH (even just
the `all_time` period) would make zombie screens possible without a key.

### A8. 🟡 A dead coin's pre-death profile is unrecoverable from `quotes/latest`

For inactive coins, `num_market_pairs` and `volume_24h` are zeroed and `price` and `market_cap` are
null (A2). The last *real* liquidity of a coin before it died is only available from the weekly
`listings/historical` snapshots, which are keyed. The keyless tier therefore cannot answer "what
did coins look like right before they died?". Our keyless watchlist falls back to absolute rules.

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
   `date_launched` (info, mostly null) and `first_historical_data` (map). They disagree for
   thousands of assets (measured table below).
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
   (`/v1/exchange/listings/latest`), which returns `403 (1006)` on the Startup plan issued for the
   hackathon.
10. 🟠 **Startup keys revert to Basic before judging (10–25 December).** A project that calls Startup
    endpoints at demo time breaks exactly while it is being judged. Actuary avoids this: the backfill
    runs once, and the live demo uses only keyless endpoints. Suggestion: keep hackathon keys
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
