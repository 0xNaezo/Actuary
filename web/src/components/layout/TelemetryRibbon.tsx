"use client";

import { useEffect, useState } from "react";
import type { LiveTicker, Summary } from "@/lib/types";
import { fmtInt, fmtUsd } from "@/lib/format";
import { useProvenance } from "@/components/provenance/ProvenanceContext";

/**
 * One quiet line of live CMC context. Starts from the frozen snapshot, upgrades to live data once the
 * keyless proxy answers, and never downgrades again because a later poll hit a busy keyless pool.
 */
export function TelemetryRibbon({ summary }: { summary: Summary | null }) {
  const [t, setT] = useState<LiveTicker | null>(null);
  const { open } = useProvenance();

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/cmc/live-ticker")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: LiveTicker | null) => alive && d && setT((prev) => (d.source === "live" || prev?.source !== "live" ? d : prev)))
        .catch(() => undefined);
    void load();
    const id = setInterval(load, 120_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const snap = summary?.universe.live_snapshot;
  const total = t?.total_cryptocurrencies ?? snap?.total_cryptocurrencies ?? summary?.universe.total ?? null;
  const active = t?.active_cryptocurrencies ?? snap?.active_cryptocurrencies ?? summary?.universe.active ?? null;
  const live = t?.source === "live";

  return (
    <button
      type="button"
      onClick={() =>
        open({
          title: "Live CoinMarketCap ribbon",
          refs: [{ endpoint: "GET /v1/global-metrics/quotes/latest", fields: "data.{total_cryptocurrencies,active_cryptocurrencies,quote.USD.total_market_cap}", mode: "live-keyless", status_timestamp: t?.timestamp || undefined, credit_count: t?.credit_count ?? undefined }],
          raw: t ?? undefined,
          note: live ? "Fetched through the server-side keyless proxy /api/cmc/live-ticker (cached 120 s). No API key is used." : "Showing the frozen dataset snapshot until the keyless API answers.",
        })
      }
      className="num block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap bg-ink px-4 py-1.5 text-center text-[12.5px] tracking-wide text-paper/85 hover:text-paper"
      aria-label="Live CoinMarketCap figures"
    >
      <span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${live ? "bg-[#6fd3a6]" : "bg-paper/50"}`} />
      {live ? "CoinMarketCap, live" : `CoinMarketCap snapshot ${summary?.freeze_date ?? ""}`}
      <span className="mx-2 text-paper/40">·</span>
      {fmtInt(total)} coins tracked, {fmtInt(active)} active
      {live && t?.total_market_cap != null && (
        <>
          <span className="mx-2 text-paper/40">·</span>market cap {fmtUsd(t.total_market_cap)}
        </>
      )}
      <span className="mx-2 text-paper/40">·</span>
      <span className="text-paper/60">keyless API</span>
    </button>
  );
}
