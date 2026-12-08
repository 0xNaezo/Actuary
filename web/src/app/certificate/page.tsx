import type { Metadata } from "next";
import { loadBundle } from "@/lib/data";
import { CertificateApp } from "@/components/certificate/CertificateApp";

export const metadata: Metadata = {
  title: "Survival certificate",
  description: "Probability that any CoinMarketCap-listed coin survives 1, 3 and 5 years, with its three closest dead twins and a portfolio mortality quote.",
};

export default function CertificatePage() {
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <h1 className="headline text-[40px] md:text-[54px]">Survival certificate</h1>
      <p className="prose-ledger mt-2 max-w-3xl text-ink-2">Pick a coin listed on CoinMarketCap. The page fetches its current data from the keyless API and gives its odds of still being listed in 1, 3 and 5 years, based on 13 years of coins that lived and died, along with the dead coins that most resembled it.</p>
      <div className="mt-8">
        <CertificateApp initialId={24478} cox={loadBundle("cox_model")} lindy={loadBundle("lindy_weibull")} />
      </div>
    </main>
  );
}
