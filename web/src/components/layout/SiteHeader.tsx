"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Findings" },
  { href: "/graveyard", label: "Graveyard" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <header className="border-b-2 border-ink bg-paper">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 py-2 md:px-8">
        <Link href="/" className="flex flex-wrap items-baseline gap-x-4 py-1">
          <span className="headline text-[30px] tracking-[0.08em]">Actuary</span>
          <span className="text-[15px] text-ink-2">Life expectancy for cryptocurrencies</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 md:gap-x-7" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isCurrent(n.href) ? "page" : undefined}
              className={`border-b-2 py-2.5 font-display text-[14px] font-semibold uppercase tracking-[0.06em] md:text-[17px] md:tracking-[0.08em] ${isCurrent(n.href) ? "border-vermilion" : "border-transparent hover:border-ink"}`}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/certificate" aria-current={isCurrent("/certificate") ? "page" : undefined} className="btn btn-red px-3 py-1.5 text-[14px]">
            Check a coin
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ repoUrl, datasetHash, freezeDate, mode }: { repoUrl: string; datasetHash?: string | null; freezeDate?: string | null; mode?: string | null }) {
  return (
    <footer className="mt-16 border-t-2 border-ink bg-paper-deep">
      <div className="mx-auto max-w-[1240px] space-y-2 px-4 py-6 text-[14px] text-ink-2 md:px-8">
        <p>
          <span className="headline mr-2 text-[18px] tracking-[0.08em] text-ink">Actuary</span>
          Made for <span className="num">#BuildwithCMC</span>, Data &amp; Visualisation track, with CoinMarketCap data.{" "}
          <a className="underline" href={repoUrl} target="_blank" rel="noreferrer">
            Source code and raw API responses
          </a>
          . The figures are statistical associations and are not investment advice.
        </p>
        <p className="num break-all text-[12px]">
          {mode === "startup" ? "Startup backfill" : "Keyless dataset"} frozen {freezeDate ?? "n/a"}, sha256 {datasetHash ?? "n/a"}
        </p>
      </div>
    </footer>
  );
}
