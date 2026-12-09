import Link from "next/link";
import type { ProvenanceManifest } from "@/lib/types";
import { fmtInt } from "@/lib/format";

/** Count the reported issues in docs/api-feedback.md (sections A and B; C is "what worked well"). */
export function countFeedback(md: string | null): number {
  const issues = (md ?? "").split(/^## C\./m)[0];
  return (issues.match(/^(###\s+[A-Z]\d+\.|\d+\.\s.*\*\*)/gm) ?? []).length;
}

/** Where the numbers come from: what was called, what it cost, and how to re-check it. */
export function ProofSection({ manifest, feedbackCount, repoUrl }: { manifest: ProvenanceManifest | null; feedbackCount: number; repoUrl: string }) {
  const keyless = manifest ? manifest.endpoints.every((e) => e.mode.includes("keyless")) : true;
  const rows: [string, string, string, boolean?][] = [
    ["CoinMarketCap endpoints used", manifest ? `${fmtInt(manifest.endpoints.length)}${keyless ? ", all keyless" : ""}` : "n/a", "/methodology#endpoints"],
    ["API calls to build the dataset", manifest ? `${fmtInt(manifest.totals.calls)} (${fmtInt(manifest.totals.credits)} credits)` : "n/a", "/methodology#endpoints"],
    // receipts that are API responses (the credit ledger and probe report are summaries, not responses)
    ["Raw API responses committed with SHA-256", manifest ? fmtInt(manifest.proofs.filter((p) => p.endpoint).length) : "n/a", `${repoUrl}/tree/main/docs/proof`, true],
    ["API problems reported to CoinMarketCap", fmtInt(feedbackCount), "/methodology#feedback"],
  ];
  return (
    <section id="receipts" className="scroll-mt-28 border-t-2 border-ink pb-4 pt-6">
      <h2 className="headline text-[32px] md:text-[42px]">Data sources</h2>
      <p className="mt-3 max-w-3xl text-[17px] leading-relaxed">
        All data comes from CoinMarketCap&apos;s keyless API, which needs no account or key. The <span className="num text-slate">ⓘ CMC</span> badge next to each chart opens the call behind it, with its parameters and the raw response.
      </p>
      <table className="tbl mt-5 max-w-2xl">
        <tbody>
          {rows.map(([label, value, href, external]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="num text-right">
                {external ? (
                  <a href={href} target="_blank" rel="noreferrer" className="text-slate underline">
                    {value}
                  </a>
                ) : (
                  <Link href={href} className="text-slate underline">
                    {value}
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 max-w-3xl text-[15px]">
        To check the hashes and run the tests yourself, clone the{" "}
        <a className="text-slate underline" href={repoUrl} target="_blank" rel="noreferrer">
          repository
        </a>{" "}
        and run <code className="num bg-ink px-1.5 py-0.5 text-paper">make verify</code>. No key is needed.
      </p>
    </section>
  );
}
