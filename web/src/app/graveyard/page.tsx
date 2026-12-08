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
      <h1 className="headline text-[40px] md:text-[54px]">Graveyard</h1>
      <p className="prose-ledger mt-2 max-w-3xl text-ink-2">
        Every coin CoinMarketCap has stopped tracking, with the date it was listed, the date of its last data point and, where CoinMarketCap published one, its notice on what happened. Coins with a known story are listed first. Click a row for the full record and
        the raw API response.
      </p>
      <div className="mt-8">
        <GraveyardExplorer />
      </div>
    </main>
  );
}
