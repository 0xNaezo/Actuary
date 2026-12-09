import type { Metadata } from "next";
import type { ReactNode } from "react";
import { marked } from "marked";
import { loadBundle, readDoc, REPO_URL } from "@/lib/data";
import { DEATH_DEFS, SCOPES, BACKFILL_HINT, describeKey } from "@/lib/variants";
import { fmtHr, fmtInt, fmtP } from "@/lib/format";
import { EndpointTable } from "@/components/provenance/EndpointTable";
import { Pending } from "@/components/ui/Pending";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Death definitions, survival estimators, the Cox model behind the certificates, the CMC endpoints used and the credit ledger.",
};

/** Docs are repository content, but strip active HTML anyway before injecting. */
function renderMd(md: string): string {
  const html = marked.parse(md, { async: false, gfm: true }) as string;
  return html
    .replace(/<\s*(script|iframe|object|embed|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
    .replace(/href="(?![a-z][\w+.-]*:|\/|#)([^"]+)"/gi, (_m, rel: string) => `href="${docHref(rel)}"`);
}

/** Links in docs/*.md are relative to docs/: receipts open on this site, everything else on GitHub. */
function docHref(rel: string): string {
  const proofFile = /^proof\/([\w.-]+)$/.exec(rel);
  if (proofFile) return `/api/proof/${proofFile[1]}`;
  if (/^proof\/?$/.test(rel)) return `${REPO_URL}/tree/main/docs/proof`;
  if (rel === "methodology.md") return "/methodology";
  return `${REPO_URL}/blob/main/docs/${rel.replace(/^\.\//, "")}`;
}

/** Notes are keyed by covariate, with one shared entry for the platform one-hots. */
function featureNote(notes: Record<string, string>, name: string): string {
  const n = notes[name] ?? (name.startsWith("platform_") ? notes["platform_*"] : undefined);
  return n ? n.replace(/\s*\(boom_index lookup below\)/, "") : "—";
}

function Formula({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="my-3 border border-ink bg-card px-4 py-3">
      <div className="num text-[17px]">{children}</div>
      {note && <div className="mt-1 text-[13px] text-ink-2">{note}</div>}
    </div>
  );
}

function H2({ id, n, children }: { id: string; n: string; children: ReactNode }) {
  return (
    <h2 id={id} className="headline mt-12 scroll-mt-28 border-t-2 border-ink pt-5 text-[32px]">
      <span className="mr-3 text-ink-3">{n}.</span>
      {children}
    </h2>
  );
}

export default function MethodologyPage() {
  const summary = loadBundle("summary");
  const cox = loadBundle("cox_model");
  const manifest = loadBundle("provenance_manifest");
  const methodology = readDoc("methodology.md");
  const feedback = readDoc("api-feedback.md");
  const defs = summary?.available_defs ?? [];
  const scopes = summary?.available_scopes ?? [];

  return (
    <main className="mx-auto max-w-[980px] px-4 py-8 md:px-8">
      <h1 className="headline text-[40px] md:text-[54px]">Methodology</h1>
      <p className="prose-ledger mt-3 text-ink-2">
        Each listing is treated as a life. It starts on the coin&apos;s first CoinMarketCap record and ends when the coin meets one of the death definitions below. Coins still alive at the freeze date are right-censored, as living policyholders are in an
        insurer&apos;s life table. Every number on the site is computed from the bundles in <code className="num">web/public/data</code>, and each traces back to a CMC endpoint.
      </p>
      <nav className="num mt-5 flex flex-wrap gap-x-4 gap-y-1 border-y border-rule py-2 text-[12px] text-ink-2">
        <a href="#deaths">1. Death</a>
        <a href="#estimators">2. Estimators</a>
        <a href="#cox">3. Cox &amp; certificates</a>
        <a href="#twins">4. Dead twins</a>
        <a href="#portfolio">5. Portfolio</a>
        <a href="#endpoints">6. Endpoints &amp; credits</a>
        <a href="#notes">7. Full notes</a>
        <a href="#feedback">8. API feedback</a>
      </nav>

      <H2 id="deaths" n="1">
        What counts as death
      </H2>
      <div className="mt-4 overflow-x-auto">
      <table className="tbl">
        <thead>
          <tr>
            <th>Definition</th>
            <th>Rule</th>
            <th>In this dataset</th>
          </tr>
        </thead>
        <tbody>
          {DEATH_DEFS.map((d) => (
            <tr key={d.id}>
              <td className="font-medium">{d.label}</td>
              <td className="text-[13px]">{d.rule}</td>
              <td className={`text-[12px] ${defs.includes(d.id) ? "text-green" : "text-ochre"}`}>{defs.includes(d.id) ? "available" : BACKFILL_HINT}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <div className="mt-4 overflow-x-auto">
      <table className="tbl">
        <thead>
          <tr>
            <th>Universe</th>
            <th>Entry rule</th>
            <th>In this dataset</th>
          </tr>
        </thead>
        <tbody>
          {SCOPES.map((s) => (
            <tr key={s.id}>
              <td className="font-medium">{s.label}</td>
              <td className="text-[13px]">{s.id === "all" ? "Every listing in /v1/cryptocurrency/map (active, inactive, untracked)." : `Enters the cohort on its first weekly snapshot inside the ${s.short}; age is measured from first listing.`}</td>
              <td className={`text-[12px] ${scopes.includes(s.id) ? "text-green" : "text-ochre"}`}>{scopes.includes(s.id) ? "available" : BACKFILL_HINT}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="mt-3 text-[13px] text-ink-2">
        Toggles: <strong>exclude migrations</strong> treats a token swap or rebrand (CMC <code className="num">notice</code> text) as censoring rather than death; <strong>exclude stablecoins</strong> removes stablecoins, wrapped and bridged assets, liquid-staking tokens and tokenised
        stocks, funds, gold and treasuries (<code className="num">pipeline/curated/exclusions.json</code>): they are claims on something else, not independent lives. The headline variant is <span className="num">{summary ? describeKey(summary.headline_key) : "—"}</span>.
      </p>

      <H2 id="estimators" n="2">
        Life tables and the Lindy test
      </H2>
      <Formula note="Kaplan–Meier: product over death times tᵢ of one minus deaths dᵢ over the number at risk nᵢ; 95% bands from Greenwood's variance on the log–log scale.">
        Ŝ(t) = ∏<sub>tᵢ ≤ t</sub> (1 − dᵢ / nᵢ)
      </Formula>
      <Formula note="Restricted mean survival time: expected years lived within the first τ years (τ = 5 and 10, capped by follow-up).">
        RMST(τ) = ∫<sub>0</sub>
        <sup>τ</sup> Ŝ(t) dt
      </Formula>
      <Formula note="Weibull fit by maximum likelihood with censoring. k < 1: hazard falls with age (Lindy); k = 1: memoryless (exponential); k > 1: ageing. Tested against k = 1 with a likelihood-ratio test on 1 degree of freedom.">
        S(t) = exp(−(t/λ)<sup>k</sup>), &nbsp; h(t) = (k/λ)(t/λ)<sup>k−1</sup>
      </Formula>
      <Formula note="Actuarial annual death probability at integer age a: deaths d over the n at risk, with the c coins censored during the year counted as half-exposed; Wilson confidence bands. This is the hazard chart. The smoothed Nelson–Aalen hazard is converted to an annual probability as 1 − e^(−h).">
        q(a) = d / (n − c/2)
      </Formula>
      <Formula note="The per-1,000 life table and the headline yearly death rates read the same quantity off the Kaplan–Meier curve, which handles censoring exactly. The two versions differ by a fraction of a point.">
        q<sub>KM</sub>(a) = 1 − Ŝ(a + 1) / Ŝ(a)
      </Formula>

      <H2 id="cox" n="3">
        Cox model and the actuarial certificate
      </H2>
      <Formula note="Proportional hazards with covariates centred at their means x̄, so S₀ is the baseline survival of an average listing.">
        h(t | x) = h₀(t) · exp(β·(x − x̄))
      </Formula>
      <Formula note="A coin aged a survives the next Δ years with this probability. S₀ is read as a step function. Past the last observed baseline time the tail continues at the constant hazard the baseline shows over its last four years, and the figure is flagged with ≈. A coin already older than the baseline gets no odds, only its relative risk.">
        P(T &gt; a + Δ | T &gt; a, x) = [S₀(a + Δ) / S₀(a)]<sup>exp(β·(x − x̄))</sup>
      </Formula>
      {cox ? (
        <div className="mt-4 overflow-x-auto">
          <table className="tbl min-w-[640px]">
            <thead>
              <tr>
                <th>Covariate</th>
                <th className="text-right">Hazard ratio (95% CI)</th>
                <th className="text-right">p</th>
                <th>How the live certificate computes it</th>
              </tr>
            </thead>
            <tbody>
              {cox.covariates.map((c) => (
                <tr key={c.name}>
                  <td>
                    {c.label} <code className="num block text-[11.5px] text-ink-3">{c.name}</code>
                  </td>
                  <td className="num text-right">
                    {fmtHr(c.hr)} ({fmtHr(c.hr_lo)}–{fmtHr(c.hr_hi)})
                  </td>
                  <td className="num text-right">{fmtP(c.p)}</td>
                  <td className="text-[12px] text-ink-2">{featureNote(cox.feature_notes, c.name)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] text-ink-2">
            Fitted on <span className="num">{fmtInt(cox.n)}</span> listings and <span className="num">{fmtInt(cox.deaths)}</span> deaths ({cox.tier} tier, variant <span className="num">{describeKey(cox.key)}</span>). Training concordance{" "}
            <span className="num">{cox.concordance_train.toFixed(3)}</span>
            {cox.validation && (
              <>
                ; out-of-sample C-index <span className="num">{cox.validation.c_index.toFixed(3)}</span> on listings after {cox.validation.train_cutoff}
              </>
            )}
            . Platform reference group: {cox.reference_platform}.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <Pending compact title="Cox model not in this dataset" unlockedBy={["cox_model.json"]} />
        </div>
      )}
      <p className="mt-3 text-[13px] text-ink-2">
        Live inputs (category, platform, tags and listing date) come from the keyless endpoints <code className="num">/v3/cryptocurrency/quotes/latest</code> and <code className="num">/v2/cryptocurrency/info</code> through this
        site&apos;s server proxy. Missing inputs are set to the training mean (no effect on risk) and labelled as imputed on the certificate.
      </p>

      <H2 id="twins" n="4">
        Dead twins
      </H2>
      <Formula note="Features are standardised with the centre and scale the pipeline used; weights wⱼ are fixed per feature (1.5 for token vs coin, 1 for birth year, mineable and boom index, 0.75 per platform). Candidates are dead coins observed at a comparable age (universe tier: a dead coin qualifies when it lived longer than the query coin's current age).">
        d(x, y) = √( Σⱼ wⱼ (zⱼ(x) − zⱼ(y))² ), &nbsp; similarity = 1 / (1 + d)
      </Formula>

      <H2 id="portfolio" n="5">
        Portfolio mortality quote
      </H2>
      <Formula note="wᵢ are normalised weights and Pᵢ(Δ) each position's conditional survival.">
        E[surviving capital] = Σ wᵢ Pᵢ(Δ), &nbsp; E[survivors] = Σ Pᵢ(Δ), &nbsp; P(lose ≥ 1) = 1 − ∏ Pᵢ(Δ)
      </Formula>
      <p className="text-[13px] text-ink-2">
        The last formula assumes deaths are independent. They are not: in a crypto winter many coins die together, so the true probability of losing at least one position is higher. The net mortality rate is Σ wᵢ (1 − Pᵢ(1)).
      </p>

      <H2 id="endpoints" n="6">
        Endpoints and credits
      </H2>
      {manifest && manifest.endpoints.length ? (
        <div className="mt-4 overflow-x-auto">
          <EndpointTable m={manifest} showDates />
          <p className="mt-2 text-[12px] text-ink-2">
            Ledger generated {manifest.generated_at} in {manifest.mode} mode. Receipts with sha256 hashes: <code className="num">docs/proof/manifest.json</code>.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <Pending compact title="Credit ledger pending" unlockedBy={["provenance_manifest.json"]} />
        </div>
      )}

      <H2 id="notes" n="7">
        Full methodology notes
      </H2>
      {methodology ? (
        <article className="md mt-4" dangerouslySetInnerHTML={{ __html: renderMd(methodology) }} />
      ) : (
        <p className="mt-3 text-[14px] text-ink-2">
          The long-form notes live in{" "}
          <a className="text-slate underline" href={`${REPO_URL}/blob/main/docs/methodology.md`} target="_blank" rel="noreferrer">
            docs/methodology.md
          </a>{" "}
          (not bundled with this build).
        </p>
      )}

      <H2 id="feedback" n="8">
        API feedback for CoinMarketCap
      </H2>
      {feedback ? (
        <article className="md mt-4" dangerouslySetInnerHTML={{ __html: renderMd(feedback) }} />
      ) : (
        <p className="mt-3 text-[14px] text-ink-2">
          See{" "}
          <a className="text-slate underline" href={`${REPO_URL}/blob/main/docs/api-feedback.md`} target="_blank" rel="noreferrer">
            docs/api-feedback.md
          </a>{" "}
          in the repository.
        </p>
      )}
    </main>
  );
}
