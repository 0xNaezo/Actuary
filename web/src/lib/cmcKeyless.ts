/**
 * Typed client for the CoinMarketCap Keyless Public API (`/public-api/*`).
 * No API key is ever sent. Checks BOTH the HTTP status and status.error_code (int 0 or "0").
 */

export const KEYLESS_BASE = "https://pro-api.coinmarketcap.com/public-api";

/** Endpoints served keyless (from the CMC keyless guide). Used to build copyable curl commands. */
export const KEYLESS_PATHS = new Set([
  "/v2/simple/price",
  "/v3/cryptocurrency/quotes/latest",
  "/v3/cryptocurrency/listings/latest",
  "/v2/cryptocurrency/info",
  "/v1/cryptocurrency/map",
  "/v1/cryptocurrency/categories",
  "/v1/cryptocurrency/category",
  "/v1/global-metrics/quotes/latest",
  "/v2/tools/price-conversion",
  "/v1/exchange/map",
  "/v3/fear-and-greed/latest",
  "/v3/fear-and-greed/historical",
  "/v3/index/cmc100-latest",
  "/v3/index/cmc100-historical",
  "/v3/index/cmc20-latest",
  "/v3/index/cmc20-historical",
  "/v1/altcoin-season-index/latest",
  "/v1/altcoin-season-index/historical",
]);

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface CmcStatus {
  timestamp?: string | null;
  error_code?: number | string | null;
  error_message?: string | null;
  elapsed?: number | null;
  credit_count?: number | null;
}

export interface KeylessResult<T = unknown> {
  ok: boolean;
  httpStatus: number;
  errorCode: string;
  errorMessage: string | null;
  status: CmcStatus | null;
  data: T | null;
  /** true when the anonymous pool is exhausted (HTTP 429 / error_code 1022) */
  rateLimited: boolean;
  url: string;
}

export function statusOk(payload: { status?: CmcStatus | null } | null | undefined): boolean {
  const code = payload?.status?.error_code;
  return String(code ?? "0") === "0";
}

export function buildKeylessUrl(path: string, params: Record<string, string | number | boolean | undefined> = {}): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
  const q = qs.toString();
  return `${KEYLESS_BASE}${path}${q ? `?${q}` : ""}`;
}

export async function keylessGet<T = unknown>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  opts: { fetchImpl?: FetchLike; timeoutMs?: number } = {},
): Promise<KeylessResult<T>> {
  const url = buildKeylessUrl(path, params);
  const fetchImpl = opts.fetchImpl ?? (globalThis.fetch as FetchLike);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 8000);
  try {
    const res = await fetchImpl(url, { headers: { Accept: "application/json" }, signal: ctrl.signal, cache: "no-store" });
    let payload: { data?: T; status?: CmcStatus } | null = null;
    try {
      payload = (await res.json()) as { data?: T; status?: CmcStatus };
    } catch {
      payload = null;
    }
    const status = payload?.status ?? null;
    const errorCode = String(status?.error_code ?? (res.ok ? "0" : res.status));
    const ok = res.ok && statusOk(payload) && payload?.data !== undefined && payload?.data !== null;
    return {
      ok,
      httpStatus: res.status,
      errorCode,
      errorMessage: status?.error_message ?? (ok ? null : `HTTP ${res.status}`),
      status,
      data: ok ? (payload!.data as T) : null,
      rateLimited: res.status === 429 || errorCode === "1022" || errorCode === "1008" || errorCode === "1011",
      url,
    };
  } catch (err) {
    return {
      ok: false,
      httpStatus: 0,
      errorCode: "network",
      errorMessage: err instanceof Error ? err.message : String(err),
      status: null,
      data: null,
      rateLimited: false,
      url,
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface UsdQuote {
  price: number | null;
  market_cap: number | null;
  volume_24h: number | null;
  percent_change_24h: number | null;
  percent_change_7d: number | null;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || typeof v === "boolean") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * v1/v2: quote = { USD: {...} }; v3: quote = [{ id: 2781, symbol: "USD", ... }].
 * Returns a single normalized USD object either way.
 */
export function extractUsdQuote(item: unknown): UsdQuote {
  const empty: UsdQuote = { price: null, market_cap: null, volume_24h: null, percent_change_24h: null, percent_change_7d: null };
  if (!item || typeof item !== "object") return empty;
  const quote = (item as { quote?: unknown }).quote;
  let q: Record<string, unknown> | null = null;
  if (Array.isArray(quote)) {
    q =
      (quote.find((x) => x && typeof x === "object" && ((x as { symbol?: string }).symbol === "USD" || String((x as { id?: unknown }).id) === "2781")) as
        | Record<string, unknown>
        | undefined) ??
      (quote[0] as Record<string, unknown> | undefined) ??
      null;
  } else if (quote && typeof quote === "object") {
    const rec = quote as Record<string, unknown>;
    q = (rec.USD as Record<string, unknown>) ?? (rec["2781"] as Record<string, unknown>) ?? null;
  }
  if (!q) return empty;
  return {
    price: num(q.price),
    market_cap: num(q.market_cap),
    volume_24h: num(q.volume_24h),
    percent_change_24h: num(q.percent_change_24h),
    percent_change_7d: num(q.percent_change_7d),
  };
}

/** v1/v2 return `data` keyed by id; v3 returns an array. Normalize to an array of objects. */
export function asList(data: unknown): Record<string, unknown>[] {
  if (!data) return [];
  if (Array.isArray(data)) return data.filter((x) => x && typeof x === "object") as Record<string, unknown>[];
  if (typeof data === "object") {
    const out: Record<string, unknown>[] = [];
    for (const v of Object.values(data as Record<string, unknown>)) {
      if (Array.isArray(v)) out.push(...(v.filter((x) => x && typeof x === "object") as Record<string, unknown>[]));
      else if (v && typeof v === "object") out.push(v as Record<string, unknown>);
    }
    return out;
  }
  return [];
}

export function curlFor(path: string, params: Record<string, unknown> = {}): string {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") clean[k] = String(v);
  const qs = new URLSearchParams(clean).toString();
  if (KEYLESS_PATHS.has(path)) {
    return `curl -s "${KEYLESS_BASE}${path}${qs ? `?${qs}` : ""}"`;
  }
  return `curl -s -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY" "https://pro-api.coinmarketcap.com${path}${qs ? `?${qs}` : ""}"`;
}
