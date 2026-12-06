import { beforeEach, describe, expect, it } from "vitest";
import { clearLiveCache, coinFromBundles, getDeathDelta, getLiveCoin, getLiveCoins, getLiveTicker, normalizeLiveCoin, cacheHeaders } from "./live";
import { fakeLoad, json, router, SUMMARY } from "./testHelpers";
import type { BundleMap } from "./data";

const OK = (data: unknown, extra: Record<string, unknown> = {}) => json({ status: { error_code: 0, timestamp: "2026-12-10T10:00:00.000Z", credit_count: 1, elapsed: 12, ...extra }, data });

const DIRECTORY = {
  columns: ["id", "name", "symbol", "slug", "rank", "is_active"],
  rows: [
    [1, "Bitcoin", "BTC", "bitcoin", 1, 1],
    [777, "Ghost", "GST", "ghost", null, 0],
  ],
} as unknown as BundleMap["coin_directory"];
const FEATURES = {
  columns: ["id", "birth", "category", "platform", "infinite_supply", "mineable", "rank", "pairs", "volume_24h", "market_cap"],
  rows: [[1, "2013-04-28", "coin", null, 0, 1, 1, 12000, 3e10, 1.8e12]],
  as_of: "2026-12-09",
} as unknown as BundleMap["coin_features"];

beforeEach(() => clearLiveCache());

describe("getLiveTicker", () => {
  it("returns live global metrics", async () => {
    const f = router([["global-metrics", () => OK({ active_cryptocurrencies: 9100, total_cryptocurrencies: 30100, quote: { USD: { total_market_cap: 3e12 } } })]]);
    const t = await getLiveTicker({ load: fakeLoad({ summary: SUMMARY }), fetchImpl: f });
    expect(t.source).toBe("live");
    expect(t.active_cryptocurrencies).toBe(9100);
    expect(t.total_market_cap).toBe(3e12);
    expect(t.timestamp).toBe("2026-12-10T10:00:00.000Z");
  });
  it("falls back to the frozen snapshot on 429 / 1022 and never throws", async () => {
    const t = await getLiveTicker({ load: fakeLoad({ summary: SUMMARY }), fetchImpl: router([]) });
    expect(t.source).toBe("cached_snapshot");
    expect(t.active_cryptocurrencies).toBe(9000);
    expect(t.total_market_cap).toBeNull();
  });
  it("falls back with nulls when there is no summary either", async () => {
    const t = await getLiveTicker({ load: fakeLoad({}), fetchImpl: async () => Promise.reject(new Error("offline")) });
    expect(t.source).toBe("cached_snapshot");
    expect(t.active_cryptocurrencies).toBeNull();
    expect(t.timestamp).toBe(""); // never pretend the snapshot is from "now"
  });
  it("caches live answers (one upstream call for two requests)", async () => {
    const f = router([["global-metrics", () => OK({ active_cryptocurrencies: 1, total_cryptocurrencies: 2, quote: { USD: {} } })]]);
    const deps = { load: fakeLoad({}), fetchImpl: f, now: () => 1_000 };
    await getLiveTicker(deps);
    await getLiveTicker(deps);
    expect(f.calls.length).toBe(1);
  });
});

describe("normalizeLiveCoin", () => {
  it("merges v3 quotes and v2 info; native coins have no platform", () => {
    const c = normalizeLiveCoin(
      1,
      { id: 1, name: "Bitcoin", symbol: "BTC", slug: "bitcoin", cmc_rank: 1, num_market_pairs: 12000, is_active: 1, date_added: "2013-04-28T00:00:00.000Z", platform: null, quote: [{ symbol: "USD", price: 100000, market_cap: 2e12, volume_24h: 5e10 }], tags: [{ slug: "mineable" }] },
      { id: 1, category: "coin", platform: { id: 1, name: "Bitcoin" }, tags: ["store-of-value"], notice: "", date_launched: "2010-07-13T00:00:00.000Z", logo: "x.png" },
      [],
    );
    expect(c.platform).toBeNull();
    expect(c.category).toBe("coin");
    expect(c.usd.price).toBe(100000);
    expect(c.tags.sort()).toEqual(["mineable", "store-of-value"]);
    expect(c.notice).toBeNull();
    expect(c.is_active).toBe(true);
  });
  it("keeps the token platform", () => {
    const c = normalizeLiveCoin(5, { id: 5, is_active: 1, platform: { id: 1027, name: "Ethereum" }, quote: { USD: { price: 1 } } }, { id: 5, category: "token" }, []);
    expect(c.platform).toEqual({ id: 1027, name: "Ethereum" });
    expect(c.usd.price).toBe(1);
  });
});

