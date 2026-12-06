import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearLiveCache, type LiveDeps } from "./live";
import { fakeLoad, json, router, SUMMARY } from "./testHelpers";

// The route handlers read their dependencies from liveServer ("server-only"); swap in a mocked fetch.
const deps: LiveDeps = { load: fakeLoad({ summary: SUMMARY }), fetchImpl: router([]) };
vi.mock("@/lib/liveServer", () => ({ serverDeps: deps }));

const coinRoute = await import("../app/api/cmc/coin/[id]/route");
const coinsRoute = await import("../app/api/cmc/coins/route");
const tickerRoute = await import("../app/api/cmc/live-ticker/route");
const deltaRoute = await import("../app/api/cmc/death-delta/route");

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  clearLiveCache();
  deps.fetchImpl = router([]);
});

describe("/api/cmc/coin/[id]", () => {
  it("rejects a bad id with 400", async () => {
    expect((await coinRoute.GET(new Request("http://x/api/cmc/coin/abc"), ctx("abc"))).status).toBe(400);
    expect((await coinRoute.GET(new Request("http://x/api/cmc/coin/-1"), ctx("-1"))).status).toBe(400);
  });
  it("answers 404 (not 500) for an unknown id while rate-limited", async () => {
    const r = await coinRoute.GET(new Request("http://x/api/cmc/coin/99"), ctx("99"));
    expect(r.status).toBe(404);
  });
  it("proxies a live coin with cache headers", async () => {
    deps.fetchImpl = router([
      ["quotes/latest", () => json({ status: { error_code: "0" }, data: [{ id: 99, name: "N", symbol: "N", is_active: 1, quote: [{ symbol: "USD", price: 2 }] }] })],
      ["cryptocurrency/info", () => json({ status: { error_code: "0" }, data: { "99": { id: 99, category: "token" } } })],
    ]);
    const r = await coinRoute.GET(new Request("http://x/api/cmc/coin/99"), ctx("99"));
    expect(r.status).toBe(200);
    expect(r.headers.get("X-Actuary-Source")).toBe("live");
    expect(((await r.json()) as { usd: { price: number } }).usd.price).toBe(2);
  });
});

describe("/api/cmc/coins", () => {
  it("requires ids", async () => {
    expect((await coinsRoute.GET(new Request("http://x/api/cmc/coins"))).status).toBe(400);
  });
  it("returns missing ids instead of failing", async () => {
    const r = await coinsRoute.GET(new Request("http://x/api/cmc/coins?ids=5,6"));
    expect(r.status).toBe(200);
    expect(((await r.json()) as { missing: number[] }).missing).toEqual([5, 6]);
  });
});

describe("/api/cmc/live-ticker and /api/cmc/death-delta", () => {
  it("never fail when the keyless pool answers 429 / 1022", async () => {
    const t = await tickerRoute.GET();
    expect(t.status).toBe(200);
    expect(((await t.json()) as { source: string }).source).toBe("cached_snapshot");
    const d = await deltaRoute.GET();
    expect(d.status).toBe(200);
    expect(((await d.json()) as { source: string }).source).toBe("cached_snapshot");
  });
});
