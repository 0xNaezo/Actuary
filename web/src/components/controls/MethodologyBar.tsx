"use client";

import Link from "next/link";
import { useMethodology } from "./MethodologyContext";
import { BACKFILL_HINT, DEATH_DEFS, SCOPES, optionAvailable } from "@/lib/variants";

export function MethodologyBar() {
  const { summary, state, set } = useMethodology();
  if (!summary) return null;
  const toggle = (label: string, checked: boolean, patch: { exMig?: boolean; exStables?: boolean }) => {
    const ok = optionAvailable(summary, state, patch);
    return (
      <label className={`inline-flex items-center gap-1.5 text-[12px] ${ok ? "cursor-pointer" : "cursor-not-allowed text-ink-3"}`} title={ok ? undefined : BACKFILL_HINT}>
        <input type="checkbox" className="accent-[#161615]" checked={checked} disabled={!ok} onChange={() => set(patch)} />
        {label}
      </label>
    );
  };
  return (
    <div className="sticky top-0 z-40 border-b border-ink bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 md:px-8">
        <div className="flex min-w-0 max-w-full items-center gap-2">
          <span className="kicker">Death</span>
          <div className="seg max-w-full overflow-x-auto" role="group" aria-label="Death definition">
            {DEATH_DEFS.map((d) => {
              const ok = optionAvailable(summary, state, { def: d.id });
              return (
                <button key={d.id} aria-pressed={state.def === d.id} disabled={!ok} title={ok ? d.rule : BACKFILL_HINT} onClick={() => set({ def: d.id })}>
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex min-w-0 max-w-full items-center gap-2">
          <span className="kicker">Universe</span>
          <div className="seg max-w-full overflow-x-auto" role="group" aria-label="Universe">
            {SCOPES.map((s) => {
              const ok = optionAvailable(summary, state, { scope: s.id });
              return (
                <button key={s.id} aria-pressed={state.scope === s.id} disabled={!ok} title={ok ? s.label : BACKFILL_HINT} onClick={() => set({ scope: s.id })}>
                  {s.short}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {toggle("Excl. stablecoins & wrapped", state.exStables, { exStables: !state.exStables })}
          {toggle("Excl. verified migrations", state.exMig, { exMig: !state.exMig })}
        </div>
        <Link href="/judge" className="btn btn-red ml-auto">
          90s Judge Tour →
        </Link>
      </div>
    </div>
  );
}
