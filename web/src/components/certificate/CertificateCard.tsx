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
          <span className="stamp text-vermilion">† Inactive</span> CoinMarketCap lists this coin as inactive, so it is in the{" "}
          <Link className="text-slate underline" href={`/graveyard?q=${coin.id}`}>
            graveyard
          </Link>
          {" "}and gets no survival certificate.
        </p>
      </div>
    );
  }
  if (!cox || !score) return <Pending title="Cox model not in this dataset" unlockedBy={["GET /v2/cryptocurrency/info", "GET /v1/cryptocurrency/map"]} />;

  const year = new Date().getUTCFullYear();
  // the archive follows coins for at most tmax years; past that the odds would be pure extrapolation
  const tmax = cox.baseline.t.length ? cox.baseline.t[cox.baseline.t.length - 1] : Infinity;
  const beyond = score.age !== null && score.age >= tmax;
  const riskPct = Math.round(Math.abs(score.hr - 1) * 100);
  const riskWord = score.hr < 1 ? "less" : "more";
  const live = coin.source === "live";
  const shareUrl = `${origin}/certificate/${coin.id}`;
  const tweet = beyond
    ? `${coin.name} (${coin.symbol}) is older than anything in CoinMarketCap's archive of dead coins: ${riskPct}% ${riskWord} risk than an average listing. Life tables from 13 years of CMC data. #BuildwithCMC`
    : `${coin.name} (${coin.symbol}) actuarial certificate: ${fmtPct(score.quotes[0].p, 0)} chance to survive 1 year, ${fmtPct(score.quotes[2].p, 0)} for 5 years. Life tables from 13 years of CoinMarketCap data. #BuildwithCMC`;
  const parts = [...score.parts].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).slice(0, 8);
  const maxC = Math.max(0.05, ...parts.map((p) => Math.abs(p.contribution)));
  const birth = coin.first_historical_data ?? coin.date_added ?? coin.date_launched;

  return (
    <article className="border-2 border-ink bg-card">
      <div className="p-5 md:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink pb-4">
          <div className="min-w-0 flex-[1_1_420px]">
            <div className="headline text-[26px] tracking-[0.05em]">Actuarial Certificate</div>
            <div className="num mt-1.5 text-[12.5px] text-ink-2">
              POLICY #CMC-{coin.id}-{year} · issued {new Date().toISOString().slice(0, 10)} · model {describeKey(cox.key)}
            </div>
            <h2 className="headline mt-4 flex flex-wrap items-center gap-3 text-[40px] md:text-[50px]">
              {coin.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coin.logo} alt="" width={40} height={40} className="h-10 w-10" />
              )}
              {coin.name} <span className="num text-xl font-normal text-ink-2">{coin.symbol}</span>
            </h2>
          </div>
          <div className="shrink-0 pt-1 text-right">
            <span className={`stamp ${live ? "text-slate" : "text-ochre"}`}>{live ? "Alive, fetched live" : "Frozen snapshot"}</span>
            <div className="num mt-2 text-[12.5px] text-ink-2">{coin.status[0]?.timestamp ?? coin.last_updated ?? ""}</div>
          </div>
        </header>

        <p className="mt-4 max-w-3xl text-[18px] leading-snug">
          {beyond ? (
            <>
              Listed for <strong className="num">{fmtYears(score.age)}</strong>: older than anything in CoinMarketCap&apos;s archive, which follows coins for at most <span className="num">{Math.round(tmax)}</span> years. No survival odds are quoted beyond what has been observed.
            </>
          ) : (
            <>
              Chance it is still listed in five years: <strong className={`num ${score.quotes[2].p >= 0.5 ? "text-green" : "text-vermilion"}`}>{score.quotes[2].extrapolated ? "≈" : ""}{fmtPct(score.quotes[2].p, 0)}</strong>.
            </>
          )}{" "}
          Its traits carry{" "}
          <strong className={score.hr < 1 ? "text-green" : "text-vermilion"}>
            {riskPct}% {riskWord} risk
          </strong>{" "}
          than an average listed coin of the same age.
        </p>

        <div className="grid gap-6 py-5 md:grid-cols-[1fr_1.2fr]">
          <dl className="grid grid-cols-[130px_1fr] content-start items-baseline gap-y-2 text-[15px]">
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
            <dt className="kicker pt-0.5">Risk vs average</dt>
            <dd className={`num ${score.hr > 1 ? "text-vermilion" : "text-green"}`}>
              ×{score.hr.toFixed(2)} ({riskPct}% {score.hr < 1 ? "lower" : "higher"})
            </dd>
          </dl>
          <div>
            <div className="kicker">Chance it is still listed in…</div>
            {beyond ? (
              <div className="mt-2 border-2 border-dashed border-ochre bg-ochre-soft/40 p-4">
                <span className="stamp text-ochre">Beyond the archive</span>
                <p className="mt-3 text-[15px] leading-snug">
                  No coin in CoinMarketCap&apos;s history has been observed past <span className="num">{Math.round(tmax)}</span> years, so the certificate gives no odds for it. The risk breakdown below still compares its traits with an average coin.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-2 grid grid-cols-3 gap-px border border-ink bg-ink">
                  {score.quotes.map((q) => (
                    <div key={q.horizon} className="bg-card p-3 text-center">
                      <div className="kicker">
                        {q.horizon} year{q.horizon > 1 ? "s" : ""}
                      </div>
                      <div className={`figure mt-1 text-[38px] ${q.p >= 0.75 ? "text-green" : q.p >= 0.5 ? "text-ochre" : "text-vermilion"}`}>
                        {q.extrapolated ? "≈" : ""}
                        {Math.round(q.p * 100)}%
                      </div>
                      {q.extrapolated && <div className="text-[12px] text-ochre">estimate past {Math.round(tmax)} yrs of data</div>}
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <SurvivalSparkline path={score.path} width={340} height={78} color={COLORS.ink} />
                </div>
              </>
            )}
            {score.ageUnknown && <p className="mt-1 text-[12.5px] text-ochre">Birth date unknown, so age is taken as 0.</p>}
          </div>
        </div>

        <div className="grid gap-6 border-t border-ink pt-5 md:grid-cols-2">
          <div>
            <div className="kicker mb-2">What moves its risk</div>
            <ul className="space-y-1.5">
              {parts.map((p) => (
                <li key={p.name} className="grid grid-cols-[1fr_110px_52px] items-center gap-2 text-[13.5px]">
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
            <p className="mt-2 text-[13px] text-ink-2">Compared with an average listed coin: red bars raise the risk of dying, green bars lower it. Grey labels (·) could not be read live, so the average is used.</p>
          </div>
          <div>
            <div className="kicker">Dead twins</div>
            <p className="mb-2 text-[13px] text-ink-2">Dead coins with the most similar profile that were still alive at {score.age !== null ? `${score.age.toFixed(1)} years` : "this age"}, and what happened next.</p>
            {!knn ? (
              <Pending compact title="Dead-twin index pending" unlockedBy={["GET /v1/cryptocurrency/map (inactive)"]} />
            ) : twins.length === 0 ? (
              <p className="text-[14px] text-ink-2">No dead coin in the archive reached this age with a similar profile.</p>
            ) : (
              <ul className="space-y-2">
                {twins.map((t) => (
                  <li key={t.id} className="border-b border-rule pb-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={`/graveyard?q=${t.id}`} className="font-medium hover:underline">
                        † {t.name} <span className="num text-[12px] text-ink-2">{t.symbol}</span>
                      </Link>
                      <span className="num whitespace-nowrap text-[12px] text-ink-2">{Math.round(t.similarity * 100)}% similar</span>
                    </div>
                    <div className="text-[13px] text-ink-2">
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
            Download as PNG
          </a>
          <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`}>
            Share on X
          </a>
          <button className="btn" onClick={() => open({ title: `Raw keyless JSON · ${coin.name}`, refs: LIVE_REFS(coin.id), raw: coin.raw ?? coin, note: live ? "Fetched live through /api/cmc/coin/[id] (keyless, no API key)." : `Live call failed (${coin.error ?? "unknown"}); showing the frozen dataset row.` })}>
            Raw API response
          </button>
          <span className="ml-auto min-w-0 max-w-full">
            <ProvenancePill
              refs={[...LIVE_REFS(coin.id), { endpoint: "GET /v1/cryptocurrency/map", fields: "first_historical_data / last_historical_data → baseline S0(t)", mode: "keyless" }]}
              title="Certificate inputs"
            />
          </span>
        </footer>
        <details className="mt-3 text-[13px] leading-snug text-ink-2">
          <summary className="cursor-pointer text-ink">How these odds are computed</summary>
          <p className="num mt-2">
          P(survive Δ | age a) = (S₀(a+Δ)/S₀(a))^exp(β·(x−x̄)) from a Cox model fit on CoinMarketCap history; &ldquo;death&rdquo; = {cox.key.includes("|hard|") ? "CMC stops tracking it (inactive or untracked)" : "the selected death definition"}.
          {cox.validation && cox.validation.s_test_observed != null && cox.validation.s_train != null && cox.validation.s_test_observed < cox.validation.s_train - 0.05 && (
            <>
              {" "}
              Recent vintages have died faster than the full table implies (out of sample, {Math.round(cox.validation.s_test_observed * 100)}% of coins listed {cox.validation.test_window.slice(0, 4)}–{cox.validation.test_window.slice(12, 16)}
              survived {cox.validation.horizon ?? 3} years vs {Math.round(cox.validation.s_train * 100)}% predicted from earlier history), so for recently listed coins these odds are likely optimistic.
            </>
          )}{" "}
          This is a statistical estimate and not investment advice.
          </p>
        </details>
      </div>
    </article>
  );
}
