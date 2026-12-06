import type { Metadata } from "next";
import { GraveyardExplorer } from "@/components/graveyard/GraveyardExplorer";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "The graveyard",
  description: "Every CoinMarketCap listing that went inactive, with cause of death, lifespan, last recorded liquidity and the CMC notice text.",
};

export default function GraveyardPage() {
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="kicker">Crypto graveyard · autopsy search</div>
      <h1 className="headline mt-1 text-[40px] md:text-[54px]">Here lie the coins that did not make it</h1>
      <p className="prose-ledger mt-2 max-w-3xl text-ink-2">
        CoinMarketCap keeps dead coins in its archive, which is why their history can be studied at all. Filter by peak rank, year of death, cause and chain; click any row for the autopsy and its API receipt.
      </p>
      <div className="mt-8">
        <GraveyardExplorer />
      </div>
    </main>
  );
}