describe("getLiveCoin / getLiveCoins", () => {
  it("returns a live coin with raw excerpts and the offline birth date", async () => {
    const f = router([
      ["/v3/cryptocurrency/quotes/latest", () => OK([{ id: 1, name: "Bitcoin", symbol: "BTC", is_active: 1, cmc_rank: 1, num_market_pairs: 12000, quote: [{ symbol: "USD", price: 1 }] }])],
      ["/v2/cryptocurrency/info", () => OK({ "1": { id: 1, category: "coin", description: "long text" } })],
    ]);
    const c = await getLiveCoin(1, { load: fakeLoad({ coin_directory: DIRECTORY, coin_features: FEATURES }), fetchImpl: f });
    expect(c?.source).toBe("live");
    expect(c?.first_historical_data).toBe("2013-04-28");
    expect((c?.raw?.info as { description?: string }).description).toBeUndefined();
    expect(f.calls.every((u) => u.startsWith("https://pro-api.coinmarketcap.com/public-api/"))).toBe(true);
  });
  it("falls back to the bundles when rate-limited", async () => {
    const c = await getLiveCoin(1, { load: fakeLoad({ coin_directory: DIRECTORY, coin_features: FEATURES }), fetchImpl: router([]) });
    expect(c?.source).toBe("cached_snapshot");
    expect(c?.name).toBe("Bitcoin");
    expect(c?.num_market_pairs).toBe(12000);
    expect(c?.category).toBe("coin");
    expect(c?.platform).toBeNull();
    expect(c?.error).toMatch(/1022/);
  });
  it("returns null for an id that is neither live nor in the dataset", async () => {
    expect(await getLiveCoin(424242, { load: fakeLoad({}), fetchImpl: router([]) })).toBeNull();
  });
  it("reports inactive dataset coins as inactive", () => {
    expect(coinFromBundles(777, { load: fakeLoad({ coin_directory: DIRECTORY }) }, "x")?.is_active).toBe(false);
  });
  it("batches ids and lists the missing ones", async () => {
    const r = await getLiveCoins([1, 424242, 1, -3], { load: fakeLoad({ coin_directory: DIRECTORY, coin_features: FEATURES }), fetchImpl: router([]) });
    expect(r.source).toBe("cached_snapshot");
    expect(r.coins.map((c) => c.id)).toEqual([1]);
    expect(r.missing).toEqual([424242]);
    expect((await getLiveCoins([], { load: fakeLoad({}) })).source).toBe("error");
  });
});

describe("getDeathDelta", () => {
  const PRE = {
    death_profile: { n: 0, pairs_median: null, pairs_share_le1: null, volume_median: null, volume_share_lt_1k: null, mcap_median: null, last_rank_median: null },
    watchlist: [
      { id: 50, name: "Zombie", symbol: "ZMB", rank: 3000, pairs: 1, volume_24h: 10, market_cap: 1000, age_years: 4, score: 0.9 },
      { id: 51, name: "Alive", symbol: "ALV", rank: 2000, pairs: 3, volume_24h: 100, market_cap: 10000, age_years: 2, score: 0.8 },
    ],
    watchlist_counts: { active_total: 9000, zombie_profile: 2, pairs_le1: 1, volume_lt_1k: 1 },
  } as unknown as BundleMap["pre_delisting"];

  it("computes the delta and flags watchlist coins that lost all pairs", async () => {
    const f = router([
      ["global-metrics", () => OK({ active_cryptocurrencies: 8990, total_cryptocurrencies: 30005, quote: { USD: {} } })],
      [
        "/v3/cryptocurrency/quotes/latest",
        () =>
          OK([
            { id: 50, name: "Zombie", symbol: "ZMB", is_active: 1, num_market_pairs: 0, last_updated: "2026-12-10" },
            { id: 51, name: "Alive", symbol: "ALV", is_active: 1, num_market_pairs: 3 },
          ]),
      ],
    ]);
    const d = await getDeathDelta({ load: fakeLoad({ summary: SUMMARY, pre_delisting: PRE }), fetchImpl: f });
    expect(d.source).toBe("live");
    expect(d.inactive_at_freeze).toBe(21000);
    expect(d.inactive_now).toBe(21015);
    expect(d.delta_inactive).toBe(15);
    expect(d.watchlist_checked).toBe(2);
    expect(d.newly_inactive.map((x) => x.symbol)).toEqual(["ZMB"]);
    expect(d.status.map((s) => s.error_code)).toEqual(["0", "0"]);
    expect(f.calls.length).toBe(2);
  });
  it("degrades to the snapshot when the pool is busy", async () => {
    const d = await getDeathDelta({ load: fakeLoad({ summary: SUMMARY, pre_delisting: PRE }), fetchImpl: router([]) });
    expect(d.source).toBe("cached_snapshot");
    expect(d.inactive_now).toBeNull();
    expect(d.delta_inactive).toBeNull();
    expect(d.status[1].http_status).toBe(429);
    expect(d.status[1].error_code).toBe("1022");
    expect(d.note).toMatch(/1022/);
  });
});

describe("cacheHeaders", () => {
  it("shortens caching for soft failures", () => {
    expect(cacheHeaders("live", 60, 300)["Cache-Control"]).toContain("s-maxage=60");
    expect(cacheHeaders("cached_snapshot", 60, 300)["Cache-Control"]).toContain("s-maxage=20");
  });
});
