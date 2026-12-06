import { describe, expect, it } from "vitest";
import { feedbackHeadlines } from "./docs";
import { defaultState, optionAvailable, parseVariantKey, pickVariant, resolveState, variantKey } from "./variants";
import { fmtPct, fmtUsd, fmtDuration } from "./format";
import { SUMMARY } from "./testHelpers";
import type { Summary } from "./types";

describe("variants", () => {
  const s = { ...SUMMARY, variants: { "all|hard|m1|s1": {}, "all|hard|m0|s1": {} } } as unknown as Summary;
  it("round-trips keys", () => {
    expect(variantKey({ scope: "top100", def: "rank", exMig: false, exStables: true })).toBe("top100|rank|m0|s1");
    expect(parseVariantKey("top500|economic|m1|s0")).toEqual({ scope: "top500", def: "economic", exMig: true, exStables: false });
    expect(parseVariantKey("bogus")).toBeNull();
  });
  it("defaults to the headline and resolves to the closest available variant", () => {
    expect(defaultState(s)).toEqual({ scope: "all", def: "hard", exMig: true, exStables: true });
    expect(resolveState(s, { scope: "all", def: "hard", exMig: true, exStables: false })).toEqual({ scope: "all", def: "hard", exMig: true, exStables: true });
    expect(resolveState(s, { scope: "top100", def: "rank", exMig: true, exStables: true })).toEqual(defaultState(s));
  });
  it("disables options the dataset cannot support", () => {
    const st = defaultState(s);
    expect(optionAvailable(s, st, { def: "rank" })).toBe(false);
    expect(optionAvailable(s, st, { scope: "top100" })).toBe(false);
    expect(optionAvailable(s, st, { exMig: false })).toBe(true);
    expect(optionAvailable(null, st, {})).toBe(false);
  });
  it("pickVariant falls back but reports it", () => {
    const rec = { "all|hard|m0|s0": 1, "top100|hard|m1|s1": 2 };
    expect(pickVariant(rec, "all|hard|m1|s1")).toEqual({ value: 1, key: "all|hard|m0|s0", exact: false });
    expect(pickVariant(rec, "top100|hard|m1|s1")).toEqual({ value: 2, key: "top100|hard|m1|s1", exact: true });
    expect(pickVariant(rec, "top500|rank|m1|s1").value).toBeNull();
  });
});

describe("docs", () => {
  it("extracts feedback headlines in several markdown styles", () => {
    const md = "# API feedback\n\n## Summary\n\n## 1. `quote` shape differs between v1 and v3\nbody\n### Missing deactivation_reason field\n\n1. **Three birth dates:** body\n2. **Billing batches.** body";
    expect(feedbackHeadlines(md)).toEqual(["quote shape differs between v1 and v3", "Missing deactivation_reason field", "Three birth dates", "Billing batches"]);
    expect(feedbackHeadlines(null)).toEqual([]);
  });
});

describe("format never invents numbers", () => {
  it("renders missing values as a dash", () => {
    expect(fmtPct(null)).toBe("—");
    expect(fmtUsd(undefined)).toBe("—");
    expect(fmtDuration(null)).toBe("—");
    expect(fmtPct(0.123)).toBe("12.3%");
  });
});
