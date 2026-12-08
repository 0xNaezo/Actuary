import type { CoxModel } from "@/lib/types";

const pct = (x: number | null | undefined) => (x === null || x === undefined ? "—" : `${(100 * x).toFixed(1)}%`);

/** What the temporal validation says: the order of risk holds up, the level does not. */
export function CalibrationNote({ validation }: { validation: CoxModel["validation"] }) {
  if (!validation || !validation.risk_quintiles || validation.risk_quintiles.length !== 5) return null;
  const q = validation.risk_quintiles;
  const h = validation.horizon ?? 3;
  const beats =
    validation.brier_3y !== null && validation.brier_3y_null !== null && validation.brier_3y < validation.brier_3y_null;
  return (
    <div className="mt-4 text-[14px] leading-snug text-ink-2">
      <div className="num mb-1 flex items-end gap-1" aria-label={`Observed ${h}-year survival by predicted-risk quintile`}>
        {q.map((x) => (
          <div key={x.quintile} className="flex flex-col items-center" title={`quintile ${x.quintile}: observed ${pct(x.observed)}, predicted ${pct(x.predicted)} (n = ${x.n})`}>
            <div className="w-6 bg-slate" style={{ height: `${Math.max(2, 60 * x.observed)}px` }} />
            <div className="text-[11px]">{pct(x.observed)}</div>
          </div>
        ))}
        <div className="ml-2 text-[12.5px]">alive after {h} years, from the fifth rated safest (left) to the riskiest (right)</div>
      </div>
      <p>
        Among coins listed {validation.test_window.replace("..", " to ")}, the model put them in the right order.
        {beats ? (
          <> It also beats the plain life table on the {h}-year Brier score.</>
        ) : (
          <>
            {" "}
            It is too optimistic about how many survive: data up to {validation.train_cutoff} implied {pct(validation.s_train)} alive after {h} years, and the test coins managed{" "}
            {pct(validation.s_test_observed)}. Newer coins die faster, so on the {h}-year Brier score it does no better than the plain life table. For recent listings, treat certificate odds as too
            high.
          </>
        )}
      </p>
    </div>
  );
}
