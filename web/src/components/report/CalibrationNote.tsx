import type { CoxModel } from "@/lib/types";

const pct = (x: number | null | undefined) => (x === null || x === undefined ? "—" : `${(100 * x).toFixed(1)}%`);

/** Ranking vs level: what the temporal validation says about the model, in one honest paragraph. */
export function CalibrationNote({ validation }: { validation: CoxModel["validation"] }) {
  if (!validation || !validation.risk_quintiles || validation.risk_quintiles.length !== 5) return null;
  const q = validation.risk_quintiles;
  const h = validation.horizon ?? 3;
  const beats =
    validation.brier_3y !== null && validation.brier_3y_null !== null && validation.brier_3y < validation.brier_3y_null;
  return (
    <div className="mt-3 text-[12.5px] leading-snug text-ink-2">
      <div className="num mb-1 flex items-end gap-1" aria-label={`Observed ${h}-year survival by predicted-risk quintile`}>
        {q.map((x) => (
          <div key={x.quintile} className="flex flex-col items-center" title={`quintile ${x.quintile}: observed ${pct(x.observed)}, predicted ${pct(x.predicted)} (n = ${x.n})`}>
            <div className="w-6 bg-slate" style={{ height: `${Math.max(2, 60 * x.observed)}px` }} />
            <div className="text-[10px]">{pct(x.observed)}</div>
          </div>
        ))}
        <div className="ml-2 text-[10.5px]">observed {h}-year survival, lowest → highest predicted risk</div>
      </div>
      <p>
        <strong className="text-ink">The ranking transfers.</strong> Among coins listed in {validation.test_window.replace("..", "–")}, the
        safest fifth by the model had {pct(q[0].observed)} alive after {h} years, the riskiest fifth {pct(q[4].observed)}.
        {beats ? (
          <> The model also beats the plain life table on the {h}-year Brier score.</>
        ) : (
          <>
            {" "}
            <strong className="text-ink">The level does not.</strong> History up to {validation.train_cutoff} implied{" "}
            {pct(validation.s_train)} {h}-year survival; the test cohort managed {pct(validation.s_test_observed)}. Newer
            vintages die faster, so the {h}-year Brier score is no better than the life table&apos;s. Read certificate odds as
            relative to the 2013–2026 table: for recent listings they are likely optimistic.
          </>
        )}
      </p>
    </div>
  );
}
