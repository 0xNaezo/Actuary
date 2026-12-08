import { describe, expect, it } from "vitest";
import { defaultState, optionAvailable, parseVariantKey, pickVariant, resolveState, variantKey } from "./variants";
import { fmtDuration, fmtOdds, fmtPct, fmtUsd } from "./format";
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

describe("format never invents numbers", () => {
  it("renders missing values as a dash", () => {
    expect(fmtPct(null)).toBe("—");
    expect(fmtUsd(undefined)).toBe("—");
    expect(fmtDuration(null)).toBe("—");
    expect(fmtPct(0.123)).toBe("12.3%");
  });
});

describe("plain-language formatting", () => {
  it("strips markdown links and HTML from CMC notices", async () => {
    const { cleanNotice } = await import("./format");
    expect(cleanNotice('Has [ceased its operations](https://x.y/z). See <a href="https://a.b">here</a>.')).toBe("Has ceased its operations. See here.");
    expect(cleanNotice(null)).toBe("");
    expect(cleanNotice("see the [SEC press release](https://www.sec.gov/l")).toBe("see the SEC press release");
    expect(cleanNotice('please navigate <a href=" https://medium.com/oy')).toBe("please navigate");
  });
  it("writes shares and lifetimes the way people say them", async () => {
    const { oneIn, fmtLife } = await import("./format");
    expect(oneIn(0.1447)).toBe("1 in 7");
    expect(oneIn(0)).toBe("—");
    expect(fmtLife(1.407)).toBe("17 months");
    expect(fmtLife(4.25)).toBe("4.3 years");
  });
});

describe("fmtOdds", () => {
  it("never shows certainty", () => {
    expect(fmtOdds(0.9999)).toBe(">99%");
    expect(fmtOdds(0.001)).toBe("<1%");
    expect(fmtOdds(0.674)).toBe("67%");
    expect(fmtOdds(null)).toBe("—");
  });
});
