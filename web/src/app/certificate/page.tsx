import type { Metadata } from "next";
import { loadBundle } from "@/lib/data";
import { CertificateApp } from "@/components/certificate/CertificateApp";

export const metadata: Metadata = {
  title: "Actuarial certificate",
  description: "Probability that any CoinMarketCap-listed coin survives 1, 3 and 5 years, with its three closest dead twins and a portfolio mortality quote.",
};

export default function CertificatePage() {
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="kicker">Actuarial certificate · live keyless scoring</div>
      <h1 className="headline mt-1 text-[40px] md:text-[54px]">What are the odds it is still here in five years?</h1>
      <p className="prose-ledger mt-2 max-w-3xl text-ink-2">Pick any coin. Its live profile is scored against 13 years of CoinMarketCap mortality and matched to the dead coins that looked most like it at the same age.</p>
      <div className="mt-8">
        <CertificateApp initialId={1} cox={loadBundle("cox_model")} lindy={loadBundle("lindy_weibull")} />
      </div>
    </main>
  );
}
