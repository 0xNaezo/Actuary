"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CoxModel, KnnDeadTwins, LindyWeibull, LiveCoin, ProvenanceRef } from "@/lib/types";
import { findDeadTwins, platformGroup, queryVector, scoreCoin } from "@/lib/scoring";
import { SurvivalSparkline } from "@/components/charts/Sparkline";
import { COLORS } from "@/components/charts/Axis";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { useProvenance } from "@/components/provenance/ProvenanceContext";
import { Pending } from "@/components/ui/Pending";
import { fmtDate, fmtDuration, fmtInt, fmtPct, fmtUsd, fmtYears } from "@/lib/format";
import { describeKey } from "@/lib/variants";

export function useLiveCoin(id: number | null) {
  const [coin, setCoin] = useState<LiveCoin | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    setLoading(true);
    setError(null);
    fetch(`/api/cmc/coin/${id}`)
      .then(async (r) => {
        const d = (await r.json()) as LiveCoin & { error?: string };
        if (!alive) return;
        if (!r.ok) {
          setError(d.error ?? `HTTP ${r.status}`);
          setCoin(null);
        } else setCoin(d);
      })
      .catch((e) => alive && setError(String(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);
  return { coin, loading, error };
}

const LIVE_REFS = (id: number): ProvenanceRef[] => [
  { endpoint: "GET /v3/cryptocurrency/quotes/latest", fields: "data[0].{cmc_rank,num_market_pairs,date_added,platform,quote[USD].{price,market_cap,volume_24h}}", mode: "live-keyless", params: { id, skip_invalid: "true" } },
  { endpoint: "GET /v2/cryptocurrency/info", fields: `data["${id}"].{category,date_launched,tags,infinite_supply,notice,platform}`, mode: "live-keyless", params: { id, aux: "urls,logo,description,tags,platform,date_added,notice,status", skip_invalid: "true" } },
];

export function CertificateCard({ id, cox, lindy, knn }: { id: number; cox: CoxModel | null; lindy: LindyWeibull | null; knn: KnnDeadTwins | null }) {
  const { coin, loading, error } = useLiveCoin(id);
  const { open } = useProvenance();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const score = useMemo(() => (coin && cox ? scoreCoin(cox, coin, lindy) : null), [coin, cox, lindy]);
  const twins = useMemo(() => {
    if (!coin || !knn || !score) return [];
    const { z } = queryVector(knn, coin, cox);
    return findDeadTwins(knn, z, score.age ?? 0, 3);
  }, [coin, knn, cox, score]);

  if (loading && !coin) return <div className="card animate-pulse p-10 text-center text-ink-2">Calling the CoinMarketCap keyless API for CMC ID {id}…</div>;
  if (error && !coin) return <Pending title={`Could not load CMC ID ${id}`}>{error}</Pending>;
  if (!coin) return null;
  if (!coin.is_active) {
    return (
      <div className="card p-6">
        <div className="kicker">CMC ID {coin.id}</div>
        <h2 className="headline text-3xl">
          {coin.name} <span className="num text-lg text-ink-2">{coin.symbol}</span>
        </h2>
        <p className="mt-2">
          <span className="stamp text-vermilion">† Inactive</span> This asset is already listed as inactive by CoinMarketCap — it is in the{" "}
          <Link className="text-slate underline" href={`/graveyard?q=${coin.id}`}>
            graveyard
          </Link>
          , not eligible for a survival certificate.
        </p>
      </div>
    );
  }
  if (!cox || !score) return <Pending title="Cox model not in this dataset" unlockedBy={["GET /v2/cryptocurrency/info", "GET /v1/cryptocurrency/map"]} />;

  const year = new Date().getUTCFullYear();
  const live = coin.source === "live";
  const shareUrl = `${origin}/certificate/${coin.id}`;
  const tweet = `${coin.name} (${coin.symbol}) actuarial certificate: ${fmtPct(score.quotes[0].p, 0)} chance to survive 1 year, ${fmtPct(score.quotes[2].p, 0)} for 5 years — life tables from 13 years of CoinMarketCap data. #BuildwithCMC`;
  const parts = [...score.parts].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).slice(0, 8);
  const maxC = Math.max(0.05, ...parts.map((p) => Math.abs(p.contribution)));
  const birth = coin.first_historical_data ?? coin.date_added ?? coin.date_launched;

  return (
    <article className="relative border-2 border-ink bg-card">
      <div className="pointer-events-none absolute inset-1.5 border border-rule" />
      <div className="relative p-5 md:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink pb-4">
          <div>
            <div className="kicker">Actuary · Crypto life-table certificate · Powered by CoinMarketCap data</div>
            <div className="num mt-1 text-[11px] text-ink-2">
              POLICY #CMC-{coin.id}-{year} · issued {new Date().toISOString().slice(0, 10)} · model {describeKey(cox.key)}
            </div>
            <h2 className="headline mt-3 flex items-center gap-3 text-[38px] md:text-[46px]">
              {coin.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coin.logo} alt="" width={40} height={40} className="h-10 w-10" />
              )}
              {coin.name} <span className="num text-xl text-ink-2">{coin.symbol}</span>
            </h2>
          </div>
          <div className="text-right">
            <span className={`stamp ${live ? "text-green" : "text-ochre"}`}>{live ? "Live keyless verified" : "Frozen snapshot"}</span>
            <div className="num mt-2 text-[10.5px] text-ink-3">{coin.status[0]?.timestamp ?? coin.last_updated ?? ""}</div>
          </div>
        </header>

        <div className="grid gap-6 py-5 md:grid-cols-[1fr_1.2fr]">
          <dl className="grid grid-cols-[150px_1fr] gap-y-1.5 text-[13.5px]">
            <dt className="kicker pt-0.5">Age</dt>
            <dd className="num">{score.age !== null ? fmtYears(score.age) : "unknown birth date"}</dd>
            <dt className="kicker pt-0.5">Born</dt>
            <dd className="num">{fmtDate(birth)}</dd>
            <dt className="kicker pt-0.5">Type</dt>
            <dd>
              {coin.category ?? "—"} · {platformGroup(coin.platform?.name ?? null, coin.category, cox.platform_groups, cox.reference_platform)}
            </dd>
            <dt className="kicker pt-0.5">CMC rank</dt>
            <dd className="num">{coin.cmc_rank ? `#${coin.cmc_rank}` : "—"}</dd>
            <dt className="kicker pt-0.5">Market pairs</dt>
            <dd className="num">{fmtInt(coin.num_market_pairs)}</dd>
            <dt className="kicker pt-0.5">Market cap</dt>
            <dd className="num">{fmtUsd(coin.usd.market_cap)}</dd>
            <dt className="kicker pt-0.5">Volume 24h</dt>
            <dd className="num">{fmtUsd(coin.usd.volume_24h)}</dd>
            <dt className="kicker pt-0.5">Hazard vs avg.</dt>
            <dd className={`num ${score.hr > 1 ? "text-vermilion" : "text-green"}`}>×{score.hr.toFixed(2)}</dd>
          </dl>
          <div>
            <div className="kicker">Conditional probability of survival</div>
            <div className="mt-2 grid grid-cols-3 gap-px border border-ink bg-ink">
              {score.quotes.map((q) => (
                <div key={q.horizon} className="bg-paper p-3 text-center">
                  <div className="kicker">{q.horizon} year{q.horizon > 1 ? "s" : ""}</div>
                  <div className={`headline text-[40px] leading-none ${q.p >= 0.75 ? "text-green" : q.p >= 0.5 ? "text-ochre" : "text-vermilion"}`}>{Math.round(q.p * 100)}%</div>
                  {q.extrapolated && <div className="num text-[9.5px] text-ochre">Weibull tail</div>}
                </div>
              ))}
            </div>
            <div className="mt-3">
              <SurvivalSparkline path={score.path} width={340} height={78} color={COLORS.green} />
            </div>
            {score.ageUnknown && <p className="mt-1 text-[11.5px] text-ochre">Birth date unknown — age assumed 0.</p>}
          </div>
        </div>

        <div className="grid gap-6 border-t border-rule pt-5 md:grid-cols-2">
          <div>
            <div className="kicker mb-2">Risk decomposition · β·(x − mean)</div>
            <ul className="space-y-1.5">
              {parts.map((p) => (
                <li key={p.name} className="grid grid-cols-[1fr_120px_48px] items-center gap-2 text-[12.5px]">
                  <span className={p.imputed ? "text-ink-3" : ""} title={p.imputed ? "Not observable for this coin: model mean used" : undefined}>
                    {p.label}
                    {p.imputed ? " ·" : ""}
                  </span>
                  <span className="relative h-2.5 bg-paper-deep">
                    <span className="absolute top-0 h-2.5 w-px bg-ink" style={{ left: "50%" }} />
                    <span
                      className="absolute top-0 h-2.5"
                      style={{
                        left: p.contribution >= 0 ? "50%" : `${50 - (Math.abs(p.contribution) / maxC) * 50}%`,
                        width: `${(Math.abs(p.contribution) / maxC) * 50}%`,
                        background: p.contribution >= 0 ? COLORS.red : COLORS.green,
                      }}
                    />
                  </span>
                  <span className={`num text-right ${p.contribution >= 0 ? "text-vermilion" : "text-green"}`}>
                    {p.contribution >= 0 ? "+" : ""}
                    {p.contribution.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-ink-3">Red raises the hazard, green lowers it. Grey labels (·) could not be observed live and use the model mean.</p>
          </div>
          <div>
            <div className="kicker mb-2">Three dead twins {score.age !== null ? `at age ${score.age.toFixed(1)} yrs` : ""}</div>
            {!knn ? (
              <Pending compact title="Dead-twin index pending" unlockedBy={["GET /v1/cryptocurrency/map (inactive)"]} />
            ) : twins.length === 0 ? (
              <p className="text-[13px] text-ink-2">No dead coin in the index reached this age with a comparable profile. That is itself a good sign.</p>
            ) : (
              <ul className="space-y-2">
                {twins.map((t) => (
                  <li key={t.id} className="border border-rule bg-paper p-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={`/graveyard?q=${t.id}`} className="font-medium hover:underline">
                        † {t.name} <span className="num text-[12px] text-ink-2">{t.symbol}</span>
                      </Link>
                      <span className="num text-[11px] text-ink-2">{Math.round(t.similarity * 100)}% similar</span>
                    </div>
                    <div className="text-[12px] text-ink-2">
                      {knn.tier === "universe" ? "Reached the same age, then died " : "Observed at the same age; lived "}
                      <span className="num text-vermilion">{fmtDuration(t.remaining)}</span> later · † {fmtDate(t.deathDate)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink pt-4">
          <a className="btn btn-primary" href={`/api/og/certificate/${coin.id}`} download={`actuary-certificate-${coin.symbol || coin.id}.png`}>
            Download PNG certificate
          </a>
          <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`}>
            Share to X (#BuildwithCMC)
          </a>
          <button className="btn" onClick={() => open({ title: `Raw keyless JSON · ${coin.name}`, refs: LIVE_REFS(coin.id), raw: coin.raw ?? coin, note: live ? "Fetched live through /api/cmc/coin/[id] (keyless, no API key)." : `Live call failed (${coin.error ?? "unknown"}); showing the frozen dataset row.` })}>
            Inspect raw keyless JSON
          </button>
          <span className="ml-auto">
            <ProvenancePill
              refs={[...LIVE_REFS(coin.id), { endpoint: "GET /v1/cryptocurrency/map", fields: "first_historical_data / last_historical_data → baseline S0(t)", mode: "keyless" }]}
              title="Certificate inputs"
            />
          </span>
        </footer>
        <p className="mt-3 text-[11px] leading-snug text-ink-3">
          P(survive Δ | age a) = (S₀(a+Δ)/S₀(a))^exp(β·(x−x̄)) from a Cox model fit on CoinMarketCap history; &ldquo;death&rdquo; = {cox.key.includes("|hard|") ? "CMC stops tracking it (inactive or untracked)" : "the selected death definition"}.
          {cox.validation && cox.validation.s_test_observed != null && cox.validation.s_train != null && cox.validation.s_test_observed < cox.validation.s_train - 0.05 && (
            <>
              {" "}
              Recent vintages have died faster than the full table implies (out of sample, {Math.round(cox.validation.s_test_observed * 100)}% of coins listed {cox.validation.test_window.slice(0, 4)}–{cox.validation.test_window.slice(12, 16)}
              survived {cox.validation.horizon ?? 3} years vs {Math.round(cox.validation.s_train * 100)}% predicted from earlier history), so for recently listed coins these odds are likely optimistic.
            </>
          )}{" "}
          A statistical association, not investment advice.
        </p>
      </div>
    </article>
  );
}
