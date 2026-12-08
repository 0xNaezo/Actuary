"use client";

import type { ProvenanceRef } from "@/lib/types";
import { useProvenance } from "./ProvenanceContext";

/** Small "ⓘ CMC API" button that opens the provenance drawer for any number or chart. */
export function ProvenancePill({ refs, title, raw, note, compact = false }: { refs: ProvenanceRef[]; title: string; raw?: unknown; note?: string; compact?: boolean }) {
  const { open } = useProvenance();
  const first = refs[0];
  // "GET /v1/cryptocurrency/map" -> "cryptocurrency/map": enough to recognise the call, the drawer has the rest
  const label = first ? first.endpoint.replace(/^(GET|POST)\s+/, "").replace(/^\/v\d+(\.\d+)?\//, "") : "API";
  return (
    <button
      type="button"
      onClick={() => open({ title, refs, raw, note })}
      className="num inline-flex max-w-full items-center gap-1.5 border border-rule-strong bg-card px-1.5 py-[2px] text-[11.5px] text-ink-2 transition hover:border-ink hover:text-ink"
      title="Show the CoinMarketCap API call behind this number"
    >
      <span aria-hidden className="text-slate">ⓘ</span>
      {compact ? (
        <span>CMC</span>
      ) : (
        <span className="truncate">
          CMC · {label}
          {refs.length > 1 ? ` +${refs.length - 1}` : ""}
        </span>
      )}
    </button>
  );
}
