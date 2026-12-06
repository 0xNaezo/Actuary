import { describe, expect, it, vi } from "vitest";
import { asList, buildKeylessUrl, curlFor, extractUsdQuote, keylessGet, statusOk, type FetchLike } from "./cmcKeyless";

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("extractUsdQuote", () => {
  it("reads the v1/v2 object form quote.USD", () => {
    expect(extractUsdQuote({ quote: { USD: { price: 2, market_cap: "300", volume_24h: 4 } } })).toMatchObject({ price: 2, market_cap: 300, volume_24h: 4 });
  });
  it("reads the v3 array form quote[]", () => {
    const q = extractUsdQuote({ quote: [{ id: 2790, symbol: "EUR", price: 9 }, { id: 2781, symbol: "USD", price: 1.5, market_cap: 10, volume_24h: null }] });
    expect(q).toMatchObject({ price: 1.5, market_cap: 10, volume_24h: null });
  });
  it("is null-safe", () => {
    expect(extractUsdQuote(null).price).toBeNull();
    expect(extractUsdQuote({ quote: [] }).price).toBeNull();
    expect(extractUsdQuote({ quote: { USD: { price: "n/a" } } }).price).toBeNull();
  });
});

describe("status handling", () => {
  it("accepts int 0 and string '0' error codes", () => {
    expect(statusOk({ status: { error_code: 0 } })).toBe(true);
    expect(statusOk({ status: { error_code: "0" } })).toBe(true);
    expect(statusOk({ status: { error_code: 1022 } })).toBe(false);
    expect(statusOk({ status: { error_code: "1006" } })).toBe(false);
  });
  it("normalises dict and list data", () => {
    expect(asList({ "1": { id: 1 }, "2": [{ id: 2 }, { id: 3 }] }).map((x) => x.id)).toEqual([1, 2, 3]);
    expect(asList([{ id: 4 }, null]).length).toBe(1);
    expect(asList(null)).toEqual([]);
  });
  it("builds keyless URLs and never puts a key in a keyless curl", () => {
    expect(buildKeylessUrl("/v1/global-metrics/quotes/latest")).toBe("https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest");
    expect(buildKeylessUrl("/v3/cryptocurrency/quotes/latest", { id: "1,2", empty: "" })).toContain("id=1%2C2");
    expect(curlFor("/v1/cryptocurrency/map", { listing_status: "inactive" })).not.toContain("X-CMC_PRO_API_KEY");
    expect(curlFor("/v1/cryptocurrency/listings/historical", { date: "2018-01-07" })).toContain("$CMC_PRO_API_KEY");
  });
});

describe("keylessGet", () => {
  it("returns data on success and sends no API key header", async () => {
    const f = vi.fn<FetchLike>(async () => json({ status: { error_code: "0", timestamp: "2026-12-06T00:00:00Z", credit_count: 1 }, data: { a: 1 } }));
    const r = await keylessGet("/v1/global-metrics/quotes/latest", {}, { fetchImpl: f });
    expect(r.ok).toBe(true);
    expect(r.data).toEqual({ a: 1 });
    expect(r.status?.timestamp).toBe("2026-12-06T00:00:00Z");
    const init = f.mock.calls[0][1] as RequestInit;
    expect(JSON.stringify(init.headers ?? {})).not.toMatch(/X-CMC_PRO_API_KEY/i);
    expect(f.mock.calls[0][0]).toMatch(/^https:\/\/pro-api\.coinmarketcap\.com\/public-api\//);
  });
  it("flags HTTP 429 / error_code 1022 as a soft rate limit", async () => {
    const r = await keylessGet("/v1/global-metrics/quotes/latest", {}, { fetchImpl: async () => json({ status: { error_code: 1022, error_message: "rate limited" } }, 429) });
    expect(r.ok).toBe(false);
    expect(r.rateLimited).toBe(true);
    expect(r.errorCode).toBe("1022");
    expect(r.httpStatus).toBe(429);
  });
  it("treats HTTP 200 with a non-zero error_code as a failure", async () => {
    const r = await keylessGet("/v2/cryptocurrency/info", { id: 1 }, { fetchImpl: async () => json({ status: { error_code: 400, error_message: "Invalid value for id" }, data: {} }) });
    expect(r.ok).toBe(false);
    expect(r.errorMessage).toBe("Invalid value for id");
    expect(r.data).toBeNull();
  });
  it("survives network errors and non-JSON bodies", async () => {
    const r1 = await keylessGet("/v1/global-metrics/quotes/latest", {}, { fetchImpl: async () => Promise.reject(new Error("ECONNRESET")) });
    expect(r1).toMatchObject({ ok: false, errorCode: "network", httpStatus: 0 });
    const r2 = await keylessGet("/v1/global-metrics/quotes/latest", {}, { fetchImpl: async () => new Response("<html>bad gateway</html>", { status: 502 }) });
    expect(r2).toMatchObject({ ok: false, httpStatus: 502, errorCode: "502" });
  });
});
