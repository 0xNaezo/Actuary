"use client";

import { useState } from "react";
import type { MigrationMatrix } from "@/lib/types";
import { TransitionMatrix, type MatrixMode } from "@/components/charts/TransitionMatrix";
import { Panel, Section } from "@/components/ui/Section";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { fmtPct } from "@/lib/format";

const MODES: { id: MatrixMode; label: string; explain: string }[] = [
  { id: "p1", label: "1-year empirical", explain: "Probability of moving from one rank band to another over 52 weeks, from every pair of weekly snapshots." },
  { id: "p3_emp", label: "3-year empirical", explain: "Observed transitions over 156 weeks." },
  { id: "p3_markov", label: "3-year Markov P³", explain: "What a memoryless chain predicts: the 1-year matrix cubed." },
  { id: "memory_gap", label: "Memory gap", explain: "Empirical minus Markov, in percentage points. Positive diagonal = leaders are stickier than a memoryless market predicts." },
];

export function MigrationSection({ mm }: { mm: MigrationMatrix | null }) {
  const [mode, setMode] = useState<MatrixMode>("p1");
  const deadIdx = mm ? mm.states.indexOf("Dead") : -1;
  return (
    <Section
      id="migration"
      number="3"
      title={
        <>
          Once you fall out of the <span className="whitespace-nowrap">Top-100</span>, do you come back?
        </>
      }
      dek={
        mm ? (
          <>
            A 7-state transition matrix built like a credit-rating migration table. Only <strong className="text-vermilion">{fmtPct(mm.comeback_rate)}</strong> of coins that durably left the Top-100 ever returned to it for four weeks or more.
          </>
        ) : (
          "A 7-state transition matrix between rank bands and the absorbing state Dead, with a test of market memory."
        )
      }
      aside={
        <ProvenancePill
          refs={[{ endpoint: "GET /v1/cryptocurrency/listings/historical", fields: "data[].{id,cmc_rank} for every weekly snapshot pair (t, t+52w) and (t, t+156w)", mode: "startup", params: { sort: "cmc_rank", limit: 1000 } }]}
          title="Rank migration matrix"
        />
      }
    >
      {!mm ? (
        <Pending title="Rank migration matrix" unlockedBy={["GET /v1/cryptocurrency/listings/historical (weekly, 2013–2026)"]}>
          Transitions need point-in-time ranks for every week since 2013. This module lights up as soon as the Startup backfill is exported.
        </Pending>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Panel
            title={
              <>
                <div className="seg" role="group" aria-label="Matrix mode">
                  {MODES.map((m) => (
                    <button key={m.id} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </>
            }
            footer={MODES.find((m) => m.id === mode)?.explain}
          >
            <TransitionMatrix mm={mm} mode={mode} />
          </Panel>
          <div className="space-y-4">
            <div className="border border-ink bg-ink p-5 text-paper">
              <div className="kicker text-paper/70">Comeback rate</div>
              <div className="figure mt-1 text-[44px]">{fmtPct(mm.comeback_rate)}</div>
              <div className="num mt-2 text-[12px] text-paper/80">
                95% CI {fmtPct(mm.comeback_ci[0])}–{fmtPct(mm.comeback_ci[1])} · n = {mm.comeback_n.toLocaleString()} durable exits from the Top-100
              </div>
            </div>
            <div className="card p-4">
              <div className="kicker">Test of market memory</div>
              <p className="mt-1 text-[13px]">
                Frobenius distance between the observed 3-year matrix and P³: <span className="num">{mm.frobenius.toFixed(3)}</span>.
              </p>
              <table className="tbl mt-2">
                <thead>
                  <tr>
                    <th>Band</th>
                    <th className="text-right">Stay (emp − P³)</th>
                  </tr>
                </thead>
                <tbody>
                  {mm.states.slice(0, deadIdx >= 0 ? deadIdx : mm.states.length).map((s, i) => (
                    <tr key={s}>
                      <td className="num">{s}</td>
                      <td className={`num text-right ${mm.diag_gap[i] > 0 ? "text-green" : "text-vermilion"}`}>
                        {mm.diag_gap[i] > 0 ? "+" : ""}
                        {(mm.diag_gap[i] * 100).toFixed(1)} pp
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="num mt-2 text-[12px] text-ink-3">
                {mm.pairs_1y.toLocaleString()} one-year and {mm.pairs_3y.toLocaleString()} three-year coin-transitions.
              </p>
            </div>
            {deadIdx >= 0 && (
              <div className="card p-4">
                <div className="kicker">One-year probability of death by band</div>
                <ul className="mt-2 space-y-1 text-[13px]">
                  {mm.states.slice(0, deadIdx).map((s, i) => (
                    <li key={s} className="flex items-center justify-between gap-2">
                      <span className="num w-24">{s}</span>
                      <span className="h-2 flex-1 bg-paper-deep">
                        <span className="block h-2 bg-vermilion" style={{ width: `${Math.min(100, mm.p1[i][deadIdx] * 100)}%` }} />
                      </span>
                      <span className="num w-14 text-right">{fmtPct(mm.p1[i][deadIdx])}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}
