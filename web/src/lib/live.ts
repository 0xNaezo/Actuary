/**
 * Core logic of the live keyless layer (/api/cmc/*). Pure functions with injectable fetch and
 * bundle loader, so route handlers stay thin and everything is unit-testable offline.
 * Graceful degradation: rate limits (429 / 1022) and network failures return the frozen snapshot
 * with source "cached_snapshot"; the app never crashes because the public API is busy.
 */
import { asList, extractUsdQuote, keylessGet, type FetchLike, type KeylessResult } from "./cmcKeyless";
import type { BundleMap, BundleName } from "./data";
import type { DeathDelta, LiveCoin, LiveCoins, LiveTicker } from "./types";

export interface LiveDeps {
  fetchImpl?: FetchLike;
  load: <K extends BundleName>(name: K) => BundleMap[K] | null;
  now?: () => number;
}

/* ------------------------------------------------------------------ tiny TTL cache */
const memo = new Map<string, { exp: number; value: unknown }>();
export function clearLiveCache(): void {
  memo.clear();
}
async function cached<T>(key: string, ttlMs: number, now: number, fn: () => Promise<{ value: T; cacheable: boolean }>): Promise<T> {
  const hit = memo.get(key);
  if (hit && hit.exp > now) return hit.value as T;
  const { value, cacheable } = await fn();
  // soft failures are cached briefly so we do not hammer a rate-limited pool
  memo.set(key, { exp: now + (cacheable ? ttlMs : Math.min(ttlMs, 20_000)), value });
  return value;
}

function n(v: unknown): number | null {
  if (v === null || v === undefined || typeof v === "boolean") return null;
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : null;
}
function s(v: unknown): string | null {
  return typeof v === "string" && v.length ? v : null;
}

/* ------------------------------------------------------------------ live ticker */
export async function getLiveTicker(deps: LiveDeps): Promise<LiveTicker> {
  const now = deps.now?.() ?? Date.now();
  return cached("ticker", 120_000, now, async () => {
    const r = await keylessGet<Record<string, unknown>>("/v1/global-metrics/quotes/latest", {}, { fetchImpl: deps.fetchImpl });
    if (r.ok && r.data) {
      const d = r.data;
      const usd = ((d.quote as Record<string, unknown> | undefined)?.USD ?? {}) as Record<string, unknown>;
      return {
        cacheable: true,
        value: {
          source: "live",
          timestamp: s(r.status?.timestamp) ?? new Date(now).toISOString(),
          active_cryptocurrencies: n(d.active_cryptocurrencies),
          total_cryptocurrencies: n(d.total_cryptocurrencies),
          active_market_pairs: n(d.active_market_pairs),
          total_market_cap: n(usd.total_market_cap),
          total_volume_24h: n(usd.total_volume_24h),
          past_24h_incremental_crypto_number: n(d.past_24h_incremental_crypto_number),
          past_7d_incremental_crypto_number: n(d.past_7d_incremental_crypto_number),
          past_30d_incremental_crypto_number: n(d.past_30d_incremental_crypto_number),
          credit_count: n(r.status?.credit_count),
          elapsed: n(r.status?.elapsed),
        },
      };
    }
    return { cacheable: false, value: tickerFallback(deps, now) };
  });
}

export function tickerFallback(deps: LiveDeps, _now?: number): LiveTicker {
  const summary = deps.load("summary");
  const snap = summary?.universe.live_snapshot;
  return {
    source: "cached_snapshot",
    // the snapshot time only; never "now" (an empty string means no snapshot exists)
    timestamp: snap?.timestamp ?? summary?.generated_at ?? "",
    active_cryptocurrencies: snap?.active_cryptocurrencies ?? summary?.universe.active ?? null,
    total_cryptocurrencies: snap?.total_cryptocurrencies ?? summary?.universe.total ?? null,
    active_market_pairs: null,
    total_market_cap: null,
    total_volume_24h: null,
    past_24h_incremental_crypto_number: null,
    past_7d_incremental_crypto_number: null,
    past_30d_incremental_crypto_number: null,
    credit_count: null,
    elapsed: null,
  };
}

