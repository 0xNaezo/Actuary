"use client";

import { useMethodology } from "./MethodologyContext";
import { DEATH_DEFS, SCOPES, optionAvailable, type MethodologyState } from "@/lib/variants";

/**
 * Methodology switches. Only choices the current dataset can answer are shown: a judge never meets a
 * disabled button. They change every chart on the page (and the URL), not only the section they sit in.
 */
export function RobustnessControls() {
  const { summary, state, set } = useMethodology();
  if (!summary) return null;
  const defs = DEATH_DEFS.filter((d) => optionAvailable(summary, state, { def: d.id }));
  const scopes = SCOPES.filter((s) => optionAvailable(summary, state, { scope: s.id }));
  const toggle = (label: string, checked: boolean, patch: Partial<MethodologyState>) =>
    optionAvailable(summary, state, patch) ? (
      <label className="inline-flex cursor-pointer items-center gap-2 text-[15px]">
        <input type="checkbox" className="h-4 w-4 accent-ink" checked={checked} onChange={() => set(patch)} />
        {label}
      </label>
    ) : null;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      {defs.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="kicker">Death means</span>
          <div className="seg" role="group" aria-label="Death definition">
            {defs.map((d) => (
              <button key={d.id} aria-pressed={state.def === d.id} title={d.rule} onClick={() => set({ def: d.id })}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {scopes.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="kicker">Coins</span>
          <div className="seg" role="group" aria-label="Universe">
            {scopes.map((s) => (
              <button key={s.id} aria-pressed={state.scope === s.id} title={s.label} onClick={() => set({ scope: s.id })}>
                {s.short}
              </button>
            ))}
          </div>
        </div>
      )}
      {toggle("Leave out stablecoins & wrapped tokens", state.exStables, { exStables: !state.exStables })}
      {toggle("A move to a new token is not a death", state.exMig, { exMig: !state.exMig })}
    </div>
  );
}
