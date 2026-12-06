import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[760px] px-4 py-24 text-center">
      <div className="kicker">404</div>
      <h1 className="headline mt-2 text-[44px]">† This page is not in the archive</h1>
      <p className="mt-3 text-ink-2">Unlike CoinMarketCap&apos;s dead coins, this URL never existed.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link className="btn btn-primary" href="/">
          The report
        </Link>
        <Link className="btn" href="/graveyard">
          The graveyard
        </Link>
      </div>
    </main>
  );
}