/* ------------------------------------------------------------------ coin(s) */
function tagSlugs(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => (typeof t === "string" ? t : t && typeof t === "object" ? String((t as { slug?: unknown }).slug ?? "") : ""))
    .filter(Boolean);
}

/** Merge a v3 quotes/latest item and a v2 info item into one LiveCoin. */
export function normalizeLiveCoin(
  id: number,
  q: Record<string, unknown> | null,
  info: Record<string, unknown> | null,
  statuses: LiveCoin["status"],
): LiveCoin {
  const usd = extractUsdQuote(q);
  const category = s(info?.category);
  // v2/info reports a self-platform for some native coins (e.g. Bitcoin -> Bitcoin) and bridged
  // platforms for others; trust the listing platform and treat category "coin" as native.
  const rawPlatform = (q?.platform ?? (category === "token" ? info?.platform : null)) as Record<string, unknown> | null | undefined;
  const platform =
    category === "coin" || !rawPlatform || typeof rawPlatform !== "object"
      ? null
      : { id: n(rawPlatform.id) ?? 0, name: s(rawPlatform.name) ?? "Unknown" };
  const isActiveRaw = q?.is_active ?? (info?.status === "active" ? 1 : info?.status ? 0 : 1);
  const tags = Array.from(new Set([...tagSlugs(q?.tags), ...tagSlugs(info?.tags)]));
  const infinite = q?.infinite_supply ?? info?.infinite_supply;
  return {
    source: "live",
    id,
    name: s(q?.name) ?? s(info?.name) ?? `#${id}`,
    symbol: s(q?.symbol) ?? s(info?.symbol) ?? "",
    slug: s(q?.slug) ?? s(info?.slug) ?? "",
    category: category === "coin" || category === "token" ? category : null,
    is_active: isActiveRaw === 1 || isActiveRaw === true || isActiveRaw === "1",
    cmc_rank: n(q?.cmc_rank),
    num_market_pairs: n(q?.num_market_pairs),
    date_added: s(q?.date_added) ?? s(info?.date_added),
    date_launched: s(info?.date_launched),
    platform,
    tags,
    infinite_supply: typeof infinite === "boolean" ? infinite : null,
    notice: s(info?.notice),
    logo: s(info?.logo),
    usd,
    last_updated: s(q?.last_updated),
    status: statuses,
  };
}

function statusOf(r: KeylessResult): LiveCoin["status"][number] {
  return { timestamp: s(r.status?.timestamp), elapsed: n(r.status?.elapsed), credit_count: n(r.status?.credit_count) };
}

/** Offline fallback from coin_features / coin_directory / graveyard bundles. */
export function coinFromBundles(id: number, deps: LiveDeps, reason: string): LiveCoin | null {
  const dir = deps.load("coin_directory");
  const feat = deps.load("coin_features");
  const grave = deps.load("graveyard_index");
  const d = dir?.rows.find((r) => r[0] === id);
  const f = feat?.rows.find((r) => r[0] === id);
  const g = grave?.rows.find((r) => r[0] === id);
  if (!d && !g) return null;
  const name = d?.[1] ?? g?.[1] ?? `#${id}`;
  const symbol = d?.[2] ?? g?.[2] ?? "";
  const slug = d?.[3] ?? g?.[3] ?? "";
  const platformName = f?.[3] ?? g?.[8] ?? null;
  const category = (f?.[2] ?? g?.[9] ?? null) as LiveCoin["category"];
  return {
    source: "cached_snapshot",
    id,
    name,
    symbol,
    slug,
    category: category === "coin" || category === "token" ? category : null,
    is_active: d ? d[5] === 1 : false,
    cmc_rank: f?.[6] ?? d?.[4] ?? g?.[13] ?? null,
    num_market_pairs: f?.[7] ?? g?.[10] ?? null,
    date_added: f?.[1] ?? g?.[4] ?? null,
    date_launched: null,
    first_historical_data: f?.[1] ?? g?.[4] ?? null,
    platform: platformName && category !== "coin" ? { id: 0, name: platformName } : null,
    tags: f?.[5] === 1 ? ["mineable"] : [],
    infinite_supply: f ? (f[4] === null ? null : f[4] === 1) : null,
    notice: g?.[15] ?? null,
    logo: `https://s2.coinmarketcap.com/static/img/coins/64x64/${id}.png`,
    usd: { price: null, market_cap: f?.[9] ?? g?.[12] ?? null, volume_24h: f?.[8] ?? g?.[11] ?? null, percent_change_24h: null, percent_change_7d: null },
    last_updated: feat?.as_of ?? g?.[5] ?? null,
    status: [],
    error: reason,
  };
}

