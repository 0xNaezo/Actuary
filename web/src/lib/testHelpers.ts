/** Shared helpers for unit tests (not imported by the app). */
import type { BundleMap, BundleName } from "./data";
import type { FetchLike } from "./cmcKeyless";

export const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export function fakeLoad(b: Partial<BundleMap>) {
  return <K extends BundleName>(name: K): BundleMap[K] | null => (b[name] as BundleMap[K] | undefined) ?? null;
}

/** Route a mocked fetch by URL substring; unmatched URLs answer like the rate-limited keyless pool. */
export function router(routes: [string, () => Response][]): FetchLike & { calls: string[] } {
  const calls: string[] = [];
  const f = (async (url: string) => {
    calls.push(url);
    for (const [frag, res] of routes) if (url.includes(frag)) return res();
    return json({ status: { error_code: 1022, error_message: "You've exceeded your API Key's HTTP request rate limit." } }, 429);
  }) as FetchLike & { calls: string[] };
  f.calls = calls;
  return f;
}

export const SUMMARY = {
  generated_at: "2026-12-09T00:00:00Z",
  freeze_date: "2026-12-09",
  dataset_sha256: "abc",
  tiers: { universe: true, snapshots: false },
  mode: "keyless",
  universe: {
    total: 30000,
    active: 9000,
    inactive: 20000,
    untracked: 1000,
    first_listing: "2013-04-28",
    live_snapshot: { active_cryptocurrencies: 9000, total_cryptocurrencies: 30000, timestamp: "2026-12-09T00:00:00Z" },
  },
  headline_key: "all|hard|m1|s1",
  default_scope: "all",
  available_scopes: ["all"],
  available_defs: ["hard"],
  variants: {},
  findings: [],
  provenance: [],
} as unknown as BundleMap["summary"];
