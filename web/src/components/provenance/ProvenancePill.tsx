"use client";

import type { ProvenanceRef } from "@/lib/types";
import { shortHash } from "@/lib/format";
import { useProvenance } from "./ProvenanceContext";

/** Small "ⓘ CMC API" button that opens the provenance drawer for any number or chart. */
export function ProvenancePill({ refs, title, raw, note, compact = false }: { refs: ProvenanceRef[]; title: string; raw?: unknown; note?: string; compact?: boolean }) {
  const { open } = useProvenance();
  const first = refs[0];
  const label = first ? first.endpoint.replace(/^(GET|POST)\s+/, "") : "CMC API";
  const hash = refs.find((r) => r.sha256)?.sha256;
  return (
    <button
      type="button"
      onClick={() => open({ title, refs, raw, note })}
      className="num inline-flex max-w-full items-center gap-1.5 border border-rule-strong bg-card px-1.5 py-[2px] text-[10.5px] text-ink-2 transition hover:border-ink hover:text-ink"
      title="Show the CoinMarketCap API call behind this number"
    >
      <span aria-hidden className="text-slate">ⓘ</span>
      {compact ? (
        <span>CMC API</span>
      ) : (
        <span className="truncate">
          {label}
          {refs.length > 1 ? ` +${refs.length - 1}` : ""}
          {hash ? ` · sha256:${shortHash(hash, 8)}` : first?.mode === "keyless" || first?.mode === "live-keyless" ? " · keyless" : ""}
        </span>
      )}
    </button>
  );
}