const INFO_AUX = "urls,logo,description,tags,platform,date_added,notice,status";

async function fetchCoins(ids: number[], deps: LiveDeps): Promise<{ coins: LiveCoin[]; missing: number[]; anyLive: boolean; reason: string | null }> {
  const idParam = ids.join(",");
  const [qr, ir] = await Promise.all([
    keylessGet("/v3/cryptocurrency/quotes/latest", { id: idParam, skip_invalid: "true" }, { fetchImpl: deps.fetchImpl }),
    keylessGet("/v2/cryptocurrency/info", { id: idParam, aux: INFO_AUX, skip_invalid: "true" }, { fetchImpl: deps.fetchImpl }),
  ]);
  const qById = new Map<number, Record<string, unknown>>();
  for (const it of asList(qr.data)) {
    const id = n(it.id);
    if (id !== null) qById.set(id, it);
  }
  const iById = new Map<number, Record<string, unknown>>();
  for (const it of asList(ir.data)) {
    const id = n(it.id);
    if (id !== null) iById.set(id, it);
  }
  const statuses = [statusOf(qr), statusOf(ir)];
  const coins: LiveCoin[] = [];
  const missing: number[] = [];
  let anyLive = false;
  const reason = !qr.ok || !ir.ok ? `quotes: ${qr.errorCode} ${qr.errorMessage ?? ""}; info: ${ir.errorCode} ${ir.errorMessage ?? ""}`.trim() : null;
  for (const id of ids) {
    const q = qById.get(id) ?? null;
    const info = iById.get(id) ?? null;
    if (q || info) {
      anyLive = true;
      const coin = normalizeLiveCoin(id, q, info, statuses);
      // keep the offline birth date (first_historical_data) when the bundle has it
      const fb = coinFromBundles(id, deps, "");
      if (fb?.first_historical_data) coin.first_historical_data = fb.first_historical_data;
      coin.raw = { quotes: q, info: info ? { ...info, description: undefined } : null };
      if (!q || !info) coin.error = reason ?? undefined;
      coins.push(coin);
    } else {
      const fb = coinFromBundles(id, deps, reason ?? "not returned by keyless API");
      if (fb) coins.push(fb);
      else missing.push(id);
    }
  }
  return { coins, missing, anyLive, reason };
}

export async function getLiveCoin(id: number, deps: LiveDeps): Promise<LiveCoin | null> {
  const now = deps.now?.() ?? Date.now();
  return cached(`coin:${id}`, 60_000, now, async () => {
    const { coins, anyLive } = await fetchCoins([id], deps);
    return { cacheable: anyLive, value: coins[0] ?? null };
  });
}

export async function getLiveCoins(ids: number[], deps: LiveDeps): Promise<LiveCoins> {
  const uniq = Array.from(new Set(ids.filter((x) => Number.isInteger(x) && x > 0))).slice(0, 20);
  if (!uniq.length) return { source: "error", coins: [], missing: [] };
  const now = deps.now?.() ?? Date.now();
  return cached(`coins:${uniq.join(",")}`, 60_000, now, async () => {
    const { coins, missing, anyLive } = await fetchCoins(uniq, deps);
    return { cacheable: anyLive, value: { source: anyLive ? "live" : coins.length ? "cached_snapshot" : "error", coins, missing } };
  });
}

