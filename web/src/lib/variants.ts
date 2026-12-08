import type { DeathDef, Scope, Summary, VariantKey } from "./types";

export interface MethodologyState {
  scope: Scope;
  def: DeathDef;
  exMig: boolean;
  exStables: boolean;
}

export const SCOPES: { id: Scope; label: string; short: string }[] = [
  { id: "top100", label: "Top-100 entrants", short: "Top-100" },
  { id: "top500", label: "Top-500 entrants", short: "Top-500" },
  { id: "all", label: "All listed", short: "All listed" },
];

export const DEATH_DEFS: { id: DeathDef; label: string; short: string; rule: string }[] = [
  { id: "hard", label: "Hard: Delisted", short: "Hard", rule: "Inactive or untracked in /v1/cryptocurrency/map after trading. Death date: last_historical_data with a key; keyless, the top-level last_updated of /v3/cryptocurrency/quotes/latest." },
  { id: "rank", label: "Rank: 52w league exit", short: "Rank 52w", rule: "Left the league and did not return for 52 consecutive weeks." },
  { id: "economic", label: "Economic: −95%", short: "Econ −95%", rule: "Fell ≥95% from its peak and never recovered 2× off the low within 52 weeks." },
];

export const BACKFILL_HINT = "Needs paid-plan historical snapshots (listings/historical); not in this keyless build";

export function variantKey(s: MethodologyState): VariantKey {
  return `${s.scope}|${s.def}|m${s.exMig ? 1 : 0}|s${s.exStables ? 1 : 0}`;
}

export function parseVariantKey(k: VariantKey | null | undefined): MethodologyState | null {
  if (!k) return null;
  const m = /^(top100|top500|all)\|(hard|rank|economic)\|m([01])\|s([01])$/.exec(k);
  if (!m) return null;
  return { scope: m[1] as Scope, def: m[2] as DeathDef, exMig: m[3] === "1", exStables: m[4] === "1" };
}

export function defaultState(summary: Summary | null): MethodologyState {
  const parsed = summary ? parseVariantKey(summary.headline_key) : null;
  return parsed ?? { scope: "all", def: "hard", exMig: true, exStables: true };
}

export function hasVariant(summary: Summary | null, s: MethodologyState): boolean {
  return !!summary && variantKey(s) in summary.variants;
}

/** Given a desired state, return the closest available state (same scope/def first, then toggles). */
export function resolveState(summary: Summary | null, s: MethodologyState): MethodologyState {
  if (!summary) return s;
  if (hasVariant(summary, s)) return s;
  for (const exMig of [s.exMig, !s.exMig])
    for (const exStables of [s.exStables, !s.exStables]) {
      const c = { ...s, exMig, exStables };
      if (hasVariant(summary, c)) return c;
    }
  return defaultState(summary);
}

/** Is an option available given the rest of the state (used to disable controls)? */
export function optionAvailable(summary: Summary | null, s: MethodologyState, patch: Partial<MethodologyState>): boolean {
  if (!summary) return false;
  const want = { ...s, ...patch };
  if (hasVariant(summary, want)) return true;
  if (patch.scope !== undefined || patch.def !== undefined) {
    for (const exMig of [true, false])
      for (const exStables of [true, false]) if (hasVariant(summary, { ...want, exMig, exStables })) return true;
  }
  return false;
}

/** Pick a value from a variant-keyed record with graceful fallback. */
export function pickVariant<T>(
  rec: Record<string, T> | undefined | null,
  key: VariantKey,
  fallbackKey?: VariantKey | null,
): { value: T | null; key: VariantKey | null; exact: boolean } {
  if (!rec) return { value: null, key: null, exact: false };
  if (key in rec) return { value: rec[key], key, exact: true };
  const prefix = key.split("|").slice(0, 2).join("|") + "|";
  const alt = Object.keys(rec).find((k) => k.startsWith(prefix));
  if (alt) return { value: rec[alt], key: alt, exact: false };
  if (fallbackKey && fallbackKey in rec) return { value: rec[fallbackKey], key: fallbackKey, exact: false };
  return { value: null, key: null, exact: false };
}

export function describeKey(k: VariantKey | null | undefined): string {
  const s = parseVariantKey(k);
  if (!s) return "";
  const scope = SCOPES.find((x) => x.id === s.scope)?.short ?? s.scope;
  const def = DEATH_DEFS.find((x) => x.id === s.def)?.short ?? s.def;
  return `${scope} · ${def} · ${s.exStables ? "excl. stables" : "all assets"} · ${s.exMig ? "excl. migrations" : "incl. migrations"}`;
}
