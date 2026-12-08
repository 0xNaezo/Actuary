import type { ReactNode } from "react";
import { describeKey } from "@/lib/variants";

/**
 * Shown wherever a bundle or a variant is not in the current dataset. Never replaced by made-up numbers.
 */
export function Pending({ title = "Pending Startup backfill", unlockedBy, children, compact = false }: { title?: string; unlockedBy?: string[]; children?: ReactNode; compact?: boolean }) {
  return (
    <div className={`border border-dashed border-rule-strong bg-[repeating-linear-gradient(135deg,transparent_0_10px,rgba(131,83,7,0.07)_10px_20px)] ${compact ? "p-4" : "p-6 md:p-8"}`}>
      <div className="flex items-start gap-3">
        <span className="stamp text-ochre">Awaiting data</span>
        <div className="min-w-0">
          <div className="headline text-[22px] tracking-[0.03em]">{title}</div>
          <div className="mt-1 max-w-2xl text-sm text-ink-2">
            {children ?? "This module needs data that the current dataset does not contain yet. Actuary never fills gaps with invented numbers."}
          </div>
          {unlockedBy && unlockedBy.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {unlockedBy.map((e) => (
                <code key={e} className="num max-w-full border border-rule bg-card px-1.5 py-0.5 text-[12px] [overflow-wrap:anywhere]">
                  {e}
                </code>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function VariantNote({ requested, shown }: { requested: string; shown: string | null }) {
  if (!shown || shown === requested) return null;
  return (
    <div className="mb-2 border-l-2 border-ochre bg-ochre-soft/40 px-2 py-1 text-[12px] text-ink-2">
      This chart is not available for the selected methodology; showing <span className="num">{describeKey(shown)}</span> instead.
    </div>
  );
}
