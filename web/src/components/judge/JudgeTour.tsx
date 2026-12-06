"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CoxModel, DeathDef, DeathDelta, LindyWeibull, LiveTicker, ProvenanceManifest, VariantSummary } from "@/lib/types";
import { useBundle } from "@/lib/useBundle";
import { BACKFILL_HINT, DEATH_DEFS, describeKey } from "@/lib/variants";
import { fmtDate, fmtDuration, fmtInt, fmtP, fmtPct, fmtUsd, shortHash } from "@/lib/format";
import { AutopsyModal, CAUSE_COLOR, CAUSE_LABEL, rowToObj, type GraveRow } from "@/components/graveyard/AutopsyModal";
import { CertificateCard } from "@/components/certificate/CertificateCard";
import { CoinSearch } from "@/components/certificate/CoinSearch";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { EndpointTable } from "@/components/provenance/EndpointTable";
import { CalibrationNote } from "@/components/report/CalibrationNote";

export interface CohortFate {
  date: string;
  n: number;
  stillTop: number;
  aliveOutside: number;
  dead: number;
  lastDate: string;
  deadNames: string[];
}

export interface JudgeData {
  headlineKey: string | null;
  head: VariantSummary | null;
  universe: { total: number; dead: number; first_listing: string } | null;
  freezeDate: string | null;
  datasetHash: string | null;
  cohort: CohortFate | null;
  tomb: GraveRow | null;
  proofs: { file: string; endpoint: string; sha256: string; status_timestamp: string | null; credit_count: number | null }[];
  robustness: LindyWeibull["robustness"];
  availableDefs: DeathDef[];
  validation: CoxModel["validation"];
  concordance: number | null;
  coxTier: CoxModel["tier"] | null;
  manifest: Pick<ProvenanceManifest, "endpoints" | "totals" | "verify" | "mode"> | null;
  feedback: string[];
  repoUrl: string;
  cox: CoxModel | null;
  lindy: LindyWeibull | null;
}

const STEPS = [
  { title: "The finding", secs: 15 },
  { title: "Autopsy & receipt", secs: 20 },
  { title: "Robustness", secs: 20 },
  { title: "Live keyless call", secs: 20 },
  { title: "Engineering & budget", secs: 15 },
];
const TOTAL = STEPS.reduce((a, s) => a + s.secs, 0);
const VERDICT: Record<string, string> = { lindy: "Age lowers risk (Lindy)", memoryless: "Memoryless", aging: "Coins wear out" };