/* ------------------------------------------------------------------ death delta */
export async function getDeathDelta(deps: LiveDeps): Promise<DeathDelta> {
  const now = deps.now?.() ?? Date.now();
  return cached("death-delta", 600_000, now, async () => {
    const summary = deps.load("summary");
    const pre = deps.load("pre_delisting");
    const ticker = await getLiveTicker(deps);
    const snap = summary?.universe.live_snapshot;
    const atFreeze =
      snap && Number.isFinite(snap.total_cryptocurrencies) && Number.isFinite(snap.active_cryptocurrencies)
        ? snap.total_cryptocurrencies - snap.active_cryptocurrencies
        : summary
          ? summary.universe.total - summary.universe.active
          : null;
    const inactiveNow =
      ticker.source === "live" && ticker.total_cryptocurrencies !== null && ticker.active_cryptocurrencies !== null
        ? ticker.total_cryptocurrencies - ticker.active_cryptocurrencies
        : null;
    const statuses: DeathDelta["status"] = [
      {
        endpoint: "GET /v1/global-metrics/quotes/latest",
        timestamp: ticker.source === "live" ? ticker.timestamp : null,
        credit_count: ticker.credit_count,
        http_status: ticker.source === "live" ? 200 : 0,
        error_code: ticker.source === "live" ? "0" : "cached_snapshot",
      },
    ];
    const watch = (pre?.watchlist ?? []).slice(0, 100).map((w) => w.id);
    const newly: DeathDelta["newly_inactive"] = [];
    let live = ticker.source === "live";
    if (watch.length) {
      const r = await keylessGet("/v3/cryptocurrency/quotes/latest", { id: watch.join(","), skip_invalid: "true" }, { fetchImpl: deps.fetchImpl });
      statuses.push({
        endpoint: "GET /v3/cryptocurrency/quotes/latest",
        timestamp: s(r.status?.timestamp),
        credit_count: n(r.status?.credit_count),
        http_status: r.httpStatus,
        error_code: r.errorCode,
      });
      if (r.ok) {
        live = true;
        for (const it of asList(r.data)) {
          const isActive = it.is_active === 1 || it.is_active === true;
          const pairs = n(it.num_market_pairs);
          if (!isActive || pairs === 0) {
            newly.push({
              id: n(it.id) ?? 0,
              name: s(it.name) ?? "",
              symbol: s(it.symbol) ?? "",
              num_market_pairs: pairs,
              is_active: isActive,
              last_updated: s(it.last_updated),
            });
          }
        }
      }
    }
    const value: DeathDelta = {
      source: live ? "live" : "cached_snapshot",
      checked_at: new Date(now).toISOString(),
      freeze_date: summary?.freeze_date ?? null,
      inactive_at_freeze: atFreeze,
      inactive_now: inactiveNow,
      delta_inactive: atFreeze !== null && inactiveNow !== null ? inactiveNow - atFreeze : null,
      watchlist_checked: watch.length,
      newly_inactive: newly,
      status: statuses,
      note: live
        ? "Non-active count = total_cryptocurrencies − active_cryptocurrencies (includes untracked). Watchlist coins re-checked live via keyless quotes."
        : statuses.some((st) => st.http_status === 429 || st.error_code === "1022")
          ? "The anonymous keyless pool is busy (HTTP 429 / error_code 1022); showing the frozen snapshot. Retry in a minute."
          : "The keyless API could not be reached from this server; showing the frozen snapshot.",
    };
    return { cacheable: live, value };
  });
}

export function cacheHeaders(source: string, sMaxAge: number, swr: number): Record<string, string> {
  return {
    "Cache-Control": source === "live" ? `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}` : "public, s-maxage=20, stale-while-revalidate=60",
    "X-Actuary-Source": source,
  };
}
