"use client";

import { useEffect, useState } from "react";
import type { CauseTag, GraveyardIndex, LiveCoin, ProvenanceRef } from "@/lib/types";
import { cleanNotice, fmtDate, fmtDuration, fmtInt, fmtUsd } from "@/lib/format";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";

export type GraveRow = GraveyardIndex["rows"][number];

export const CAUSE_LABEL: Record<CauseTag, string> = {
  migration: "Migration / rebrand",
  exploit_collapse: "Exploit / collapse",
  liquidity_dryup: "Liquidity dry-up",
  silent_delisting: "Silent delisting",
  untracked: "Quietly dropped",
};

/** One line per cause, in the words a judge would use. Mirrors cause_tag() in pipeline/transform/build_warehouse.py. */
export const CAUSE_HELP: Record<CauseTag, string> = {
  migration: "Moved to a new token or contract. Not a real death; left out of the headline numbers by default.",
  exploit_collapse: "CMC's notice reports a hack, rug pull, scam, legal action or shutdown, or the collapse is on the hand-checked list (pipeline/curated).",
  liquidity_dryup: "Went inactive after trading dried up: one market pair or under $1,000 a day.",
  silent_delisting: "Went inactive with no notice and no sign of a liquidity collapse.",
  untracked: "CMC moved it to 'untracked' without a notice: no reliable price or volume any more.",
};

export const CAUSE_COLOR: Record<CauseTag, string> = {
  migration: "text-slate border-slate",
  exploit_collapse: "text-vermilion border-vermilion",
  liquidity_dryup: "text-ochre border-ochre",
  silent_delisting: "text-ink-2 border-ink-2",
  untracked: "text-ink-3 border-ink-3 border-dashed",
};

export function rowToObj(r: GraveRow) {
  return {
    id: r[0],
    name: r[1],
    symbol: r[2],
    slug: r[3],
    birth: r[4],
    death: r[5],
    life: r[6],
    cause: r[7],
    platform: r[8],
    category: r[9],
    last_pairs: r[10],
    last_volume: r[11],
    last_mcap: r[12],
    last_rank: r[13],
    peak_rank: r[14],
    notice: r[15],
  };
}

export function AutopsyModal({ row, onClose, extra }: { row: GraveRow; onClose: () => void; extra?: React.ReactNode }) {
  const g = rowToObj(row);
  const [live, setLive] = useState<LiveCoin | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const refs: ProvenanceRef[] = [
    { endpoint: "GET /v1/cryptocurrency/map", fields: `data[id=${g.id}].{is_active,status,first_historical_data,last_historical_data}`, mode: "keyless", params: { listing_status: "inactive", aux: "first_historical_data,last_historical_data,is_active,status" } },
    { endpoint: "GET /v2/cryptocurrency/info", fields: `data["${g.id}"].{notice,category,platform,date_added}`, mode: "keyless", params: { id: g.id, aux: "notice,status,platform,date_added" } },
    { endpoint: "GET /v3/cryptocurrency/quotes/latest", fields: `data[id=${g.id}].{num_market_pairs,cmc_rank,last_updated,quote[USD]}`, mode: "keyless", params: { id: g.id } },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label={`Autopsy of ${g.name}`}>
      <button className="absolute inset-0 bg-ink/30" aria-label="Close" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full max-w-[760px] overflow-y-auto border border-ink bg-paper">
        <header className="flex items-start justify-between gap-4 border-b border-ink px-6 py-4">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://s2.coinmarketcap.com/static/img/coins/64x64/${g.id}.png`} alt="" width={40} height={40} className="mt-1 grayscale" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
            <div>
              <div className="kicker">CMC ID {g.id}</div>
              <h2 className="headline text-3xl">
                {g.name} <span className="num text-lg text-ink-2">{g.symbol}</span>
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className={`stamp ${CAUSE_COLOR[g.cause]}`}>† {CAUSE_LABEL[g.cause]}</span>
              </div>
              <p className="mt-2 text-[13px] text-ink-2">{CAUSE_HELP[g.cause]}</p>
            </div>
          </div>
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="grid gap-6 px-6 py-5 md:grid-cols-2">
          <dl className="grid grid-cols-[130px_1fr] gap-y-1.5 text-[13px]">
            <dt className="kicker pt-0.5">Born</dt>
            <dd className="num">{fmtDate(g.birth)}</dd>
            <dt className="kicker pt-0.5">Died</dt>
            <dd className="num text-vermilion">{fmtDate(g.death)}</dd>
            <dt className="kicker pt-0.5">Lived</dt>
            <dd className="num">{fmtDuration(g.life)}</dd>
            <dt className="kicker pt-0.5">Type</dt>
            <dd>{g.category ?? "—"}</dd>
            <dt className="kicker pt-0.5">Platform</dt>
            <dd>{g.platform ?? "Native"}</dd>
            <dt className="kicker pt-0.5">Peak rank</dt>
            <dd className="num">{g.peak_rank ? `#${g.peak_rank}` : "—"}</dd>
          </dl>
          <div>
            <div className="kicker mb-1">Last recorded quote</div>
            <dl className="grid grid-cols-[130px_1fr] gap-y-1.5 text-[13px]">
              <dt className="kicker pt-0.5">Market pairs</dt>
              <dd className="num">{fmtInt(g.last_pairs)}</dd>
              <dt className="kicker pt-0.5">Volume 24h</dt>
              <dd className="num">{fmtUsd(g.last_volume)}</dd>
              <dt className="kicker pt-0.5">Market cap</dt>
              <dd className="num">{fmtUsd(g.last_mcap)}</dd>
              <dt className="kicker pt-0.5">Rank</dt>
              <dd className="num">{g.last_rank ? `#${g.last_rank}` : "—"}</dd>
            </dl>
          </div>
          <div className="md:col-span-2">
            <div className="kicker mb-1">CoinMarketCap notice (v2/cryptocurrency/info)</div>
            {g.notice ? (
              <blockquote className="border-l-2 border-ochre bg-card px-3 py-2 text-[15px] leading-relaxed">{cleanNotice(g.notice)}</blockquote>
            ) : (
              <p className="text-sm text-ink-3">CoinMarketCap published no notice for this coin.</p>
            )}
          </div>
          {extra && <div className="md:col-span-2">{extra}</div>}
          <div className="flex flex-wrap items-center gap-2 md:col-span-2">
            <ProvenancePill refs={refs} title={g.name} raw={live?.raw ?? undefined} />
            <button
              className="btn"
              disabled={loading}
              onClick={() => {
                setLoading(true);
                fetch(`/api/cmc/coin/${g.id}`)
                  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
                  .then((d: LiveCoin) => setLive(d))
                  .catch(() => undefined)
                  .finally(() => setLoading(false));
              }}
            >
              {loading ? "Calling the keyless API…" : "Fetch it from CoinMarketCap now"}
            </button>
            <a className="btn" href={`https://coinmarketcap.com/currencies/${g.slug}/`} target="_blank" rel="noreferrer">
              Page on CoinMarketCap
            </a>
          </div>
          {live && (
            <div className="md:col-span-2">
              <div className="kicker mb-1">
                Live keyless response · source: <span className={live.source === "live" ? "text-green" : "text-ochre"}>{live.source}</span>
                {live.status?.[0]?.timestamp ? ` · status.timestamp ${live.status[0].timestamp}` : ""}
              </div>
              <pre className="num max-h-72 overflow-auto bg-ink p-3 text-[12px] text-paper">{JSON.stringify(live.raw ?? live, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
