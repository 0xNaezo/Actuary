import { Pending } from "./Pending";

export function NoData() {
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-16 md:px-8">
      <h1 className="headline text-5xl">The ledger is being compiled.</h1>
      <p className="prose-ledger mt-4 max-w-2xl text-ink-2">
        No data bundle was found in <code className="num">web/public/data</code>. Run the pipeline (<code className="num">make analyze export</code>) to compile the life tables from the CoinMarketCap API, or start the app with
        <code className="num"> ACTUARY_DATA_DIR=fixtures/data</code> to preview the layout with clearly-labelled synthetic fixtures.
      </p>
      <div className="mt-8">
        <Pending title="summary.json missing" unlockedBy={["GET /v1/cryptocurrency/map", "GET /v2/cryptocurrency/info", "GET /v3/cryptocurrency/quotes/latest"]} />
      </div>
    </main>
  );
}
