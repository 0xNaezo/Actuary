import { beforeEach, describe, expect, it } from "vitest";
import { clearLiveCache, coinFromBundles, getLiveCoin, getLiveCoins, getLiveTicker, normalizeLiveCoin, cacheHeaders } from "./live";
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

describe("cacheHeaders", () => {
  it("shortens caching for soft failures", () => {
    expect(cacheHeaders("live", 60, 300)["Cache-Control"]).toContain("s-maxage=60");
    expect(cacheHeaders("cached_snapshot", 60, 300)["Cache-Control"]).toContain("s-maxage=20");
  });
});