function clock(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function JudgeTour({ d }: { d: JudgeData }) {
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = useRef<number | null>(null);

  const startOf = (i: number) => STEPS.slice(0, i).reduce((a, s) => a + s.secs, 0);
  const go = useCallback((i: number) => {
    const k = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(k);
    setElapsed(STEPS.slice(0, k).reduce((a, s) => a + s.secs, 0));
  }, []);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    const t = setInterval(() => {
      const now = performance.now();
      const dt = last.current === null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setElapsed((e) => {
        const n = Math.min(TOTAL, e + dt);
        let acc = 0;
        let k = 0;
        for (let i = 0; i < STEPS.length; i++) {
          if (n >= acc) k = i;
          acc += STEPS[i].secs;
        }
        setStep(k);
        if (n >= TOTAL) setPlaying(false);
        return n;
      });
    }, 250);
    return () => clearInterval(t);
  }, [playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step]);

  return (
    <div>
      <div className="sticky top-0 z-30 -mx-4 border-b border-ink bg-paper/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary min-w-[92px]" onClick={() => (elapsed >= TOTAL ? (go(0), setPlaying(true)) : setPlaying(!playing))} aria-label={playing ? "Pause tour" : "Play tour"}>
            {playing ? "❚❚ Pause" : elapsed >= TOTAL ? "↺ Replay" : "▶ Play"}
          </button>
          <span className="num text-lg">
            {clock(elapsed)} <span className="text-ink-3">/ {clock(TOTAL)}</span>
          </span>
          <ol className="flex flex-1 flex-wrap gap-1">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  className={`border px-2 py-1 text-[12px] ${i === step ? "border-ink bg-ink text-paper" : i < step ? "border-ink text-ink" : "border-rule text-ink-2"}`}
                  onClick={() => {
                    setPlaying(false);
                    go(i);
                  }}
                >
                  <span className="num mr-1">{i + 1}</span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
          <div className="flex gap-1">
            <button className="btn" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step">
              ←
            </button>
            <button className="btn" onClick={() => go(step + 1)} disabled={step === STEPS.length - 1} aria-label="Next step">
              →
            </button>
          </div>
        </div>
        <div className="mt-2 flex h-1.5 gap-0.5" aria-hidden>
          {STEPS.map((s, i) => {
            const st = startOf(i);
            const f = Math.max(0, Math.min(1, (elapsed - st) / s.secs));
            return (
              <div key={s.title} className="h-full bg-rule" style={{ flex: s.secs }}>
                <div className="h-full bg-vermilion transition-[width] duration-200" style={{ width: `${f * 100}%` }} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="py-8">
        <div className="kicker">
          Step {step + 1} of {STEPS.length} · {clock(startOf(step))}–{clock(startOf(step) + STEPS[step].secs)}
        </div>
        {step === 0 && <StepFinding d={d} />}
        {step === 1 && <StepAutopsy d={d} />}
        {step === 2 && <StepRobustness d={d} />}
        {step === 3 && <StepLive d={d} />}
        {step === 4 && <StepEngineering d={d} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 1 */
function StepFinding({ d }: { d: JudgeData }) {
  const v = d.head;
  if (!v) return <Pending title="Headline numbers pending" unlockedBy={["summary.json"]} />;
  return (
    <div>
      <h2 className="headline mt-1 text-[36px] md:text-[48px]">How long does a cryptocurrency live?</h2>
      <p className="mt-1 text-[13px] text-ink-2">
        Variant <span className="num">{describeKey(d.headlineKey)}</span> · n = <span className="num">{fmtInt(v.n)}</span> listings, <span className="num">{fmtInt(v.deaths)}</span> deaths
      </p>
      <div className="mt-6 grid gap-px border border-ink bg-ink md:grid-cols-4">
        <div className="bg-paper p-5">
          <div className="kicker">Median life</div>
          <div className="headline text-[56px] leading-none">
            {v.median_years !== null ? v.median_years.toFixed(1) : `>${v.rmst_tau}`}
            <span className="ml-1 text-2xl text-ink-2">yrs</span>
          </div>
          <div className="num mt-1 text-[11.5px] text-ink-2">
            95% CI {v.median_ci[0]?.toFixed(2) ?? "—"}–{v.median_ci[1]?.toFixed(2) ?? "not reached"}
          </div>
        </div>
        <div className="bg-paper p-5">
          <div className="kicker">Weibull shape k</div>
          <div className={`headline text-[56px] leading-none ${v.weibull.verdict === "lindy" ? "text-green" : v.weibull.verdict === "aging" ? "text-vermilion" : "text-ochre"}`}>{v.weibull.k.toFixed(2)}</div>
          <div className="num mt-1 text-[11.5px] text-ink-2">
            {VERDICT[v.weibull.verdict]} · LRT {fmtP(v.weibull.lrt_p)}
          </div>
        </div>
        <div className="bg-paper p-5">
          <div className="kicker">Survive 1 / 3 / 5 years</div>
          <div className="headline whitespace-nowrap text-[34px] leading-tight">
            {fmtPct(v.s1, 0)} · {fmtPct(v.s3, 0)} · <span className="text-vermilion">{fmtPct(v.s5, 0)}</span>
          </div>
        </div>
        <div className="bg-paper p-5">
          <div className="kicker">Archive</div>
          <div className="headline text-[40px] leading-tight">{d.universe ? fmtInt(d.universe.total) : "—"}</div>
          <div className="text-[12px] text-ink-2">
            listings since {fmtDate(d.universe?.first_listing)}, {d.universe ? fmtInt(d.universe.dead) : "—"} of them dead with a dated last data point
          </div>
        </div>
      </div>
      {d.cohort ? (
        <div className="mt-6 card p-5">
          <div className="kicker">The Top-20 of {fmtDate(d.cohort.date)} — where are they on {fmtDate(d.cohort.lastDate)}?</div>
          <div className="mt-3 flex h-10 overflow-hidden border border-ink" role="img" aria-label={`${d.cohort.stillTop} still Top-20, ${d.cohort.aliveOutside} alive outside, ${d.cohort.dead} dead`}>
            {(
              [
                [d.cohort.stillTop, "bg-green", "still Top-20"],
                [d.cohort.aliveOutside, "bg-ochre", "alive, fell out"],
                [d.cohort.dead, "bg-vermilion", "dead"],
              ] as [number, string, string][]
            ).map(([n, c, l]) =>
              n > 0 ? (
                <div key={l} className={`${c} num flex items-center justify-center overflow-hidden whitespace-nowrap text-[15px] font-semibold text-paper`} style={{ flex: n }}>
                  {n}
                </div>
              ) : null,
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-[13px]">
            <span className="text-green">■ {d.cohort.stillTop} still in the Top-20</span>
            <span className="text-ochre">■ {d.cohort.aliveOutside} alive but fell out</span>
            <span className="text-vermilion">■ {d.cohort.dead} dead</span>
            <span className="text-ink-3">of {d.cohort.n}</span>
          </div>
          {d.cohort.deadNames.length > 0 && <p className="mt-2 text-[13px] text-ink-2">† {d.cohort.deadNames.join(", ")}</p>}
        </div>
      ) : (
        <div className="mt-6">
          <Pending compact title="Top-20 cohort fate pending" unlockedBy={["GET /v1/cryptocurrency/listings/historical"]}>
            {BACKFILL_HINT}.
          </Pending>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ step 2 */
function StepAutopsy({ d }: { d: JudgeData }) {
  const [open, setOpen] = useState(false);
  if (!d.tomb) return <Pending title="Graveyard index pending" unlockedBy={["GET /v1/cryptocurrency/map?listing_status=inactive"]} />;
  const g = rowToObj(d.tomb);
  return (
    <div>
      <h2 className="headline mt-1 text-[36px] md:text-[48px]">Every tombstone has a receipt</h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <button className="card group p-6 text-left hover:border-ink" onClick={() => setOpen(true)}>
          <div className="kicker">Click the tombstone</div>
          <div className="headline mt-2 text-[40px]">
            † {g.name} <span className="num text-xl text-ink-2">{g.symbol}</span>
          </div>
          <div className="num mt-1 text-ink-2">
            {fmtDate(g.birth)} – <span className="text-vermilion">{fmtDate(g.death)}</span> · lived {fmtDuration(g.life)}
            {g.peak_rank ? ` · peak #${g.peak_rank}` : ""}
          </div>
          <div className="mt-2">
            <span className={`stamp ${CAUSE_COLOR[g.cause]}`}>{CAUSE_LABEL[g.cause]}</span>
          </div>
          {g.notice && <blockquote className="mt-3 line-clamp-4 border-l-2 border-ochre pl-3 font-serif text-[15px]">{g.notice}</blockquote>}
          <div className="mt-4 text-[13px] text-slate group-hover:underline">Open the autopsy and its live keyless JSON →</div>
        </button>
        <div className="card p-5">
          <div className="kicker mb-2">Committed API receipts (docs/proof)</div>
          {d.proofs.length ? (
            <table className="tbl">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Endpoint</th>
                  <th>sha256</th>
                </tr>
              </thead>
              <tbody>
                {d.proofs.slice(0, 9).map((p) => (
                  <tr key={p.file}>
                    <td>
                      <a className="num text-[12px] text-slate hover:underline" href={`/api/proof/${p.file}`} target="_blank" rel="noreferrer">
                        {p.file}
                      </a>
                    </td>
                    <td className="num text-[11px]">{p.endpoint}</td>
                    <td className="num text-[11px] text-ink-2">{p.sha256 ? shortHash(p.sha256) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-ink-2">The receipt manifest is not in this dataset yet.</p>
          )}
          <div className="mt-3 text-[12px] text-ink-2">
            Re-verify locally without an API key: <code className="num">make verify</code> checks every sha256 against <code className="num">docs/proof/manifest.json</code>.
          </div>
        </div>
      </div>
      {open && <AutopsyModal row={d.tomb} onClose={() => setOpen(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ step 3 */
function StepRobustness({ d }: { d: JudgeData }) {
  const [def, setDef] = useState<DeathDef | "all">("all");
  const rows = d.robustness.filter((r) => def === "all" || r.death_def === def);
  return (
    <div>
      <h2 className="headline mt-1 text-[36px] md:text-[48px]">Does the verdict survive a change of definition?</h2>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="seg" role="group" aria-label="Death definition">
          <button aria-pressed={def === "all"} onClick={() => setDef("all")}>
            All definitions
          </button>
          {DEATH_DEFS.map((x) => {
            const ok = d.availableDefs.includes(x.id);
            return (
              <button key={x.id} aria-pressed={def === x.id} disabled={!ok} title={ok ? x.rule : BACKFILL_HINT} onClick={() => setDef(x.id)}>
                {x.short}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-4">
          {rows.length ? (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th className="text-right">Weibull k</th>
                  <th className="text-right">95% CI</th>
                  <th className="text-right">Median</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="num text-[12px]">{describeKey(r.key)}</td>
                    <td className="num text-right font-semibold">{r.k.toFixed(2)}</td>
                    <td className="num text-right text-ink-2">
                      {r.k_ci[0].toFixed(2)}–{r.k_ci[1].toFixed(2)}
                    </td>
                    <td className="num text-right">{r.median_years !== null ? `${r.median_years.toFixed(1)} y` : "not reached"}</td>
                    <td className={r.verdict === "lindy" ? "text-green" : r.verdict === "aging" ? "text-vermilion" : "text-ochre"}>{VERDICT[r.verdict]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Pending compact title="Robustness table pending" unlockedBy={["lindy_weibull.json"]} />
          )}
        </div>
        <div className="border-2 border-ink bg-card p-5">
          <div className="kicker">Out-of-sample temporal validation (Cox)</div>
          {d.validation ? (
            <>
              <div className="headline mt-2 text-[56px] leading-none">{d.validation.c_index.toFixed(3)}</div>
              <div className="text-[13px] text-ink-2">C-index on coins listed after {fmtDate(d.validation.train_cutoff)} (test window {d.validation.test_window})</div>
              <dl className="num mt-3 grid grid-cols-2 gap-1 text-[12px]">
                <dt className="text-ink-2">train / test</dt>
                <dd>
                  {fmtInt(d.validation.n_train)} / {fmtInt(d.validation.n_test)}
                </dd>
                <dt className="text-ink-2">Brier 3y (model / null)</dt>
                <dd>
                  {d.validation.brier_3y?.toFixed(3) ?? "—"} / {d.validation.brier_3y_null?.toFixed(3) ?? "—"}
                </dd>
                <dt className="text-ink-2">train concordance</dt>
                <dd>{d.concordance?.toFixed(3) ?? "—"}</dd>
                <dt className="text-ink-2">tier</dt>
                <dd>{d.coxTier ?? "—"}</dd>
              </dl>
              <CalibrationNote validation={d.validation} />
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-2">Validation metrics are not in this dataset yet.</p>
          )}
        </div>
      </div>
      <p className="mt-4 text-[13px] text-ink-2">
        Full methodology switcher on the <Link className="text-slate underline" href="/#lindy">main report</Link>; every option the current dataset cannot support is disabled, never invented.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ step 4 */
const LIVE_PICKS: [number, string][] = [
  [5426, "SOL"],
  [74, "DOGE"],
  [1975, "LINK"],
];

function StepLive({ d }: { d: JudgeData }) {
  const [ticker, setTicker] = useState<LiveTicker | null>(null);
  const [delta, setDelta] = useState<DeathDelta | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [coinId, setCoinId] = useState<number | null>(null);
  const { data: knn } = useBundle("knn_dead_twins", null, coinId !== null);
  const run = () => {
    setBusy(true);
    setErr(null);
    Promise.all([fetch("/api/cmc/live-ticker").then((r) => r.json() as Promise<LiveTicker>), fetch("/api/cmc/death-delta").then((r) => r.json() as Promise<DeathDelta>)])
      .then(([t, dd]) => {
        setTicker(t);
        setDelta(dd);
      })
      .catch((e) => setErr(String(e)))
      .finally(() => setBusy(false));
  };
  return (
    <div>
      <h2 className="headline mt-1 text-[36px] md:text-[48px]">A live call, right now, with no API key</h2>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="btn btn-red" onClick={run} disabled={busy}>
          {busy ? "Calling CoinMarketCap…" : "Run live keyless check"}
        </button>
        <span className="text-[12px] text-ink-2">
          Server-side proxy to <code className="num">pro-api.coinmarketcap.com/public-api</code>; no <code className="num">X-CMC_PRO_API_KEY</code> header is ever sent.
        </span>
      </div>
      {err && <p className="mt-2 text-sm text-vermilion">{err}</p>}
      {ticker && delta && (
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="card p-4">
            <div className="kicker">Global metrics · source</div>
            <div className={`headline text-2xl ${ticker.source === "live" ? "text-green" : "text-ochre"}`}>{ticker.source === "live" ? "LIVE" : "cached snapshot"}</div>
            <div className="num text-[12px] text-ink-2">{ticker.source === "live" ? `status.timestamp ${ticker.timestamp}` : `snapshot as of ${ticker.timestamp || "—"}`}</div>
            <div className="num mt-1 text-[12px]">
              {fmtInt(ticker.active_cryptocurrencies)} active / {fmtInt(ticker.total_cryptocurrencies)} total
            </div>
            {ticker.total_market_cap !== null && <div className="num text-[12px] text-ink-2">market cap {fmtUsd(ticker.total_market_cap)}</div>}
          </div>
          <div className="card p-4">
            <div className="kicker">Non-active listings since freeze ({fmtDate(delta.freeze_date)})</div>
            <div className="headline text-3xl">{delta.delta_inactive !== null ? `${delta.delta_inactive >= 0 ? "+" : ""}${fmtInt(delta.delta_inactive)}` : "—"}</div>
            <div className="num text-[12px] text-ink-2">
              {fmtInt(delta.inactive_at_freeze)} at freeze → {fmtInt(delta.inactive_now)} now
            </div>
          </div>
          <div className="card p-4">
            <div className="kicker">Pre-delisting watchlist re-checked live</div>
            {delta.status.some((s) => s.endpoint.includes("quotes/latest") && s.error_code === "0") ? (
              <>
                <div className="headline text-3xl">
                  {delta.newly_inactive.length} <span className="text-base text-ink-2">of {delta.watchlist_checked} died or lost all pairs</span>
                </div>
                <div className="text-[12px] text-ink-2">
                  {delta.newly_inactive
                    .slice(0, 5)
                    .map((c) => `${c.symbol}${c.is_active ? " (0 pairs)" : " (inactive)"}`)
                    .join(", ") || "none of the flagged coins has gone inactive yet"}
                </div>
              </>
            ) : (
              <>
                <div className="headline text-2xl text-ochre">not re-checked</div>
                <div className="text-[12px] text-ink-2">{delta.watchlist_checked ? "The keyless quotes call did not succeed; try again in a minute." : "No watchlist in this dataset."}</div>
              </>
            )}
          </div>
          <div className="md:col-span-3">
            <ProvenancePill
              refs={delta.status.map((s) => ({ endpoint: s.endpoint, fields: "status.{timestamp,error_code,credit_count}", mode: "live-keyless" as const, status_timestamp: s.timestamp ?? undefined, credit_count: s.credit_count ?? undefined, note: `HTTP ${s.http_status} · error_code ${s.error_code}` }))}
              title="Live keyless check"
              raw={{ ticker, delta }}
              note={delta.note}
            />
          </div>
        </div>
      )}
      <div className="mt-8 border-t border-rule pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="kicker">Score a coin live:</span>
          {LIVE_PICKS.map(([id, s]) => (
            <button key={id} className={`btn ${coinId === id ? "btn-primary" : ""}`} onClick={() => setCoinId(id)}>
              {s}
            </button>
          ))}
          <div className="w-64">
            <CoinSearch onPick={(h) => setCoinId(h.id)} placeholder="or any ticker / CMC ID…" />
          </div>
        </div>
        {coinId !== null && (
          <div className="mt-5">
            <CertificateCard key={coinId} id={coinId} cox={d.cox} lindy={d.lindy} knn={knn} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 5 */
function StepEngineering({ d }: { d: JudgeData }) {
  const m = d.manifest;
  return (
    <div>
      <h2 className="headline mt-1 text-[36px] md:text-[48px]">Built to be checked</h2>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="card overflow-x-auto p-4">
          {m && m.endpoints.length ? (
            <EndpointTable m={m} />
          ) : (
            <Pending compact title="Credit ledger pending" unlockedBy={["provenance_manifest.json"]} />
          )}
        </div>
        <div className="space-y-4">
          <div className="border-2 border-ink bg-card p-5">
            <div className="kicker">make verify</div>
            {m?.verify && (m.verify.tests_passed !== null || m.verify.manifest_ok !== null) ? (
              <>
                <div className={`headline mt-1 text-3xl ${m.verify.manifest_ok === false ? "text-vermilion" : "text-green"}`}>
                  {m.verify.manifest_ok === false ? "✗ receipts mismatch" : "✓ verified"}
                  {m.verify.tests_passed !== null && <span className="ml-2 text-xl text-ink">{fmtInt(m.verify.tests_passed)} tests</span>}
                </div>
                <div className="num text-[12px] text-ink-2">{m.verify.at ? `run ${m.verify.at}` : ""}</div>
              </>
            ) : (
              <p className="mt-1 text-sm text-ink-2">Verification has not been recorded for this dataset yet.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
              <a className="btn" href={`${d.repoUrl}/tree/main/docs/proof`} target="_blank" rel="noreferrer">
                docs/proof ↗
              </a>
              <a className="btn" href={`${d.repoUrl}/blob/main/docs/api-feedback.md`} target="_blank" rel="noreferrer">
                API feedback ↗
              </a>
              <Link className="btn" href="/methodology">
                Methodology
              </Link>
            </div>
            {d.datasetHash && <div className="num mt-3 text-[11px] text-ink-3">dataset sha256 {shortHash(d.datasetHash, 16)}</div>}
          </div>
          <div className="card p-5">
            <div className="kicker mb-2">API feedback for CoinMarketCap (preview)</div>
            {d.feedback.length ? (
              <ol className="list-decimal space-y-1.5 pl-5 text-[13px]">
                {d.feedback.slice(0, 6).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-ink-2">docs/api-feedback.md has not been published yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
