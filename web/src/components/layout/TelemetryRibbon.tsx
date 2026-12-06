"use client";

import { useEffect, useState } from "react";
import type { LiveTicker, Summary } from "@/lib/types";
import { fmtInt, fmtUsd } from "@/lib/format";
import { useProvenance } from "@/components/provenance/ProvenanceContext";

export function TelemetryRibbon({ summary }: { summary: Summary | null }) {
  const [t, setT] = useState<LiveTicker | null>(null);
  const { open } = useProvenance();

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/cmc/live-ticker")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: LiveTicker | null) => alive && d && setT(d))
        .catch(() => undefined);
    void load();
    const id = setInterval(load, 120_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const total = t?.total_cryptocurrencies ?? summary?.universe.total ?? null;
  const active = t?.active_cryptocurrencies ?? summary?.universe.active ?? null;
  const nonActive = total !== null && active !== null ? total - active : null;
  const live = t?.source === "live";

  return (
    <button
      type="button"
      onClick={() =>
        open({
          title: "Live telemetry ribbon",
          refs: [{ endpoint: "GET /v1/global-metrics/quotes/latest", fields: "data.{total_cryptocurrencies,active_cryptocurrencies,past_24h_incremental_crypto_number,quote.USD.total_market_cap}", mode: "live-keyless", status_timestamp: t?.timestamp || undefined, credit_count: t?.credit_count ?? undefined }],
          raw: t ?? undefined,
          note: live ? "Fetched through the server-side keyless proxy /api/cmc/live-ticker (cached 120 s). No API key is used." : "The anonymous keyless pool did not answer; showing the frozen dataset snapshot.",
        })
      }
      className="num block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap bg-ink px-4 py-1.5 text-left text-[11px] tracking-wide text-paper/90 hover:text-paper"
      aria-label="Live CoinMarketCap telemetry"
    >
      <span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${live ? "live-dot bg-[#6fd3a6]" : "bg-ochre"}`} />
      <span className="text-paper/60">CMC </span>TRACKED {fmtInt(total)}
      <span className="mx-2 text-paper/40">·</span>ACTIVE {fmtInt(active)}
      <span className="mx-2 text-paper/40">·</span>NOT ACTIVE {fmtInt(nonActive)}
      {t?.past_24h_incremental_crypto_number !== null && t?.past_24h_incremental_crypto_number !== undefined && (
        <>
          <span className="mx-2 text-paper/40">·</span>BORN LAST 24H +{fmtInt(t.past_24h_incremental_crypto_number)}
        </>
      )}
      {t?.total_market_cap !== null && t?.total_market_cap !== undefined && (
        <>
          <span className="mx-2 text-paper/40">·</span>MCAP {fmtUsd(t.total_market_cap)}
        </>
      )}
      <span className="mx-2 text-paper/40">·</span>
      <span className={live ? "text-[#6fd3a6]" : "text-ochre"}>MODE: {live ? "LIVE KEYLESS (0 CREDITS)" : t ? "FROZEN SNAPSHOT" : "CONNECTING…"}</span>
      {t?.timestamp && <span className="ml-2 text-paper/50">{t.timestamp.replace("T", " ").slice(0, 19)}Z</span>}
    </button>
  );
}
