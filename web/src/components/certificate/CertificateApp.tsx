"use client";

import { useState } from "react";
import type { CoxModel, LindyWeibull } from "@/lib/types";
import { useBundle } from "@/lib/useBundle";
import { CoinSearch } from "./CoinSearch";
import { CertificateCard } from "./CertificateCard";
import { PortfolioBuilder } from "./PortfolioBuilder";

const QUICK: [number, string][] = [
  [1, "BTC"],
  [1027, "ETH"],
  [5426, "SOL"],
  [74, "DOGE"],
  [1975, "LINK"],
  [24478, "PEPE"],
];

export function CertificateApp({ initialId, cox, lindy, initialTab = "single" }: { initialId: number; cox: CoxModel | null; lindy: LindyWeibull | null; initialTab?: "single" | "portfolio" }) {
  const [tab, setTab] = useState<"single" | "portfolio">(initialTab);
  const [id, setId] = useState(initialId);
  const { data: knn } = useBundle("knn_dead_twins");
  const pick = (n: number) => {
    setId(n);
    if (typeof window !== "undefined") window.history.replaceState(null, "", `/certificate/${n}`);
  };
  return (
    <div>
      <div className="seg mb-5 max-w-full overflow-x-auto" role="tablist">
        <button role="tab" aria-pressed={tab === "single"} aria-selected={tab === "single"} onClick={() => setTab("single")}>
          Single-asset certificate
        </button>
        <button role="tab" aria-pressed={tab === "portfolio"} aria-selected={tab === "portfolio"} onClick={() => setTab("portfolio")}>
          Portfolio mortality quote
        </button>
      </div>
      {tab === "single" ? (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr] [&>*]:min-w-0">
          <aside className="space-y-4">
            <div>
              <div className="kicker mb-1">Any coin listed on CoinMarketCap</div>
              <CoinSearch onPick={(h) => pick(h.id)} />
            </div>
            <div>
              <div className="kicker mb-1">Quick picks</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK.map(([n, s]) => (
                  <button key={n} className={`btn ${id === n ? "btn-primary" : ""}`} onClick={() => pick(n)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="border-l-2 border-slate pl-3 text-[12.5px] text-ink-2">
              The coin&apos;s live rank, pairs, category and birth date come from the keyless CoinMarketCap API through this site&apos;s proxy; the survival maths runs in your browser using the model weights shipped in{" "}
              <code className="num">cox_model.json</code>.
            </div>
          </aside>
          <CertificateCard key={id} id={id} cox={cox} lindy={lindy} knn={knn} />
        </div>
      ) : (
        <PortfolioBuilder cox={cox} lindy={lindy} />
      )}
    </div>
  );
}
